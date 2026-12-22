import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_TIMEZONE, hourInTz } from '../../common/utils/timezone';
import { NotificationsService } from '../notifications/notifications.service';
import { DAY_MS, expiryNotice, NOTICE_DAYS } from './listing-expiry';

const EVERY_MS = 60 * 60 * 1000;
const FIRST_RUN_MS = 60 * 1000;
/** Los avisos solo salen de día, en la hora de la ciudad. */
const FROM_HOUR = 9;
const TO_HOUR = 20;

/** Avisa a los dueños unos días antes de que caduque su anuncio. */
@Injectable()
export class ListingExpiryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ListingExpiryService.name);
  private timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit() {
    const run = () => void this.sendNotices().catch((error) => this.logger.error('No se pudo avisar de los anuncios por caducar', error));
    this.timers = [setTimeout(run, FIRST_RUN_MS), setInterval(run, EVERY_MS)];
    this.timers.forEach((timer) => timer.unref());
  }

  onModuleDestroy() {
    this.timers.forEach((timer) => clearTimeout(timer));
  }

  async sendNotices(now = new Date()): Promise<number> {
    const listings = await this.prisma.listing.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        expiryNoticeAt: null,
        expiresAt: { gt: now, lte: new Date(now.getTime() + NOTICE_DAYS * DAY_MS) },
      },
      orderBy: { expiresAt: 'asc' },
      take: 500,
      select: {
        id: true,
        title: true,
        userId: true,
        user: { select: { language: true } },
        cityRef: { select: { timezone: true } },
      },
    });
    let sent = 0;
    for (const listing of listings) {
      const hour = hourInTz(now, listing.cityRef?.timezone ?? DEFAULT_TIMEZONE);
      if (hour < FROM_HOUR || hour >= TO_HOUR) continue;
      // Se marca antes de avisar: con varios servidores, solo uno lo consigue.
      const { count } = await this.prisma.listing.updateMany({
        where: { id: listing.id, expiryNoticeAt: null },
        data: { expiryNoticeAt: now },
      });
      if (count === 0) continue;
      await this.notifications.create({
        userId: listing.userId,
        type: 'LISTING_UPDATE',
        ...expiryNotice(listing.title, listing.user.language),
        data: { listingId: listing.id },
      } as any);
      sent++;
    }
    return sent;
  }
}
