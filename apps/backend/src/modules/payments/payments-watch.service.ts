import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { paymentsConnected } from './mercadopago.config';
import { PaymentsService } from './payments.service';
import { SubscriptionsService } from './subscriptions.service';

const EVERY_MS = 5 * 60 * 1000;
const FIRST_RUN_MS = 60 * 1000;
const LOCK_KEY = 'payments-watch:lock';
const LOCK_SECONDS = 4 * 60;
const HOUR_MS = 60 * 60 * 1000;
const BATCH = 100;

/** Red de seguridad: si se pierde un aviso de Mercado Pago, se pregunta por lo que sigue pendiente. */
@Injectable()
export class PaymentsWatchService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PaymentsWatchService.name);
  private timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly payments: PaymentsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  onModuleInit() {
    const run = () => void this.runOnce().catch((error) => this.logger.error('No se pudieron revisar los pagos', error));
    this.timers = [setTimeout(run, FIRST_RUN_MS), setInterval(run, EVERY_MS)];
    this.timers.forEach((timer) => timer.unref());
  }

  onModuleDestroy() {
    this.timers.forEach((timer) => clearTimeout(timer));
  }

  private async runOnce() {
    if (!paymentsConnected()) return;
    if (await this.redis.getClient().set(LOCK_KEY, '1', 'EX', LOCK_SECONDS, 'NX')) await this.review();
  }

  async review(now = new Date()) {
    const pending = await this.prisma.payment.findMany({ where: { status: 'PENDING', orderId: null, expiresAt: { not: null } }, orderBy: { updatedAt: 'asc' }, take: BATCH });
    for (const payment of pending) {
      await this.attempt(payment.id, async () => {
        await this.payments.sync(payment, now);
        // Para que el próximo turno empiece por los que llevan más sin mirarse.
        await this.prisma.payment.update({ where: { id: payment.id }, data: { updatedAt: new Date() } });
      });
    }

    const undelivered = await this.prisma.payment.findMany({ where: { status: 'COMPLETED', problem: 'undeliverable' }, select: { id: true }, take: BATCH });
    for (const { id } of undelivered) await this.payments.returnUndelivered(id);

    const ago = (hours: number) => new Date(now.getTime() - hours * HOUR_MS);
    const subscriptions = await this.prisma.subscription.findMany({
      where: {
        externalId: { not: null },
        OR: [
          { status: 'PENDING', startDate: { gt: ago(24) } },
          { status: { in: ['PENDING', 'ACTIVE', 'PAUSED'] }, updatedAt: { lt: ago(6) } },
          { status: 'ACTIVE', nextBillingDate: { lt: now }, updatedAt: { lt: ago(1) } },
        ],
      },
      orderBy: { updatedAt: 'asc' },
      take: BATCH,
    });
    for (const row of subscriptions) await this.attempt(row.id, () => this.subscriptions.sync(row));
  }

  private async attempt(id: string, work: () => Promise<unknown>) {
    try {
      await work();
    } catch (error) {
      this.logger.warn(`${id}: ${(error as Error).message}`);
    }
  }
}
