import { BadGatewayException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, Subscription, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { DeliveryService } from './delivery.service';
import { SubscribePlanDto } from './dto';
import { chargePaymentId, MercadoPagoClient, MercadoPagoError, MpPayment, MpSubscription } from './mercadopago.client';
import { paymentErrors, paymentNotices, paymentTitles } from './payment-texts';
import { assertPaidInFull, businessUrl, methodOf, PaymentsService } from './payments.service';

const REFERENCE = 'sub_';
/** Margen para que el plan no caduque mientras se cobra el mes siguiente. */
const RENEWAL_MARGIN_DAYS = 3;
const STATUS: Record<string, SubscriptionStatus> = { pending: 'PENDING', authorized: 'ACTIVE', paused: 'PAUSED', cancelled: 'CANCELLED' };
/** Mientras esté así, Mercado Pago puede cobrar. */
const LIVE: SubscriptionStatus[] = ['PENDING', 'ACTIVE', 'PAUSED'];

/** Renovación automática del plan de un negocio: una suscripción de Mercado Pago que cobra cada mes en la tarjeta. */
@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mp: MercadoPagoClient,
    private readonly payments: PaymentsService,
    private readonly delivery: DeliveryService,
  ) {}

  async subscribe(dto: SubscribePlanDto, user: { id: string; role: string }, lang: string) {
    const { business, price, subscription } = await this.payments.planToBuy(dto, user, lang);
    const now = new Date();
    try {
      // Un enlace anterior sin usar se anula: si no, se podría pagar dos veces.
      if (subscription) await this.stop(subscription);
      const data = {
        plan: dto.plan, status: 'PENDING' as const, price, billingPeriod: 'monthly', startDate: now, endDate: now,
        externalId: null, checkoutUrl: null, nextBillingDate: null, cancelledAt: null,
      };
      const row = await this.prisma.subscription.upsert({ where: { businessId: business.id }, create: { ...data, businessId: business.id }, update: data });
      const created = await this.mp.createSubscription({
        reason: paymentTitles.plan(dto.plan, business.name, lang),
        external_reference: REFERENCE + row.id,
        payer_email: dto.payerEmail,
        auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: price, currency_id: 'BRL' },
        back_url: businessUrl('/plan?subscription=1'),
        status: 'pending',
      });
      if (!created.init_point) throw new MercadoPagoError(0, 'Respuesta sin dirección de pago');
      await this.prisma.subscription.update({ where: { id: row.id }, data: { externalId: created.id, checkoutUrl: created.init_point } });
      return { checkoutUrl: created.init_point };
    } catch (error) {
      if (!(error instanceof MercadoPagoError)) throw error;
      this.logger.error(`No se pudo crear la suscripción de ${business.id}: ${error.message}`);
      throw new BadGatewayException(paymentErrors.gateway(lang));
    }
  }

  /** El plan sigue hasta su fecha de fin. */
  async cancel(businessId: string, user: { id: string; role: string }, lang: string) {
    await getOwnedBusiness(this.prisma, businessId, user);
    const row = await this.prisma.subscription.findUnique({ where: { businessId } });
    if (!row || !LIVE.includes(row.status)) throw new NotFoundException(paymentErrors.noSubscription(lang));
    await this.cancelForBusiness(businessId, lang);
    return { businessId };
  }

  /** Para dejar de cobrar a un negocio que desaparece. Si no se puede cancelar, lanza: no se puede seguir cobrando a quien ya no está. */
  async cancelForBusiness(businessId: string, lang = 'pt') {
    const row = await this.prisma.subscription.findUnique({ where: { businessId } });
    if (!row || !LIVE.includes(row.status)) return;
    try {
      await this.stop(row);
    } catch (error) {
      this.logger.error(`No se pudo cancelar la suscripción ${row.id}: ${(error as Error).message}`);
      throw new BadGatewayException(paymentErrors.gateway(lang));
    }
  }

  private async stop(row: Subscription) {
    if (row.externalId && LIVE.includes(row.status)) {
      try {
        await this.mp.cancelSubscription(row.externalId);
      } catch (error) {
        const current = await this.mp.subscription(row.externalId).catch(() => null);
        if (current?.status !== 'cancelled') throw error;
      }
      // Por si se cobró justo antes.
      await this.syncCharges(row).catch((error) => this.logger.warn(`Cobros de ${row.id}: ${(error as Error).message}`));
    }
    await this.prisma.subscription.update({ where: { id: row.id }, data: { status: 'CANCELLED', cancelledAt: new Date(), checkoutUrl: null, nextBillingDate: null } });
  }

  listForAdmin() {
    return this.prisma.subscription.findMany({
      where: { status: { in: ['ACTIVE', 'PAUSED'] } },
      orderBy: { nextBillingDate: 'asc' },
      select: { id: true, plan: true, status: true, price: true, nextBillingDate: true, business: { select: { id: true, name: true } } },
    });
  }

  // ---- Avisos de Mercado Pago ----

  isReference = (reference?: string | null) => !!reference?.startsWith(REFERENCE);

  /** Aviso de cambio en una suscripción. */
  async syncByExternalId(externalId: string) {
    const row = await this.prisma.subscription.findUnique({ where: { externalId } });
    if (row) await this.sync(row);
  }

  /** Aviso de un cobro mensual. */
  async applyCharge(chargeId: string) {
    const charge = await this.mp.charge(chargeId);
    const row = await this.prisma.subscription.findUnique({ where: { externalId: charge.preapproval_id } });
    const paymentId = chargePaymentId(charge);
    if (row && paymentId) await this.record(row, await this.mp.payment(paymentId));
  }

  /** Aviso de un pago que pertenece a una suscripción. */
  async applyPayment(p: MpPayment) {
    const row = await this.prisma.subscription.findUnique({ where: { id: p.external_reference!.slice(REFERENCE.length) } });
    if (row) await this.record(row, p);
  }

  async sync(row: Subscription) {
    if (!row.externalId) return;
    const current: MpSubscription = await this.mp.subscription(row.externalId);
    const status = STATUS[current.status] ?? row.status;
    await this.syncCharges(row);
    const { count } = await this.prisma.subscription.updateMany({
      // Si mientras tanto se cambió por otra, no se pisa.
      where: { id: row.id, externalId: row.externalId },
      data: {
        status,
        nextBillingDate: status === 'ACTIVE' && current.next_payment_date ? new Date(current.next_payment_date) : null,
        ...(status === 'PENDING' ? {} : { checkoutUrl: null }),
        ...(status === 'CANCELLED' && !row.cancelledAt ? { cancelledAt: new Date() } : {}),
      },
    });
    if (count && row.status === 'ACTIVE' && (status === 'PAUSED' || status === 'CANCELLED')) await this.warnStopped(row);
  }

  private async syncCharges(row: Subscription) {
    if (!row.externalId) return;
    const ids = (await this.mp.chargesOf(row.externalId)).map(chargePaymentId).filter((id): id is string => !!id);
    const known = await this.prisma.payment.findMany({ where: { externalId: { in: ids } }, select: { externalId: true } });
    for (const id of ids) {
      if (!known.some((k) => k.externalId === id)) await this.record(row, await this.mp.payment(id));
    }
  }

  private async record(row: Subscription, p: MpPayment) {
    const externalId = String(p.id);
    const existing = await this.prisma.payment.findUnique({ where: { externalId } });
    if (existing) {
      if (p.status === 'refunded' || p.status === 'charged_back') await this.payments.markRefunded(existing);
      return;
    }
    if (p.status !== 'approved') return;

    const business = await this.prisma.business.findUniqueOrThrow({ where: { id: row.businessId }, select: { name: true, userId: true, user: { select: { language: true } } } });
    const data = {
      userId: business.userId, businessId: row.businessId, subscriptionId: row.id, type: 'PLAN', amount: p.transaction_amount,
      description: paymentTitles.plan(row.plan, business.name, business.user.language), details: { plan: row.plan },
      status: 'COMPLETED' as const, externalId, method: methodOf(p), paidAt: p.date_approved ? new Date(p.date_approved) : new Date(),
    };
    try {
      assertPaidInFull(p, row.price);
      const done = await this.prisma.$transaction(async (tx) => {
        const first = (await tx.payment.count({ where: { subscriptionId: row.id, status: 'COMPLETED', createdAt: { gte: row.startDate } } })) === 0;
        // `externalId` es único: si dos avisos llegan a la vez, solo uno lo crea.
        const payment = await tx.payment.create({ data: { ...data, fulfilledAt: new Date() } });
        const delivery = await this.delivery.deliver(tx, payment, first ? RENEWAL_MARGIN_DAYS : 0);
        await tx.payment.update({ where: { id: payment.id }, data: { details: { ...data.details, ...delivery.details } } });
        return delivery;
      });
      await done.notify();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return;
      if (!(error instanceof HttpException)) throw error;
      this.logger.error(`Cuota ${externalId} cobrada que no se puede entregar: ${error.message}`);
      const payment = await this.prisma.payment.create({ data: { ...data, problem: 'undeliverable' } });
      await this.payments.returnUndelivered(payment.id);
    }
  }

  private async warnStopped(row: Subscription) {
    const business = await this.prisma.business.findUnique({ where: { id: row.businessId }, select: { name: true, userId: true, deletedAt: true, user: { select: { language: true } } } });
    if (business && !business.deletedAt) await this.payments.notify(business.userId, paymentNotices.renewalStopped(business.name, business.user.language), { planBusinessId: row.businessId });
  }
}
