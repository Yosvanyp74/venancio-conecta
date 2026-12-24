import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_TIMEZONE, hourInTz } from '../../common/utils/timezone';
import { DAY_MS } from '../listings/listing-expiry';
import { NotificationsService } from '../notifications/notifications.service';
import { activeLimits, currentPlan, graceUntil, plansApply } from './monetization.config';
import { MonetizationService } from './monetization.service';
import { planNotices } from './plan-texts';

const EVERY_MS = 60 * 60 * 1000;
const FIRST_RUN_MS = 90 * 1000;
const LOCK_KEY = 'plan-watch:lock';
const LOCK_SECONDS = 10 * 60;
/** Los avisos solo salen de día, en la hora de la ciudad. */
const FROM_HOUR = 9;
const TO_HOUR = 20;
const EXPIRY_NOTICE_DAYS = 7;
const BATCH = 200;

/** Avisa de los planes que empiezan o vencen y cierra los pedidos en línea a quien su plan no los incluye. */
@Injectable()
export class PlanWatchService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PlanWatchService.name);
  private timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly monetization: MonetizationService,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit() {
    const run = () => void this.runOnce().catch((error) => this.logger.error('No se pudieron revisar los planes', error));
    this.timers = [setTimeout(run, FIRST_RUN_MS), setInterval(run, EVERY_MS)];
    this.timers.forEach((timer) => timer.unref());
  }

  onModuleDestroy() {
    this.timers.forEach((timer) => clearTimeout(timer));
  }

  /** Con varios servidores, solo uno hace la revisión. */
  private async runOnce() {
    if (await this.redis.getClient().set(LOCK_KEY, '1', 'EX', LOCK_SECONDS, 'NX')) await this.review();
  }

  async review(now = new Date()): Promise<number> {
    const settings = await this.monetization.getSettings();
    if (settings.features.plans === 'off') return 0;

    let sent = 0;
    let cursor: string | undefined;
    for (;;) {
      const businesses = await this.prisma.business.findMany({
        where: { deletedAt: null, ...(settings.features.plans === 'test' ? { userId: { in: settings.testUserIds } } : {}) },
        orderBy: { id: 'asc' },
        take: BATCH,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        include: { user: { select: { language: true } }, cityRef: { select: { timezone: true } }, subscription: { select: { status: true } } },
      });
      for (const b of businesses) {
        const tz = b.cityRef?.timezone ?? DEFAULT_TIMEZONE;
        const hour = hourInTz(now, tz);
        if (hour < FROM_HOUR || hour >= TO_HOUR || !plansApply(settings, b)) continue;
        const lang = b.user.language;

        const grace = graceUntil(settings, b, now);
        if (grace) sent += await this.notice(b, `grace:${settings.plansActivatedAt}`, planNotices.grace(b.name, grace, tz, lang));

        const plan = currentPlan(b, now);
        // Con la renovación automática en marcha no hay nada que avisar.
        if (plan !== 'FREE' && b.subscription?.status !== 'ACTIVE' && b.planExpiresAt && b.planExpiresAt.getTime() - now.getTime() <= EXPIRY_NOTICE_DAYS * DAY_MS) {
          sent += await this.notice(b, `expiring:${b.planExpiresAt.toISOString()}`, planNotices.expiring(b.name, plan, b.planExpiresAt, tz, lang));
        }

        if (b.acceptsOrders && activeLimits(settings, b, now)?.onlineOrders === false) {
          await this.prisma.business.update({ where: { id: b.id }, data: { acceptsOrders: false } });
          sent += await this.notice(b, `orders-off:${now.toISOString()}`, planNotices.ordersOff(b.name, lang));
        }
      }
      if (businesses.length < BATCH) return sent;
      cursor = businesses[businesses.length - 1].id;
    }
  }

  /** Una sola vez por motivo. Se apunta aparte porque el usuario puede borrar sus avisos. */
  private async notice(business: { id: string; userId: string }, reason: string, text: { title: string; message: string }) {
    const where = { action: 'PLAN_NOTICE', entityType: 'Business', entityId: business.id };
    const done = await this.prisma.activityLog.findFirst({ where: { ...where, metadata: { path: ['reason'], equals: reason } }, select: { id: true } });
    if (done) return 0;
    await this.prisma.activityLog.create({ data: { ...where, userId: business.userId, metadata: { reason } } });
    await this.notifications.create({
      userId: business.userId,
      type: 'SYSTEM_ANNOUNCEMENT',
      ...text,
      data: { planBusinessId: business.id },
    } as any);
    return 1;
  }
}
