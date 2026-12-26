import { businessTextSearch, textSearch, titleSearch, wordsStartWith } from '../../common/utils/text-search';
import { openStatus } from '../../common/utils/opening-hours';
import { withCity } from '../businesses/businesses.service';
import { withDescendants } from '../../common/utils/category-tree';
import { notExpired } from '../../common/utils/not-expired';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CitiesService } from '../cities/cities.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { GlobalSearchDto, SearchEntity } from './dto';
import { DEFAULT_PAGE, DEFAULT_LIMIT } from '../../common/constants';
import { pinnedPage } from '../../common/utils/pinned-page';
import { HighlightsService } from '../monetization/highlights.service';
import { localizeCategory, localizeCategoryName, SupportedLanguage } from '../../common/utils/language';

/** Cuántos de cada tipo salen al buscar en todo; el resto se ve en su pestaña. */
const ALL_LIMIT = 10;

@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cities: CitiesService,
    private readonly highlights: HighlightsService,
  ) {}

  async globalSearch(dto: GlobalSearchDto, userId?: string, language: SupportedLanguage = 'pt', viewerId?: string) {
    const { q, entity = SearchEntity.ALL, city, categoryId, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = dto;
    const skip = (page - 1) * limit;

    const results: any = {};
    const isAll = entity === SearchEntity.ALL;
    // En «todo» se enseña el principio de cada tipo; en una pestaña, su página.
    const paging = isAll ? { skip: 0, take: Math.min(limit, ALL_LIMIT) } : { skip, take: limit };

    if (!q && !city && !categoryId) {
      return { results: {}, total: 0 };
    }

    // Ciudad activa (cabecera X-City); sin cabecera no se filtra
    const cityId = await this.cities.cityFilterId();

    if (q && !categoryId && [SearchEntity.ALL, SearchEntity.PRODUCTS, SearchEntity.GOODS].includes(entity)) {
      const where: Prisma.ProductWhereInput = {
        ...this.onSale(cityId),
        id: await textSearch(this.prisma, 'products', q),
      };
      if (city) where.business = { ...(where.business as Prisma.BusinessWhereInput), city: { contains: city, mode: 'insensitive' } };
      const [products, productsCount] = await Promise.all([
        this.prisma.product.findMany({
          where,
          ...paging,
          orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }, { id: 'asc' }],
          include: { business: { select: { id: true, name: true, slug: true, logo: true, acceptsOrders: true } } },
        }),
        this.prisma.product.count({ where }),
      ]);
      results.products = { data: products, total: productsCount };
    }

    if ([SearchEntity.ALL, SearchEntity.LISTINGS, SearchEntity.GOODS, SearchEntity.SERVICES].includes(entity)) {
      const where: any = { status: 'ACTIVE', deletedAt: null, AND: [notExpired()] };
      if (cityId) where.cityId = cityId;
      if (entity === SearchEntity.GOODS) where.type = { not: 'SERVICE' };
      if (entity === SearchEntity.SERVICES) where.type = 'SERVICE';
      if (q) {
        // También por el nombre de la categoría: «veículos» trae los anuncios de Vehículos.
        const [ids, inCategory] = await Promise.all([
          textSearch(this.prisma, 'listings', q),
          this.categoriesNamed(q),
        ]);
        where.AND.push({ OR: [{ id: ids }, { categoryId: { in: inCategory } }] });
      }
      if (city) where.city = q ? { contains: city, mode: 'insensitive' as const } : city;
      if (categoryId) {
        const all = await this.prisma.category.findMany({ select: { id: true, parentId: true } });
        where.categoryId = { in: withDescendants(all, categoryId) };
      }

      const featured = await this.highlights.active('listing', viewerId);
      const [listings, listingsCount] = await Promise.all([
        pinnedPage({
          pinnedIds: [...featured.keys()],
          where,
          ...paging,
          count: (w) => this.prisma.listing.count({ where: w }),
          find: (w, s, n) =>
            this.prisma.listing.findMany({
              where: w,
              skip: s,
              take: n,
              orderBy: { createdAt: 'desc' },
              include: {
                user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                category: { select: { id: true, nameEs: true, namePt: true } },
                images: { take: 1 },
              },
            }),
        }),
        this.prisma.listing.count({ where }),
      ]);
      results.listings = {
        data: this.highlights.mark(listings, featured).map((listing) => ({
          ...listing,
          category: localizeCategory(listing.category, language),
        })),
        total: listingsCount,
      };
    }

    if (entity === SearchEntity.ALL || entity === SearchEntity.BUSINESSES) {
      const where: any = { deletedAt: null, status: { notIn: ['SUSPENDED', 'REJECTED'] } };
      if (cityId) where.cityId = cityId;
      if (q) where.id = await businessTextSearch(this.prisma, q);
      if (city) where.city = { contains: city, mode: 'insensitive' as const };

      const [businesses, businessesCount] = await Promise.all([
        this.prisma.business.findMany({
          where,
          include: {
            ...withCity,
            images: { take: 1 },
            _count: { select: { reviews: true, followers: true } },
          },
          orderBy: [{ averageRating: 'desc' }],
          ...paging,
        }),
        this.prisma.business.count({ where }),
      ]);
      results.businesses = { data: businesses.map((b) => ({ ...b, openStatus: openStatus(b.openingHours, b.cityRef?.timezone) })), total: businessesCount };
    }

    if (entity === SearchEntity.ALL || entity === SearchEntity.EVENTS) {
      const where: any = {
        status: 'PUBLISHED',
        startDate: { gte: new Date() },
      };
      if (cityId) where.cityId = cityId;
      if (q) where.id = await textSearch(this.prisma, 'events', q);
      if (city) where.location = { contains: city, mode: 'insensitive' as const };

      const [events, eventsCount] = await Promise.all([
        this.prisma.event.findMany({
          where,
          include: {
            business: { select: { id: true, name: true, logo: true } },
            _count: { select: { rsvps: true } },
          },
          orderBy: { startDate: 'asc' },
          ...paging,
        }),
        this.prisma.event.count({ where }),
      ]);
      results.events = { data: events, total: eventsCount };
    }

    if (entity === SearchEntity.ALL || entity === SearchEntity.JOBS) {
      const where: any = {
        status: 'ACTIVE',
        AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] }],
      };
      if (cityId) where.AND.push({ OR: [{ business: { cityId } }, { cityId }] });
      if (q) where.id = await textSearch(this.prisma, 'jobs', q);
      if (city) where.location = { contains: city, mode: 'insensitive' as const };

      const [jobs, jobsCount] = await Promise.all([
        this.prisma.job.findMany({
          where,
          include: {
            business: { select: { id: true, name: true, logo: true } },
            user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
          ...paging,
        }),
        this.prisma.job.count({ where }),
      ]);
      results.jobs = { data: jobs, total: jobsCount };
    }

    // Save search history
    if (q && userId) {
      await this.prisma.searchHistory.create({
        data: {
          userId,
          query: q,
          filters: { entity, city, categoryId } as any,
          resultsCount: Object.values(results).reduce(
            (sum: number, r: any) => sum + (r?.total || 0),
            0,
          ) as number,
          latitude: dto.latitude,
          longitude: dto.longitude,
        },
      }).catch(() => {});
    }

    const total: number = Object.values(results).reduce((sum: number, r: any) => sum + (r?.total || 0), 0) as number;

    // Tendencias: solo lo que da resultados, y sin contar otra vez al cambiar de pestaña
    if (q && isAll && page === 1 && total > 0) {
      await this.redis.zincrby('search:trending', 1, q.toLowerCase()).catch(() => {});
    }

    return { results, total };
  }

  /** Productos que se pueden comprar ahora: a la venta y en un negocio con catálogo visible. */
  private onSale(cityId?: string): Prisma.ProductWhereInput {
    return {
      deletedAt: null,
      isActive: true,
      business: {
        deletedAt: null,
        acceptsOrders: true,
        status: 'VERIFIED',
        OR: [{ cityId: null }, { cityRef: { hasMarketplace: true } }],
        ...(cityId ? { cityId } : {}),
      },
    };
  }

  /** Categorías cuyo nombre coincide con lo buscado, con sus subcategorías. */
  private async categoriesNamed(q: string): Promise<string[]> {
    if (q.trim().length < 3) return [];
    const all = await this.prisma.category.findMany({
      where: { isActive: true, isVisible: true },
      select: { id: true, parentId: true, nameEs: true, namePt: true },
    });
    const named = all.filter((c) => [c.nameEs, c.namePt].some((n) => wordsStartWith(n ?? '', q)));
    return [...new Set(named.flatMap((c) => withDescendants(all, c.id)))];
  }

  async getSuggestions(q: string, userId?: string, language: SupportedLanguage = 'pt') {
    if (!q || q.length < 2) {
      return [];
    }

    const searchCondition = { contains: q, mode: 'insensitive' as const };
    const cityId = await this.cities.cityFilterId();
    const inCity = cityId ? { cityId } : {};
    const visibleListing = { status: 'ACTIVE' as const, deletedAt: null, ...inCity, ...notExpired() };

    const [products, listings, businesses, categories, used, history] = await Promise.all([
      this.prisma.product.findMany({
        where: { ...this.onSale(cityId), id: await titleSearch(this.prisma, 'products', q) },
        select: { name: true },
        take: 4,
        distinct: ['name'],
      }),
      this.prisma.listing.findMany({
        where: { ...visibleListing, id: await titleSearch(this.prisma, 'listings', q) },
        select: { title: true },
        take: 4,
        distinct: ['title'],
      }),
      this.prisma.business.findMany({
        where: { status: 'VERIFIED', deletedAt: null, ...inCity, id: await titleSearch(this.prisma, 'businesses', q) },
        select: { name: true },
        take: 3,
        distinct: ['name'],
      }),
      this.prisma.category.findMany({
        where: { isActive: true, isVisible: true },
        select: { id: true, parentId: true, nameEs: true, namePt: true },
      }),
      this.prisma.listing.groupBy({ by: ['categoryId'], where: visibleListing }),
      userId
        ? this.prisma.searchHistory.findMany({
            where: { userId, query: searchCondition },
            select: { query: true },
            take: 3,
            orderBy: { createdAt: 'desc' },
            distinct: ['query'] as any,
          })
        : Promise.resolve([] as { query: string }[]),
    ]);

    const suggestions = new Set<string>();
    history.forEach((h: any) => suggestions.add(h.query));
    products.forEach((p) => suggestions.add(p.name));
    listings.forEach((l) => suggestions.add(l.title));
    businesses.forEach((b) => suggestions.add(b.name));
    // Una categoría vacía llevaría a «sin resultados»: no se sugiere.
    const withListings = new Set(used.map((u) => u.categoryId));
    categories
      .filter((c) => wordsStartWith(localizeCategoryName(c, language) ?? '', q))
      .filter((c) => withDescendants(categories, c.id).some((id) => withListings.has(id)))
      .slice(0, 3)
      .forEach((c) => suggestions.add(localizeCategoryName(c, language)!));

    return Array.from(suggestions).slice(0, 10);
  }

  async getTrending(limit = 10) {
    // Try from Redis
    const cached = await this.redis
      .zrevrange('search:trending', 0, limit - 1)
      .catch(() => null);
    if (cached && cached.length > 0) {
      return cached;
    }

    // Fallback: most searched from DB
    const trending = await this.prisma.searchHistory.groupBy({
      by: ['query'],
      _count: { query: true },
      orderBy: { _count: { query: 'desc' } },
      take: limit,
    });

    return trending.map((t) => t.query);
  }

  async getRecentSearches(userId: string, limit = 10) {
    const searches = await this.prisma.searchHistory.findMany({
      where: { userId },
      select: { id: true, query: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
      distinct: ['query'],
    });
    return searches;
  }

  async clearSearchHistory(userId: string) {
    await this.prisma.searchHistory.deleteMany({ where: { userId } });
    return { message: 'Historial eliminado' };
  }
}
