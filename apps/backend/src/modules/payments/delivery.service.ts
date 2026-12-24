import { Injectable, NotFoundException } from '@nestjs/common';
import { Payment, Prisma, SubscriptionPlan } from '@prisma/client';
import { addDaysToKey, DEFAULT_TIMEZONE, startOfZonedDay } from '../../common/utils/timezone';
import { HighlightsService } from '../monetization/highlights.service';
import { BannerPlacement } from '../monetization/monetization.config';
import { MonetizationService } from '../monetization/monetization.service';
import { NotificationsService } from '../notifications/notifications.service';
import { paymentNotices } from './payment-texts';

export type PaymentType = 'HIGHLIGHT' | 'BANNER' | 'PLAN';

export interface HighlightDetails { listingId?: string; jobId?: string; days: number; highlightId?: string }
export interface BannerDetails { title: string; image: string; link: string | null; placement: BannerPlacement; firstDay: string; weeks: number; bannerId?: string }
export interface PlanDetails { plan: SubscriptionPlan; previousPlan?: SubscriptionPlan; previousUntil?: string | null; from?: string; until?: string }

export type Delivery = { details: object; notify: () => Promise<unknown> };

/** Entrega lo que se pagó, y lo retira si el dinero se devuelve. Si algo ya no se puede entregar, lanza una excepción HTTP. */
@Injectable()
export class DeliveryService {
  constructor(
    private readonly highlights: HighlightsService,
    private readonly monetization: MonetizationService,
    private readonly notifications: NotificationsService,
  ) {}

  /** `extraDays`: margen de la primera cuota de una suscripción, para que el plan no caduque mientras se cobra la siguiente. */
  async deliver(tx: Prisma.TransactionClient, payment: Pick<Payment, 'type' | 'businessId' | 'details'>, extraDays = 0): Promise<Delivery> {
    switch (payment.type as PaymentType) {
      case 'HIGHLIGHT': {
        const { listingId, jobId, days } = payment.details as unknown as HighlightDetails;
        const { highlight, notify } = await this.highlights.grant(tx, { listingId, jobId, days }, null);
        return { details: { highlightId: highlight.id }, notify };
      }
      case 'BANNER':
        return this.banner(tx, payment);
      case 'PLAN': {
        const { plan } = payment.details as unknown as PlanDetails;
        const { notify, ...details } = await this.monetization.extendPlan(tx, payment.businessId ?? '', plan, extraDays);
        return { details, notify };
      }
    }
  }

  async revoke(tx: Prisma.TransactionClient, payment: Pick<Payment, 'type' | 'businessId' | 'details'>) {
    const details = payment.details as any;
    switch (payment.type as PaymentType) {
      case 'HIGHLIGHT':
        await tx.highlight.deleteMany({ where: { id: (details as HighlightDetails).highlightId ?? '' } });
        return;
      case 'BANNER':
        await tx.banner.updateMany({ where: { id: (details as BannerDetails).bannerId ?? '' }, data: { review: 'REJECTED', isActive: false } });
        return;
      case 'PLAN':
        await this.monetization.takeBackPlan(tx, payment.businessId ?? '', details as PlanDetails);
    }
  }

  private async banner(tx: Prisma.TransactionClient, payment: Pick<Payment, 'businessId' | 'details'>): Promise<Delivery> {
    const d = payment.details as unknown as BannerDetails;
    const business = await tx.business.findFirst({
      where: { id: payment.businessId ?? '', deletedAt: null },
      select: { id: true, name: true, cityId: true, user: { select: { id: true, language: true } }, cityRef: { select: { timezone: true } } },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    const tz = business.cityRef?.timezone ?? DEFAULT_TIMEZONE;
    const banner = await tx.banner.create({
      data: {
        title: d.title,
        image: d.image,
        link: d.link,
        businessId: business.id,
        placement: d.placement,
        targetCities: business.cityId ? [business.cityId] : [],
        weeks: d.weeks,
        review: 'PENDING',
        // Al aprobarlo se ajustan si el primer día ya pasó.
        startDate: startOfZonedDay(d.firstDay, tz),
        endDate: new Date(startOfZonedDay(addDaysToKey(d.firstDay, d.weeks * 7), tz).getTime() - 1000),
      },
    });
    const admins = await tx.user.findMany({ where: { role: 'ADMIN', status: 'ACTIVE', deletedAt: null }, select: { id: true, language: true } });
    return {
      details: { bannerId: banner.id },
      notify: async () => {
        const send = (userId: string, text: object) => this.notifications.create({ userId, type: 'SYSTEM_ANNOUNCEMENT', ...text, data: { bannerId: banner.id } } as any);
        await send(business.user.id, paymentNotices.bannerReceived(d.title, business.user.language));
        for (const admin of admins) await send(admin.id, paymentNotices.bannerToReview(d.title, business.name, admin.language));
      },
    };
  }
}
