import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { City } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { getRequestCitySlug } from '../../common/city/city-context';
import { CreateCityDto, UpdateCityDto } from './dto';

const CACHE_TTL_MS = 60_000;

@Injectable()
export class CitiesService {
  // Caché en memoria slug → ciudad: la tabla es pequeña y casi nunca cambia.
  private cache = new Map<string, { city: City | null; expires: number }>();
  private defaultCache: { city: City | null; expires: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  private invalidate() {
    this.cache.clear();
    this.defaultCache = null;
  }

  async findBySlugCached(slug: string): Promise<City | null> {
    const hit = this.cache.get(slug);
    if (hit && hit.expires > Date.now()) return hit.city;
    const city = await this.prisma.city.findUnique({ where: { slug } });
    this.cache.set(slug, { city, expires: Date.now() + CACHE_TTL_MS });
    return city;
  }

  async getDefaultCity(): Promise<City | null> {
    if (this.defaultCache && this.defaultCache.expires > Date.now()) return this.defaultCache.city;
    const city =
      (await this.prisma.city.findFirst({ where: { isDefault: true, isActive: true } })) ??
      (await this.prisma.city.findFirst({ where: { isActive: true }, orderBy: { createdAt: 'asc' } }));
    this.defaultCache = { city, expires: Date.now() + CACHE_TTL_MS };
    return city;
  }

  /** Ciudad pedida en la cabecera X-City (o null si no llegó o no existe). Para filtrar listados. */
  async currentCity(): Promise<City | null> {
    const slug = getRequestCitySlug();
    if (!slug) return null;
    const city = await this.findBySlugCached(slug);
    return city?.isActive ? city : null;
  }

  async currentCityId(): Promise<string | undefined> {
    return (await this.currentCity())?.id;
  }

  /**
   * Filtro para listados públicos: si llega X-City con un slug desconocido devolvemos un id
   * imposible para no mezclar ciudades; sin cabecera no se filtra.
   */
  async cityFilterId(): Promise<string | undefined> {
    const slug = getRequestCitySlug();
    if (!slug) return undefined;
    const city = await this.findBySlugCached(slug);
    return city?.isActive ? city.id : '__unknown_city__';
  }

  /** Ciudad para asignar a algo que se crea: la de la cabecera o, si no, la por defecto. */
  async cityIdForCreate(): Promise<string | undefined> {
    return (await this.currentCityId()) ?? (await this.getDefaultCity())?.id;
  }

  /** Un barrio que no es de la ciudad dejaría el anuncio fuera del filtro. */
  async assertNeighborhood(cityId: string | null | undefined, name?: string | null) {
    if (!name) return;
    const city = cityId ? await this.prisma.city.findUnique({ where: { id: cityId }, select: { neighborhoods: true } }) : null;
    if (!city?.neighborhoods.includes(name)) throw new BadRequestException('Ese barrio no es de esta ciudad');
  }

  findPublic() {
    return this.prisma.city.findMany({
      where: { isActive: true },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });
  }

  findAllAdmin() {
    return this.prisma.city.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
      include: { _count: { select: { businesses: true, listings: { where: { deletedAt: null } }, events: true, users: true } } },
    });
  }

  async findBySlug(slug: string) {
    const city = await this.prisma.city.findUnique({ where: { slug } });
    if (!city || !city.isActive) throw new NotFoundException('Ciudad no encontrada');
    return city;
  }

  async create(dto: CreateCityDto) {
    const exists = await this.prisma.city.findUnique({ where: { slug: dto.slug } });
    if (exists) throw new ConflictException(`Ya existe una ciudad con el slug "${dto.slug}"`);
    const city = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.city.updateMany({ data: { isDefault: false } });
      return tx.city.create({ data: dto });
    });
    this.invalidate();
    return city;
  }

  async update(id: string, dto: UpdateCityDto) {
    const current = await this.prisma.city.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Ciudad no encontrada');
    if (dto.slug && dto.slug !== current.slug) {
      const exists = await this.prisma.city.findUnique({ where: { slug: dto.slug } });
      if (exists) throw new ConflictException(`Ya existe una ciudad con el slug "${dto.slug}"`);
    }
    const city = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.city.updateMany({ where: { id: { not: id } }, data: { isDefault: false } });
      return tx.city.update({ where: { id }, data: dto });
    });
    this.invalidate();
    return city;
  }
}
