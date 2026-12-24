import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { addDaysToKey, DEFAULT_TIMEZONE, startOfZonedDay } from '../../common/utils/timezone';
import { CitiesService } from '../cities/cities.service';
import { SaveBannerDto } from './dto';
import { BannerPlacement, featureApplies } from './monetization.config';
import { MonetizationService } from './monetization.service';
import { bannerErrors } from './plan-texts';

/** La misma persona no cuenta dos veces dentro de este plazo: ni al recargar ni a propósito. */
const REPEAT_SECONDS = 60;

/** Publicidad de comercios en espacios fijos de la app y la web. La gestiona la administración. */
@Injectable()
export class BannersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cities: CitiesService,
    private readonly monetization: MonetizationService,
  ) {}

  /** Uno de los banners vigentes, al azar: así los que comparten espacio se reparten las visitas. */
  async pick(placement: BannerPlacement, viewerId?: string | null, now = new Date()) {
    if (!featureApplies(await this.monetization.getSettings(), 'banners', viewerId)) return null;
    const cityId = await this.cities.cityFilterId();
    const banners = await this.prisma.banner.findMany({
      where: {
        placement,
        review: 'APPROVED',
        isActive: true,
        startDate: { lte: now },
        endDate: { gt: now },
        AND: [
          { OR: [{ businessId: null }, { business: { deletedAt: null, status: { notIn: ['SUSPENDED', 'REJECTED'] } } }] },
          ...(cityId ? [{ OR: [{ targetCities: { isEmpty: true } }, { targetCities: { has: cityId } }] }] : []),
        ],
      },
      select: { id: true, title: true, image: true, link: true, businessId: true },
    });
    return banners[Math.floor(Math.random() * banners.length)] ?? null;
  }

  /** Suma una vista o un toque. Un banner que ya no existe se ignora: puede seguir en una pantalla abierta. */
  async track(id: string, kind: 'view' | 'click', who: string) {
    const isNew = await this.redis.getClient().set(`banner:${kind}:${id}:${who}`, '1', 'EX', REPEAT_SECONDS, 'NX');
    if (!isNew) return;
    await this.prisma.banner.updateMany({
      where: { id, isActive: true, endDate: { gt: new Date() } },
      data: kind === 'view' ? { impressions: { increment: 1 } } : { clicks: { increment: 1 } },
    });
  }

  forBusiness(businessId: string) {
    return this.prisma.banner.findMany({
      where: { businessId },
      orderBy: { startDate: 'desc' },
      take: 50,
      select: { id: true, title: true, image: true, placement: true, startDate: true, endDate: true, isActive: true, impressions: true, clicks: true, review: true, rejectReason: true, weeks: true },
    });
  }

  listForAdmin() {
    return this.prisma.banner.findMany({
      orderBy: { endDate: 'desc' },
      take: 200,
      include: { business: { select: { id: true, name: true } } },
    });
  }

  async create(dto: SaveBannerDto, lang = 'pt') {
    return this.prisma.banner.create({ data: await this.data(dto, lang) });
  }

  async update(id: string, dto: SaveBannerDto, lang = 'pt') {
    await this.find(id);
    return this.prisma.banner.update({ where: { id }, data: await this.data(dto, lang) });
  }

  async remove(id: string) {
    await this.find(id);
    await this.prisma.banner.delete({ where: { id } });
    return { id };
  }

  private async find(id: string) {
    const banner = await this.prisma.banner.findUnique({ where: { id } });
    if (!banner) throw new NotFoundException('Banner no encontrado');
    return banner;
  }

  private async data(dto: SaveBannerDto, lang: string) {
    if (dto.lastDay < dto.firstDay) throw new BadRequestException(bannerErrors.badDates(lang));
    if (dto.businessId && !(await this.prisma.business.findFirst({ where: { id: dto.businessId, deletedAt: null }, select: { id: true } }))) {
      throw new NotFoundException('Negocio no encontrado');
    }
    const city = dto.cityId ? await this.prisma.city.findUnique({ where: { id: dto.cityId }, select: { id: true, timezone: true } }) : null;
    if (dto.cityId && !city) throw new NotFoundException('Ciudad no encontrada');
    const tz = city?.timezone ?? DEFAULT_TIMEZONE;
    return {
      title: dto.title,
      image: dto.image,
      link: dto.link || null,
      businessId: dto.businessId || null,
      placement: dto.placement,
      targetCities: city ? [city.id] : [],
      startDate: startOfZonedDay(dto.firstDay, tz),
      // Un segundo antes del día siguiente: así la fecha que se muestra es el último día.
      endDate: new Date(startOfZonedDay(addDaysToKey(dto.lastDay, 1), tz).getTime() - 1000),
      isActive: dto.isActive,
    };
  }
}
