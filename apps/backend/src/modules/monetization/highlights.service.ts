import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { DEFAULT_TIMEZONE } from '../../common/utils/timezone';
import { DAY_MS } from '../listings/listing-expiry';
import { NotificationsService } from '../notifications/notifications.service';
import { BannersService } from './banners.service';
import { CreateHighlightDto } from './dto';
import { featureApplies, pricesApply } from './monetization.config';
import { MonetizationService } from './monetization.service';
import { highlightErrors, highlightNotice } from './plan-texts';

export type HighlightKind = 'listing' | 'job';

/** Anuncios y empleos destacados: van delante en los listados y llevan una etiqueta. */
@Injectable()
export class HighlightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly monetization: MonetizationService,
    private readonly notifications: NotificationsService,
    private readonly banners: BannersService,
  ) {}

  /** Lo destacado ahora, con la fecha en que termina. Vacío si la función no está encendida para quien mira. */
  async active(kind: HighlightKind, viewerId?: string | null, now = new Date()): Promise<Map<string, Date>> {
    const result = new Map<string, Date>();
    if (!featureApplies(await this.monetization.getSettings(), 'highlights', viewerId)) return result;

    const rows = await this.prisma.highlight.findMany({
      where: { endsAt: { gt: now }, ...(kind === 'listing' ? { listingId: { not: null } } : { jobId: { not: null } }) },
      select: { listingId: true, jobId: true, startsAt: true, endsAt: true },
      // Una prórroga empieza donde acaba la anterior: así la última fecha es la que cuenta.
      orderBy: { endsAt: 'asc' },
    });
    const started = new Set(rows.filter((r) => r.startsAt <= now).map((r) => r.listingId ?? r.jobId));
    for (const r of rows) {
      const id = (r.listingId ?? r.jobId)!;
      if (started.has(id)) result.set(id, r.endsAt);
    }
    return result;
  }

  /** Marca cada fila con `isFeatured` y `featuredUntil`. */
  mark<T extends { id: string }>(rows: T[], active: Map<string, Date>) {
    return rows.map((row) => ({ ...row, isFeatured: active.has(row.id), featuredUntil: active.get(row.id) ?? null }));
  }

  /** Precios para quien quiere destacar algo suyo (`enabled: false` si está apagado o es gratis: entonces lo decide la administración). */
  async options(userId: string) {
    const s = await this.monetization.getSettings();
    if (!pricesApply(s, 'highlights', userId)) return { enabled: false as const };
    return { enabled: true as const, prices: s.highlightPrices, contactEmail: s.company.email || null };
  }

  /** Página «Publicidad» del comerciante: precios, sus empleos destacados y el resultado de sus banners. */
  async forBusiness(businessId: string, user: { id: string; role: string }) {
    const business = await getOwnedBusiness(this.prisma, businessId, user);
    const s = await this.monetization.getSettings();
    const jobs = featureApplies(s, 'highlights', business.userId) ? await this.featuredJobs(businessId, business.userId) : [];
    const items = featureApplies(s, 'banners', business.userId) ? await this.banners.forBusiness(businessId) : [];
    // En modo gratis no hay precios, y solo se enseña a quien ya tiene algo publicado.
    const jobPrices = pricesApply(s, 'highlights', business.userId) ? s.highlightPrices : null;
    const bannerPrices = pricesApply(s, 'banners', business.userId) ? s.bannerPrices : null;
    const highlights = jobPrices || jobs.length ? { prices: jobPrices, jobs } : null;
    const banners = bannerPrices || items.length ? { prices: bannerPrices, items } : null;
    if (!highlights && !banners) return { enabled: false as const };

    return {
      enabled: true as const,
      highlights,
      banners,
      contactEmail: s.company.email || null,
    };
  }

  private async featuredJobs(businessId: string, ownerId: string) {
    const active = await this.active('job', ownerId);
    const jobs = await this.prisma.job.findMany({ where: { businessId, id: { in: [...active.keys()] } }, select: { id: true, title: true } });
    return this.mark(jobs, active);
  }

  /** Vigentes y programados, también con la función apagada: la administración los prepara antes de encenderla. */
  listForAdmin(filter: { listingId?: string; jobId?: string } = {}) {
    return this.prisma.highlight.findMany({
      where: {
        endsAt: { gt: new Date() },
        // Lo vendido, cerrado o borrado ya no sale en ningún listado.
        OR: [{ listing: { status: 'ACTIVE', deletedAt: null } }, { job: { status: 'ACTIVE' } }],
        ...filter,
      },
      orderBy: { endsAt: 'asc' },
      include: {
        listing: { select: { id: true, title: true } },
        job: { select: { id: true, title: true } },
      },
    });
  }

  async create(dto: CreateHighlightDto, adminId: string, lang = 'pt') {
    if (!dto.listingId === !dto.jobId) throw new BadRequestException(highlightErrors.oneTarget(lang));
    const now = new Date();
    const target = dto.listingId ? await this.listingTarget(dto.listingId, now) : await this.jobTarget(dto.jobId!, now);
    if (!target) throw new NotFoundException(highlightErrors.notActive(lang));

    const where = dto.listingId ? { listingId: dto.listingId } : { jobId: dto.jobId };
    const last = await this.prisma.highlight.findFirst({ where: { ...where, endsAt: { gt: now } }, orderBy: { endsAt: 'desc' } });
    const startsAt = last?.endsAt ?? now;
    const endsAt = new Date(startsAt.getTime() + dto.days * DAY_MS);

    const [highlight] = await this.prisma.$transaction([
      this.prisma.highlight.create({ data: { ...where, startsAt, endsAt, createdBy: adminId } }),
      // Un anuncio destacado no puede caducar antes de que acabe lo que se dio.
      ...(dto.listingId
        ? [this.prisma.listing.updateMany({ where: { id: dto.listingId, expiresAt: { lt: endsAt } }, data: { expiresAt: endsAt, expiryNoticeAt: null } })]
        : []),
      this.prisma.activityLog.create({
        data: {
          userId: adminId,
          action: 'HIGHLIGHT_CREATED',
          entityType: dto.listingId ? 'Listing' : 'Job',
          entityId: dto.listingId ?? dto.jobId,
          metadata: { days: dto.days, until: endsAt.toISOString() },
        },
      }),
    ]);

    if (target.owner && featureApplies(await this.monetization.getSettings(), 'highlights', target.owner.id)) {
      await this.notifications.create({
        userId: target.owner.id,
        ...highlightNotice(dto.listingId ? 'listing' : 'job', target.title, endsAt, target.timezone ?? DEFAULT_TIMEZONE, target.owner.language),
        ...(dto.listingId
          ? { type: 'LISTING_UPDATE', data: { listingId: dto.listingId } }
          : { type: 'SYSTEM_ANNOUNCEMENT', data: { highlightedJobId: dto.jobId } }),
      } as any);
    }
    return highlight;
  }

  async remove(id: string, adminId: string) {
    const highlight = await this.prisma.highlight.findUnique({ where: { id } });
    if (!highlight) throw new NotFoundException('Destacado no encontrado');
    await this.prisma.$transaction([
      this.prisma.highlight.delete({ where: { id } }),
      this.prisma.activityLog.create({
        data: {
          userId: adminId,
          action: 'HIGHLIGHT_REMOVED',
          entityType: highlight.listingId ? 'Listing' : 'Job',
          entityId: highlight.listingId ?? highlight.jobId,
          metadata: { until: highlight.endsAt.toISOString() },
        },
      }),
    ]);
    return { id };
  }

  private async listingTarget(id: string, now: Date) {
    const l = await this.prisma.listing.findFirst({
      where: { id, status: 'ACTIVE', deletedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      select: { title: true, user: { select: { id: true, language: true } }, cityRef: { select: { timezone: true } } },
    });
    return l && { title: l.title, owner: l.user, timezone: l.cityRef?.timezone };
  }

  private async jobTarget(id: string, now: Date) {
    const j = await this.prisma.job.findFirst({
      where: { id, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      select: {
        title: true,
        user: { select: { id: true, language: true } },
        homeCity: { select: { timezone: true } },
        business: { select: { user: { select: { id: true, language: true } }, cityRef: { select: { timezone: true } } } },
      },
    });
    return j && { title: j.title, owner: j.business?.user ?? j.user, timezone: j.business?.cityRef?.timezone ?? j.homeCity?.timezone };
  }
}
