import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Business, Prisma, SubscriptionPlan } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { addDaysToKey, DEFAULT_TIMEZONE, startOfZonedDay } from '../../common/utils/timezone';
import { NotificationsService } from '../notifications/notifications.service';
import { DAY_MS } from '../listings/listing-expiry';
import { paymentsConnected, webhookSecret } from '../payments/mercadopago.config';
import { AssignPlanDto, UpdateMonetizationDto } from './dto';
import {
  activeLimits, addMonths, cleanCnpj, currentPlan, featureApplies, FEATURES, graceUntil, isValidCnpj, MONETIZATION_KEY, MonetizationSettings, plansApply, StoredMonetization, withDefaults,
} from './monetization.config';
import { adminErrors, limitMessage, planNotices } from './plan-texts';

const CACHE_KEY = 'admin:monetization';
const CACHE_TTL_SECONDS = 300;

/** Interruptores de lo que se cobra y planes de los negocios. Todo nace apagado. */
@Injectable()
export class MonetizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly notifications: NotificationsService,
  ) {}

  async getSettings(): Promise<MonetizationSettings> {
    const cached = await this.redis.get<MonetizationSettings>(CACHE_KEY);
    if (cached) return withDefaults(cached);
    const row = await this.prisma.systemConfig.findUnique({ where: { key: MONETIZATION_KEY } });
    const settings = withDefaults(row?.value as StoredMonetization | null);
    await this.redis.set(CACHE_KEY, settings, CACHE_TTL_SECONDS);
    return settings;
  }

  async getForAdmin() {
    const { testUserIds, ...settings } = await this.getSettings();
    const users = await this.prisma.user.findMany({
      where: { id: { in: testUserIds }, deletedAt: null },
      select: { email: true },
      orderBy: { email: 'asc' },
    });
    return { ...settings, testEmails: users.map((u) => u.email), payments: { connected: paymentsConnected(), webhook: webhookSecret() !== null } };
  }

  async update(dto: UpdateMonetizationDto, adminId: string, lang = 'pt') {
    const previous = await this.getSettings();
    const { testEmails, ...rest } = dto;
    const company = { ...rest.company, cnpj: cleanCnpj(rest.company.cnpj) };
    if (company.cnpj && !isValidCnpj(company.cnpj)) throw new BadRequestException(adminErrors.badCnpj(lang));
    if (FEATURES.some((f) => rest.features[f] === 'on') && !(company.legalName.trim() && company.cnpj && company.address.trim() && company.email)) {
      throw new BadRequestException(adminErrors.needsCompany(lang));
    }

    const emails = testEmails.map((e) => e.trim().toLowerCase());
    const users = await this.prisma.user.findMany({
      where: { email: { in: emails, mode: 'insensitive' }, deletedAt: null },
      select: { id: true, email: true },
    });
    const missing = emails.filter((e) => !users.some((u) => u.email.toLowerCase() === e));
    if (missing.length) throw new BadRequestException(adminErrors.unknownEmails(missing, lang));

    // Apagar los planes no detiene lo que Mercado Pago cobra cada mes: hay que cancelarlo antes.
    if (rest.features.plans !== 'on' && previous.features.plans !== 'off') {
      const live = await this.prisma.subscription.count({
        where: {
          status: { in: ['ACTIVE', 'PAUSED'] },
          ...(rest.features.plans === 'test' ? { business: { userId: { notIn: users.map((u) => u.id) } } } : {}),
        },
      });
      if (live) throw new BadRequestException(adminErrors.liveSubscriptions(live, lang));
    }

    const turnedOn = rest.features.plans === 'on' && previous.features.plans !== 'on';
    const value = withDefaults({
      ...rest,
      company,
      testUserIds: users.map((u) => u.id),
      plansActivatedAt: turnedOn ? new Date().toISOString() : previous.plansActivatedAt,
    });
    // El plan gratuito es la base a la que se vuelve: ni cuesta ni se retira.
    Object.assign(value.plans.find((p) => p.plan === 'FREE')!, { price: 0, available: true });

    await this.prisma.$transaction([
      this.prisma.systemConfig.upsert({
        where: { key: MONETIZATION_KEY },
        create: { key: MONETIZATION_KEY, value: value as any, updatedBy: adminId },
        update: { value: value as any, updatedBy: adminId },
      }),
      this.prisma.activityLog.create({
        data: {
          userId: adminId,
          action: 'MONETIZATION_UPDATED',
          metadata: { before: previous.features, after: value.features } as any,
        },
      }),
    ]);
    await this.redis.del(CACHE_KEY);
    return this.getForAdmin();
  }

  /** Plan que asigna la administración: cortesía, o un pago recibido por fuera. */
  async assignPlan(businessId: string, dto: AssignPlanDto, adminId: string, lang = 'pt') {
    const business = await this.prisma.business.findFirst({
      where: { id: businessId, deletedAt: null },
      include: { user: { select: { language: true } }, cityRef: { select: { timezone: true } } },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    const tz = business.cityRef?.timezone ?? DEFAULT_TIMEZONE;

    let planExpiresAt: Date | null = null;
    if (dto.plan !== 'FREE' && dto.lastDay) {
      // Un segundo antes de que empiece el día siguiente: así la fecha que se muestra es el último día.
      planExpiresAt = new Date(startOfZonedDay(addDaysToKey(dto.lastDay, 1), tz).getTime() - 1000);
      if (!(planExpiresAt > new Date())) throw new BadRequestException(adminErrors.pastDate(lang));
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.business.update({
        where: { id: businessId },
        data: { plan: dto.plan, planExpiresAt },
        select: { plan: true, planExpiresAt: true },
      }),
      this.prisma.activityLog.create({
        data: {
          userId: adminId,
          action: 'PLAN_ASSIGNED',
          entityType: 'Business',
          entityId: businessId,
          metadata: { plan: dto.plan, until: planExpiresAt?.toISOString() ?? null, previous: business.plan },
        },
      }),
    ]);
    if (plansApply(await this.getSettings(), business)) {
      await this.notifications.create({
        userId: business.userId,
        type: 'SYSTEM_ANNOUNCEMENT',
        ...planNotices.assigned(business.name, dto.plan, planExpiresAt, tz, business.user.language),
        data: { planBusinessId: businessId },
      } as any);
    }
    return updated;
  }

  /**
   * Un mes más del plan pagado. Si es el que ya tiene, se suma a lo que le queda; si es otro, empieza ahora y lo sustituye.
   * Va dentro de la transacción del pago; `notify` se llama al terminarla.
   */
  async extendPlan(tx: Prisma.TransactionClient, businessId: string, plan: SubscriptionPlan, extraDays = 0) {
    const business = await tx.business.findFirst({
      where: { id: businessId, deletedAt: null },
      include: { user: { select: { language: true } }, cityRef: { select: { timezone: true } } },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    const now = new Date();
    const same = currentPlan(business, now) === plan;
    if (same && !business.planExpiresAt) throw new BadRequestException('El negocio ya tiene este plan sin fecha de fin');
    const from = same ? business.planExpiresAt! : now;
    const until = new Date(addMonths(from, 1).getTime() + extraDays * DAY_MS);
    await tx.business.update({ where: { id: businessId }, data: { plan, planExpiresAt: until } });
    return {
      previousPlan: business.plan,
      previousUntil: business.planExpiresAt?.toISOString() ?? null,
      from: from.toISOString(),
      until: until.toISOString(),
      notify: () =>
        this.notifications.create({
          userId: business.userId,
          type: 'SYSTEM_ANNOUNCEMENT',
          ...planNotices.assigned(business.name, plan, until, business.cityRef?.timezone ?? DEFAULT_TIMEZONE, business.user.language),
          data: { planBusinessId: businessId },
        } as any),
    };
  }

  /** Deshace un mes devuelto: quita solo ese tiempo, o recupera el plan de antes si nada cambió desde entonces. */
  async takeBackPlan(
    tx: Prisma.TransactionClient,
    businessId: string,
    paid: { plan: SubscriptionPlan; previousPlan?: SubscriptionPlan; previousUntil?: string | null; from?: string; until?: string },
  ) {
    const business = await tx.business.findUnique({ where: { id: businessId }, select: { plan: true, planExpiresAt: true } });
    if (!business?.planExpiresAt || business.plan !== paid.plan || !paid.from || !paid.until) return;
    const untouched = business.planExpiresAt.toISOString() === paid.until;
    const data =
      untouched && paid.previousPlan
        ? { plan: paid.previousPlan, planExpiresAt: paid.previousUntil ? new Date(paid.previousUntil) : null }
        : { planExpiresAt: new Date(business.planExpiresAt.getTime() - (Date.parse(paid.until) - Date.parse(paid.from))) };
    await tx.business.update({ where: { id: businessId }, data });
  }

  /** Lo que ve el comerciante. Con los planes apagados no se da ninguna pista de que existen. */
  async planForOwner(businessId: string, user: { id: string; role: string }) {
    const business = await getOwnedBusiness(this.prisma, businessId, user);
    const s = await this.getSettings();
    if (!plansApply(s, business)) return { enabled: false as const };

    const plan = currentPlan(business);
    const [products, coupons, subscription] = await Promise.all([
      this.countProducts(businessId),
      this.countCoupons(businessId),
      this.prisma.subscription.findFirst({
        where: { businessId, status: { in: ['PENDING', 'ACTIVE', 'PAUSED'] } },
        select: { plan: true, status: true, price: true, nextBillingDate: true, checkoutUrl: true },
      }),
    ]);
    return {
      enabled: true as const,
      test: s.features.plans === 'test',
      plan,
      expiresAt: plan === 'FREE' ? null : business.planExpiresAt,
      graceUntil: graceUntil(s, business),
      usage: { products, coupons },
      limits: s.plans.find((p) => p.plan === plan)!,
      plans: s.plans.filter((p) => p.available || p.plan === plan),
      subscription,
      onlinePayment: paymentsConnected(),
      mobile: s.mobilePlans,
      contactEmail: s.company.email || null,
    };
  }

  /** Planes para quien todavía no tiene negocio, en la app móvil. */
  async mobileOffer(userId: string) {
    const s = await this.getSettings();
    if (!s.mobilePlans || !featureApplies(s, 'plans', userId)) return { enabled: false as const };
    return { enabled: true as const, plans: s.plans.filter((p) => p.available) };
  }

  /** Impide poner a la venta un producto más de los que permite el plan. */
  async assertCanAddProduct(business: Business) {
    const limits = activeLimits(await this.getSettings(), business);
    if (limits?.maxProducts == null) return;
    if ((await this.countProducts(business.id)) >= limits.maxProducts) await this.reject('products', business, limits.maxProducts);
  }

  async assertCanAddCoupon(business: Business) {
    const limits = activeLimits(await this.getSettings(), business);
    if (limits?.maxCoupons == null) return;
    if ((await this.countCoupons(business.id)) >= limits.maxCoupons) await this.reject('coupons', business, limits.maxCoupons);
  }

  async assertCanTakeOrders(business: Business) {
    const limits = activeLimits(await this.getSettings(), business);
    if (limits && !limits.onlineOrders) await this.reject('orders', business, null);
  }

  private countProducts(businessId: string) {
    return this.prisma.product.count({ where: { businessId, deletedAt: null, isActive: true } });
  }

  private countCoupons(businessId: string) {
    return this.prisma.coupon.count({ where: { businessId, status: 'ACTIVE', endDate: { gt: new Date() } } });
  }

  private async reject(kind: 'products' | 'coupons' | 'orders', business: Business, max: number | null): Promise<never> {
    const owner = await this.prisma.user.findUnique({ where: { id: business.userId }, select: { language: true } });
    throw new ForbiddenException(limitMessage(kind, max, currentPlan(business), owner?.language));
  }
}
