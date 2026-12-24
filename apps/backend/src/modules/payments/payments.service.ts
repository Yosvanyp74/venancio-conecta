import { randomBytes } from 'crypto';
import { BadGatewayException, BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Payment, PaymentMethod, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { addDaysToKey, dayKeyInTz, DEFAULT_TIMEZONE, startOfZonedDay } from '../../common/utils/timezone';
import { HighlightsService } from '../monetization/highlights.service';
import { Feature, pricesApply } from '../monetization/monetization.config';
import { MonetizationService } from '../monetization/monetization.service';
import { NotificationsService } from '../notifications/notifications.service';
import { DeliveryService, PaymentType } from './delivery.service';
import { ListPaymentsDto, PayBannerDto, PayDto, PayHighlightDto, PayPlanDto, ReviewBannerDto } from './dto';
import { MercadoPagoClient, MercadoPagoError, MpOrder, MpPayment, orderAsPayment } from './mercadopago.client';
import { paymentsConnected, publicKey } from './mercadopago.config';
import { PAYMENT_KEY_SECONDS, PaymentKey, paymentKeyEntry } from './payment-key.guard';
import { paymentErrors, paymentNotices, paymentTitles } from './payment-texts';

const HOUR_MS = 60 * 60 * 1000;
/** Tiempo para pagar desde que se abre el pago. */
const CHECKOUT_HOURS = 24;
/** Margen tras vencer: un Pix de última hora puede tardar en confirmarse. */
const EXPIRY_MARGIN_MS = 3 * HOUR_MS;
/** Un pago con tarjeta puede quedar en revisión: se espera hasta este plazo. */
const REVIEW_MARGIN_MS = 5 * 24 * HOUR_MS;
/** Lo que vive un QR de Pix. Es el mínimo que acepta Mercado Pago. */
const PIX_MINUTES = 30;
const MAX_ATTEMPTS = 10;
const MAX_DAYS_AHEAD = 90;
const PAGE_SIZE = 30;
/** Estados de Mercado Pago en los que aún se espera el resultado. */
const WAITING = ['pending', 'in_process', 'authorized'];

const FEATURE_OF: Record<PaymentType, Feature> = { PLAN: 'plans', HIGHLIGHT: 'highlights', BANNER: 'banners' };

type User = { id: string; role: string };
/** Lo que se guarda en `externalData`: las órdenes abiertas para un pago y cómo va la última. */
type Attempts = { count: number; orders: string[]; status?: string; pix?: { code: string; image: string | null; expiresAt: string } | null };

const attemptsOf = (p: Payment): Attempts => ({ count: 0, orders: [], ...(p.externalData as object | null) });

/** Dirección del panel del comerciante, a la que vuelve quien autoriza una renovación en Mercado Pago. */
export const businessUrl = (path: string) => (process.env.BUSINESS_URL || 'http://localhost:4203').replace(/\/+$/, '') + path;

export function methodOf(p: MpPayment): PaymentMethod {
  if (p.payment_type_id === 'bank_transfer') return 'PIX';
  if (p.payment_type_id === 'credit_card') return 'CREDIT_CARD';
  if (p.payment_type_id === 'debit_card') return 'DEBIT_CARD';
  return 'MERCADOPAGO';
}

/** El importe llega de Prisma como Decimal: se compara en centavos. */
const cents = (value: unknown) => Math.round(Number(value) * 100);

export function assertPaidInFull(p: MpPayment, amount: unknown) {
  if (p.currency_id !== 'BRL' || cents(p.transaction_amount) < cents(amount)) throw new BadRequestException('El importe cobrado no coincide');
}

/**
 * Pagos únicos de destacados, banners y un mes de plan con Mercado Pago.
 * Nunca se da por pagado lo que dice el navegador ni el aviso: siempre se pregunta a Mercado Pago.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mp: MercadoPagoClient,
    private readonly monetization: MonetizationService,
    private readonly highlights: HighlightsService,
    private readonly delivery: DeliveryService,
    private readonly notifications: NotificationsService,
    private readonly redis: RedisService,
  ) {}

  // ---- Contratar ----

  async payHighlight(dto: PayHighlightDto, user: User, lang: string) {
    const s = await this.assertOpen('highlights', user.id, lang);
    if (!dto.listingId === !dto.jobId) throw new BadRequestException(paymentErrors.notActive(lang));
    const target = await this.highlights.target(this.prisma, dto);
    if (!target) throw new NotFoundException(paymentErrors.notActive(lang));
    if (target.owner?.id !== user.id) throw new ForbiddenException(paymentErrors.notYours(lang));
    const price = s.highlightPrices[dto.listingId ? 'listing' : 'job'].find((p) => p.days === dto.days)?.price;
    return this.open({
      userId: user.id,
      type: 'HIGHLIGHT',
      businessId: target.businessId,
      amount: price,
      description: paymentTitles.highlight(target.title, dto.days, lang),
      details: { ...(dto.listingId ? { listingId: dto.listingId } : { jobId: dto.jobId }), days: dto.days },
      lang,
    });
  }

  async payBanner(dto: PayBannerDto, user: User, lang: string) {
    const business = await this.ownBusiness(dto.businessId, user, lang);
    const s = await this.assertOpen('banners', user.id, lang);
    const city = business.cityId ? await this.prisma.city.findUnique({ where: { id: business.cityId }, select: { timezone: true } }) : null;
    const today = dayKeyInTz(new Date(), city?.timezone ?? DEFAULT_TIMEZONE);
    if (dto.firstDay < today) throw new BadRequestException(paymentErrors.pastDate(lang));
    if (dto.firstDay > addDaysToKey(today, MAX_DAYS_AHEAD)) throw new BadRequestException(paymentErrors.farDate(lang));
    return this.open({
      userId: user.id,
      type: 'BANNER',
      businessId: business.id,
      amount: s.bannerPrices[dto.placement] * dto.weeks,
      description: paymentTitles.banner(dto.title.trim(), dto.weeks, lang),
      details: { title: dto.title.trim(), image: dto.image, link: dto.link || null, placement: dto.placement, firstDay: dto.firstDay, weeks: dto.weeks },
      lang,
    });
  }

  async payPlan(dto: PayPlanDto, user: User, lang: string) {
    const { business, price } = await this.planToBuy(dto, user, lang);
    return this.open({
      userId: user.id,
      type: 'PLAN',
      businessId: business.id,
      amount: price,
      description: paymentTitles.plan(dto.plan, business.name, lang),
      details: { plan: dto.plan },
      lang,
    });
  }

  /** Comprobaciones comunes al pago de un mes y a la renovación automática. */
  async planToBuy(dto: PayPlanDto, user: User, lang: string) {
    const business = await this.ownBusiness(dto.businessId, user, lang);
    const s = await this.assertOpen('plans', user.id, lang);
    const price = s.plans.find((p) => p.plan === dto.plan && p.available)?.price;
    if (!price) throw new BadRequestException(paymentErrors.noPrice(lang));
    if (business.plan !== 'FREE' && !business.planExpiresAt) throw new ConflictException(paymentErrors.courtesy(lang));
    const subscription = await this.prisma.subscription.findUnique({ where: { businessId: business.id } });
    if (subscription && ['ACTIVE', 'PAUSED'].includes(subscription.status)) throw new ConflictException(paymentErrors.subscribed(lang));
    return { business, price, subscription };
  }

  /** Quien paga es siempre el dueño, no la administración en su nombre. */
  private async ownBusiness(businessId: string, user: User, lang: string) {
    const business = await getOwnedBusiness(this.prisma, businessId, user);
    if (business.userId !== user.id) throw new ForbiddenException(paymentErrors.notYours(lang));
    return business;
  }

  private async assertOpen(feature: Feature, userId: string, lang: string) {
    const settings = await this.monetization.getSettings();
    if (!paymentsConnected() || !pricesApply(settings, feature, userId)) throw new ForbiddenException(paymentErrors.off(lang));
    return settings;
  }

  private async open(input: {
    userId: string; type: PaymentType; businessId: string | null | undefined; amount: number | undefined; description: string; details: object; lang: string;
  }) {
    const { amount, details, lang, ...data } = input;
    if (!amount || amount <= 0) throw new BadRequestException(paymentErrors.noPrice(lang));

    // Volver a pulsar el botón abre el mismo pago, no otro.
    const open = await this.prisma.payment.findFirst({
      where: {
        userId: data.userId, type: data.type, status: 'PENDING', amount,
        expiresAt: { gt: new Date(Date.now() + HOUR_MS) }, details: { equals: details },
      },
    });
    if (open) return { id: open.id };

    const expiresAt = new Date(Date.now() + CHECKOUT_HOURS * HOUR_MS);
    const payment = await this.prisma.payment.create({ data: { ...data, businessId: data.businessId ?? null, amount, details, expiresAt } });
    return { id: payment.id };
  }

  /**
   * Dirección con la que la app abre la página de un pago. La clave va tras `#`: el navegador no la envía a ningún servidor ni queda en registros.
   * Solo lo que se vende en la app (`mobilePlans`, `mobileAds`): las tiendas tienen sus propias reglas.
   */
  async appLink(id: string, user: User, lang: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id }, select: { userId: true, type: true } });
    if (!payment || payment.userId !== user.id) throw new NotFoundException('Pago no encontrado');
    const feature = FEATURE_OF[payment.type as PaymentType];
    if (!feature) throw new ForbiddenException(paymentErrors.off(lang));
    const settings = await this.assertOpen(feature, user.id, lang);
    if (!(feature === 'plans' ? settings.mobilePlans : settings.mobileAds)) throw new ForbiddenException(paymentErrors.off(lang));
    const key = randomBytes(32).toString('hex');
    await this.redis.set(paymentKeyEntry(key), { paymentId: id, userId: user.id } satisfies PaymentKey, PAYMENT_KEY_SECONDS);
    const site = (process.env.FRONTEND_URL || 'http://localhost:4201').replace(/\/+$/, '');
    return { url: `${site}/pay/${id}?lang=${lang}#${key}` };
  }

  // ---- Pagar ----

  /** Cobra un pago abierto con Pix o con tarjeta, por la Orders API. */
  async pay(id: string, dto: PayDto, user: User, lang: string) {
    const found = await this.prisma.payment.findUnique({ where: { id }, include: { user: { select: { email: true, firstName: true, lastName: true } } } });
    if (!found || found.userId !== user.id) throw new NotFoundException('Pago no encontrado');
    if (!paymentsConnected()) throw new ForbiddenException(paymentErrors.off(lang));

    const payment = await this.refresh(found);
    const view = this.view(payment);
    if (payment.status === 'COMPLETED' || payment.status === 'REFUNDED') return view;
    if (payment.status !== 'PENDING' || !payment.expiresAt || payment.expiresAt <= new Date()) throw new ConflictException(paymentErrors.expired(lang));
    if (view.processing) throw new ConflictException(paymentErrors.inReview(lang));
    if (view.pix && dto.method === 'PIX') return view;
    const before = attemptsOf(payment);
    if (before.count >= MAX_ATTEMPTS) throw new ConflictException(paymentErrors.tooMany(lang));

    // Un Pix sin pagar se anula antes de cobrar de otra forma: si no, se podría pagar dos veces.
    const last = before.orders[before.orders.length - 1];
    if (last && before.status === 'pending') {
      const paid = await this.cancelOrder(last, lang);
      if (paid) {
        await this.apply(paid);
        return this.view(await this.prisma.payment.findUniqueOrThrow({ where: { id } }));
      }
    }

    // Se apunta el intento antes de cobrar; dos pulsaciones a la vez no pasan las dos.
    const attempts: Attempts = { count: before.count + 1, orders: before.orders, status: undefined, pix: null };
    const { count } = await this.prisma.payment.updateMany({
      where: { id, status: 'PENDING', updatedAt: payment.updatedAt }, data: { externalData: attempts, updatedAt: new Date() },
    });
    if (!count) throw new ConflictException(paymentErrors.inReview(lang));

    const amount = Number(payment.amount).toFixed(2);
    const pixUntil = new Date(Date.now() + PIX_MINUTES * 60_000);
    let order: MpOrder;
    try {
      order = await this.mp.createOrder(
        {
          type: 'online',
          processing_mode: 'automatic',
          external_reference: id,
          total_amount: amount,
          description: payment.description,
          payer: {
            email: found.user.email,
            first_name: found.user.firstName,
            last_name: found.user.lastName,
            ...(dto.method === 'CARD' ? { identification: { type: dto.document!.length === 14 ? 'CNPJ' : 'CPF', number: dto.document } } : {}),
          },
          transactions: {
            payments: [
              dto.method === 'PIX'
                ? { amount, payment_method: { id: 'pix', type: 'bank_transfer' }, expiration_time: `PT${PIX_MINUTES}M` }
                : { amount, payment_method: { id: dto.paymentMethodId, type: dto.paymentTypeId, token: dto.token, installments: 1 } },
            ],
          },
        },
        `${id}-${attempts.count}`,
      );
    } catch (error) {
      if (!(error instanceof MercadoPagoError)) throw error;
      this.logger.error(`No se pudo cobrar ${id}: ${error.message}`);
      if (dto.method === 'CARD' && [400, 402].includes(error.status)) throw new BadRequestException(paymentErrors.card(lang));
      throw new BadGatewayException(paymentErrors.gateway(lang));
    }

    const method = order.transactions?.payments?.[0]?.payment_method;
    await this.prisma.payment.updateMany({
      where: { id },
      data: {
        externalData: {
          count: attempts.count,
          orders: [...before.orders, order.id],
          status: orderAsPayment(order).status,
          pix: method?.qr_code ? { code: method.qr_code, image: method.qr_code_base64 ?? null, expiresAt: pixUntil.toISOString() } : null,
        },
      },
    });
    await this.apply({ ...orderAsPayment(order), external_reference: id });
    return this.view(await this.prisma.payment.findUniqueOrThrow({ where: { id } }));
  }

  /** Si al anularla resulta que ya estaba pagada, la devuelve. */
  private async cancelOrder(orderId: string, lang: string): Promise<MpPayment | null> {
    try {
      await this.mp.cancelOrder(orderId);
      return null;
    } catch {
      const current = await this.mp.payment(orderId).catch(() => null);
      if (current?.status === 'approved') return current;
      if (current && !WAITING.includes(current.status)) return null;
      throw new BadGatewayException(paymentErrors.gateway(lang));
    }
  }

  // ---- Consultar ----

  async get(id: string, user: User) {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment || (payment.userId !== user.id && user.role !== 'ADMIN')) throw new NotFoundException('Pago no encontrado');
    return this.view(await this.refresh(payment));
  }

  async forBusiness(businessId: string, user: User) {
    await getOwnedBusiness(this.prisma, businessId, user);
    const payments = await this.prisma.payment.findMany({
      where: { businessId, status: { in: ['COMPLETED', 'REFUNDED'] } }, orderBy: { createdAt: 'desc' }, take: 50,
    });
    return payments.map((p) => this.view(p));
  }

  async listForAdmin({ status, page = 1 }: ListPaymentsDto) {
    const where: Prisma.PaymentWhereInput = {
      orderId: null,
      ...(status === 'PROBLEM' ? { problem: { not: null } } : status ? { status: status as any } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.payment.findMany({
        where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
        include: { user: { select: { id: true, firstName: true, lastName: true } }, business: { select: { id: true, name: true } } },
      }),
      this.prisma.payment.count({ where }),
    ]);
    return {
      data: rows.map((p) => ({ ...this.view(p), problem: p.problem, externalId: p.externalId, user: p.user, business: p.business })),
      total,
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
    };
  }

  private view(p: Payment) {
    const { status: reported, pix } = attemptsOf(p);
    const pending = p.status === 'PENDING';
    const waiting = pending && !!reported && WAITING.includes(reported);
    const processing = waiting && !pix;
    return {
      id: p.id,
      type: p.type as PaymentType,
      status: p.status,
      description: p.description,
      amount: p.amount,
      method: p.method,
      businessId: p.businessId,
      createdAt: p.createdAt,
      paidAt: p.paidAt,
      refundedAt: p.refundedAt,
      /** QR de Pix por pagar. */
      pix: waiting && pix && new Date(pix.expiresAt) > new Date() ? pix : null,
      /** Tarjeta en revisión: aún no hay resultado. */
      processing,
      rejected: pending && reported === 'rejected',
      payable: pending && !processing && paymentsConnected() && !!p.expiresAt && p.expiresAt > new Date(),
      cardKey: pending ? publicKey() : null,
    };
  }

  // ---- Resultado ----

  /** Pregunta a Mercado Pago por un pago pendiente. Si no responde, se queda como estaba. */
  private async refresh(payment: Payment): Promise<Payment> {
    if (payment.status !== 'PENDING' || !paymentsConnected()) return payment;
    try {
      await this.sync(payment);
    } catch (error) {
      this.logger.warn(`No se pudo consultar el pago ${payment.id}: ${(error as Error).message}`);
    }
    return this.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
  }

  async sync(payment: Payment, now = new Date()) {
    const found: MpPayment[] = [];
    // Solo la última: las anteriores se rechazaron o se anularon antes de abrir otra.
    for (const id of attemptsOf(payment).orders.slice(-1)) found.push(await this.mp.payment(id));
    for (const p of found) await this.apply(p);
    const age = now.getTime() - (payment.expiresAt ?? payment.createdAt).getTime();
    const waiting = found.some((p) => WAITING.includes(p.status));
    if (age > (waiting ? REVIEW_MARGIN_MS : EXPIRY_MARGIN_MS)) {
      await this.prisma.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED' } });
    }
  }

  /** Aplica lo que dice Mercado Pago. Se puede llamar las veces que haga falta con el mismo pago. */
  async apply(p: MpPayment) {
    const id = String(p.id);
    const payment = p.external_reference ? await this.prisma.payment.findUnique({ where: { id: p.external_reference } }) : null;
    if (!payment) return;

    if (p.status === 'approved') return this.settle(payment, p);
    if (p.status === 'refunded' || p.status === 'charged_back') {
      if (payment.externalId === id) await this.markRefunded(payment);
      return;
    }
    const attempts = attemptsOf(payment);
    if (attempts.orders[attempts.orders.length - 1] !== id || attempts.status === p.status) return;
    // Con `updatedAt` no se pisa un intento que haya empezado mientras tanto.
    await this.prisma.payment.updateMany({
      where: { id: payment.id, status: 'PENDING', updatedAt: payment.updatedAt }, data: { externalData: { ...attempts, status: p.status } },
    });
  }

  private async settle(payment: Payment, p: MpPayment) {
    const externalId = String(p.id);
    const paid = { status: 'COMPLETED' as const, externalId, method: methodOf(p), paidAt: p.date_approved ? new Date(p.date_approved) : new Date() };
    // Un pago que llega después de darlo por vencido también se entrega.
    const open = { id: payment.id, status: { in: ['PENDING', 'FAILED'] as ('PENDING' | 'FAILED')[] } };
    try {
      assertPaidInFull(p, payment.amount);
      // Cobro y entrega van juntos: o quedan los dos o ninguno, y la fila bloqueada impide entregar dos veces.
      const done = await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.payment.updateMany({ where: open, data: { ...paid, fulfilledAt: new Date() } });
        if (!count) return null;
        const delivery = await this.delivery.deliver(tx, payment);
        await tx.payment.update({ where: { id: payment.id }, data: { details: { ...(payment.details as object), ...delivery.details } } });
        return delivery;
      });
      if (done) return void (await done.notify());
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      this.logger.error(`Pago ${payment.id} cobrado que no se puede entregar: ${error.message}`);
      const { count } = await this.prisma.payment.updateMany({ where: open, data: { ...paid, problem: 'undeliverable' } });
      if (count) return this.returnUndelivered(payment.id);
    }

    // Ya estaba resuelto. Si lo pagaron dos veces, el segundo se devuelve.
    const current = await this.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
    if (current.externalId && current.externalId !== externalId) {
      await this.mp.refund(externalId);
      this.logger.warn(`Pago ${payment.id} cobrado dos veces: devuelto el segundo`);
    }
  }

  /** Si falla, el pago queda marcado y la revisión periódica lo vuelve a intentar. */
  async returnUndelivered(id: string) {
    await this.refund(id, null, 'pt').catch((error) => this.logger.error(`No se pudo devolver el pago ${id}: ${(error as Error).message}`));
  }

  // ---- Devolver ----

  async refund(id: string, adminId: string | null, lang: string, silent = false) {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException('Pago no encontrado');
    if (payment.status !== 'COMPLETED' || !payment.externalId) throw new BadRequestException(paymentErrors.notRefundable(lang));
    try {
      await this.mp.refund(payment.externalId);
    } catch {
      // Puede que ya se hubiera devuelto desde la página de Mercado Pago.
      const current = await this.mp.payment(payment.externalId).catch(() => null);
      if (!current || !['refunded', 'charged_back'].includes(current.status)) throw new BadGatewayException(paymentErrors.gateway(lang));
    }
    await this.markRefunded(payment, silent);
    if (adminId) {
      await this.prisma.activityLog.create({
        data: { userId: adminId, action: 'PAYMENT_REFUNDED', entityType: 'Payment', entityId: id, metadata: { amount: Number(payment.amount) } },
      });
    }
    return { id };
  }

  /** El dinero volvió a quien pagó: se retira lo entregado. */
  async markRefunded(payment: Payment, silent = false) {
    const done = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.payment.updateMany({ where: { id: payment.id, status: 'COMPLETED' }, data: { status: 'REFUNDED', refundedAt: new Date(), problem: null } });
      if (count && payment.fulfilledAt) await this.delivery.revoke(tx, payment);
      return count > 0;
    });
    if (!done || silent) return;
    const user = await this.prisma.user.findUnique({ where: { id: payment.userId }, select: { language: true, deletedAt: true } });
    if (user && !user.deletedAt) await this.notify(payment.userId, paymentNotices.refunded(payment.description ?? '', user.language), { paymentId: payment.id });
  }

  // ---- Banners pagados ----

  async reviewBanner(id: string, dto: ReviewBannerDto, adminId: string, lang: string) {
    const banner = await this.prisma.banner.findUnique({
      where: { id },
      include: { business: { select: { user: { select: { id: true, language: true } }, cityRef: { select: { timezone: true } } } } },
    });
    if (!banner) throw new NotFoundException('Banner no encontrado');
    if (banner.review !== 'PENDING') throw new ConflictException(paymentErrors.reviewed(lang));
    const owner = banner.business?.user;

    if (dto.decision === 'REJECTED') {
      const reason = dto.reason!.trim().replace(/\.+$/, '');
      const payment = await this.prisma.payment.findFirst({ where: { type: 'BANNER', status: 'COMPLETED', details: { path: ['bannerId'], equals: id } } });
      // Primero el dinero: si no se puede devolver, el banner sigue por revisar.
      if (payment) await this.refund(payment.id, adminId, lang, true);
      await this.prisma.banner.update({ where: { id }, data: { review: 'REJECTED', isActive: false, rejectReason: reason } });
      if (owner) await this.notify(owner.id, paymentNotices.bannerRejected(banner.title, reason, owner.language), { bannerId: id });
      return { id };
    }

    const tz = banner.business?.cityRef?.timezone ?? DEFAULT_TIMEZONE;
    const now = new Date();
    let { startDate, endDate } = banner;
    if (startDate < now) {
      // Se aprueba tarde: las semanas pagadas empiezan a contar mañana y lo que queda de hoy se regala.
      startDate = now;
      endDate = new Date(startOfZonedDay(addDaysToKey(dayKeyInTz(now, tz), 1 + (banner.weeks ?? 1) * 7), tz).getTime() - 1000);
    }
    const { count } = await this.prisma.banner.updateMany({ where: { id, review: 'PENDING' }, data: { review: 'APPROVED', isActive: true, startDate, endDate } });
    if (!count) throw new ConflictException(paymentErrors.reviewed(lang));
    if (owner) await this.notify(owner.id, paymentNotices.bannerApproved(banner.title, startDate, endDate, tz, owner.language), { bannerId: id });
    return { id };
  }

  notify(userId: string, text: { title: string; message: string }, data: object) {
    return this.notifications.create({ userId, type: 'SYSTEM_ANNOUNCEMENT', ...text, data } as any);
  }
}
