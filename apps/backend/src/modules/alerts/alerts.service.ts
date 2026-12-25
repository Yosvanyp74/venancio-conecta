import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { localizeCategory, SupportedLanguage } from '../../common/utils/language';
import { CitiesService } from '../cities/cities.service';
import { NotificationsService } from '../notifications/notifications.service';
import { keywordMatches, significantWords } from './alert-match';
import { CreateAlertDto } from './dto';

const MAX_ALERTS = 10;

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cities: CitiesService,
    private readonly notifications: NotificationsService,
  ) {}

  async findMine(userId: string, language: SupportedLanguage) {
    const alerts = await this.prisma.savedAlert.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, nameEs: true, namePt: true } } },
    });
    return alerts.map((a) => ({ ...a, category: a.category && localizeCategory(a.category, language) }));
  }

  async create(userId: string, dto: CreateAlertDto) {
    const isJob = dto.kind === 'JOB';
    const keyword = dto.keyword?.trim() || null;
    if (keyword && significantWords(keyword).length === 0) {
      throw new BadRequestException('Escribe una palabra más concreta, por ejemplo «vendedor»');
    }
    const categoryId = isJob ? null : (dto.categoryId ?? null);
    if (!isJob && !keyword && !categoryId) {
      throw new BadRequestException('Escribe qué buscas o elige una categoría');
    }
    const data = {
      kind: dto.kind,
      keyword,
      categoryId,
      maxPrice: isJob ? null : (dto.maxPrice ?? null),
      dailyOnly: isJob && !!dto.dailyOnly,
      cityId: (await this.cities.cityIdForCreate()) ?? null,
    };

    const mine = await this.prisma.savedAlert.findMany({ where: { userId } });
    const same = mine.some(
      (a) =>
        a.kind === data.kind &&
        a.cityId === data.cityId &&
        a.categoryId === data.categoryId &&
        a.dailyOnly === data.dailyOnly &&
        (a.keyword ?? '').toLowerCase() === (keyword ?? '').toLowerCase() &&
        (a.maxPrice === null ? null : Number(a.maxPrice)) === data.maxPrice,
    );
    if (same) throw new ConflictException('Ya tienes esta alerta');
    if (mine.length >= MAX_ALERTS) {
      throw new BadRequestException(`Puedes tener ${MAX_ALERTS} alertas. Borra una para crear otra.`);
    }
    return this.prisma.savedAlert.create({ data: { ...data, userId } });
  }

  async remove(id: string, userId: string) {
    const { count } = await this.prisma.savedAlert.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Alerta no encontrada');
    return { message: 'Alerta eliminada' };
  }

  /** Avisa a quien esperaba un empleo así. Nunca lanza: la publicación ya está guardada. */
  notifyNewJob(jobId: string) {
    return this.safely('empleo', jobId, async () => {
      const job = await this.prisma.job.findUnique({
        where: { id: jobId },
        include: { business: { select: { userId: true, cityId: true } } },
      });
      if (!job || job.status !== 'ACTIVE') return;
      const text = `${job.title} ${job.description}`;
      await this.notifyMatches(
        'JOB',
        job.business?.cityId ?? job.cityId,
        job.business?.userId ?? job.userId,
        { title: job.title, data: { jobId } },
        (a) => (!a.dailyOnly || job.type === 'DAILY') && keywordMatches(a.keyword, text),
      );
    });
  }

  /** Avisa a quien esperaba un anuncio así. Se llama cuando queda visible (al publicar o al aprobarlo). */
  notifyNewListing(listingId: string) {
    return this.safely('anuncio', listingId, async () => {
      const listing = await this.prisma.listing.findUnique({
        where: { id: listingId },
        include: { category: { select: { parentId: true } } },
      });
      if (!listing || listing.status !== 'ACTIVE' || listing.deletedAt) return;
      const text = `${listing.title} ${listing.description}`;
      const categories = [listing.categoryId, listing.category.parentId];
      await this.notifyMatches(
        'LISTING',
        listing.cityId,
        listing.userId,
        { title: listing.title, data: { listingId } },
        (a) =>
          (!a.categoryId || categories.includes(a.categoryId)) &&
          (a.maxPrice === null || Number(listing.price) <= Number(a.maxPrice)) &&
          keywordMatches(a.keyword, text),
      );
    });
  }

  private async notifyMatches(
    kind: 'JOB' | 'LISTING',
    cityId: string | null,
    authorId: string | null,
    item: { title: string; data: Record<string, string> },
    matches: (alert: AlertFilter) => boolean,
  ) {
    const alerts = await this.prisma.savedAlert.findMany({
      where: {
        kind,
        ...(cityId ? { OR: [{ cityId }, { cityId: null }] } : {}),
        ...(authorId ? { userId: { not: authorId } } : {}),
        user: { status: 'ACTIVE', deletedAt: null },
      },
      include: { user: { select: { language: true } } },
    });
    // Una persona recibe un solo aviso aunque coincidan varias de sus alertas.
    const byUser = new Map(alerts.filter(matches).map((a) => [a.userId, a]));
    if (byUser.size === 0) return;
    // Un anuncio editado se aprueba otra vez: a quien ya se le avisó, no se le repite.
    const [[key, value]] = Object.entries(item.data);
    const told = await this.prisma.notification.findMany({
      where: { type: 'ALERT_MATCH', userId: { in: [...byUser.keys()] }, data: { path: [key], equals: value } },
      select: { userId: true },
    });
    for (const { userId } of told) byUser.delete(userId);
    for (const lang of ['es', 'pt'] as const) {
      const users = [...byUser.values()].filter((a) => (a.user.language === 'es') === (lang === 'es')).map((a) => a.userId);
      if (users.length === 0) continue;
      await this.notifications.createBulk(users, {
        type: 'ALERT_MATCH',
        title: TITLES[lang][kind],
        message: item.title,
        data: item.data,
      } as any);
    }
  }

  private async safely(what: string, id: string, run: () => Promise<void>) {
    try {
      await run();
    } catch (error) {
      this.logger.error(`No se pudieron enviar las alertas del ${what} ${id}`, error as Error);
    }
  }
}

type AlertFilter = { keyword: string | null; categoryId: string | null; maxPrice: unknown; dailyOnly: boolean };

const TITLES = {
  es: { JOB: 'Nuevo empleo que te puede interesar', LISTING: 'Nuevo anuncio que buscabas' },
  pt: { JOB: 'Nova vaga que pode te interessar', LISTING: 'Novo anúncio que você procurava' },
};
