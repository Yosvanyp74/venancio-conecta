import { businessTextSearch, foldText, textSearch } from '../../common/utils/text-search';
import { withDescendants } from '../../common/utils/category-tree';
import { notExpired } from '../../common/utils/not-expired';
import { Injectable } from '@nestjs/common';
import { CitiesService } from '../cities/cities.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { GlobalSearchDto, SearchEntity } from './dto';
import { DEFAULT_PAGE, DEFAULT_LIMIT } from '../../common/constants';
import { pinnedPage } from '../../common/utils/pinned-page';
import { HighlightsService } from '../monetization/highlights.service';
import { localizeCategory, localizeCategoryName, SupportedLanguage } from '../../common/utils/language';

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

    if (!q && !city && !categoryId) {
      return { results: {}, total: 0 };
    }

    // Ciudad activa (cabecera X-City); sin cabecera no se filtra
    const cityId = await this.cities.cityFilterId();

    if (entity === SearchEntity.ALL || entity === SearchEntity.LISTINGS) {
      const where: any = { status: 'ACTIVE', deletedAt: null, AND: [notExpired()] };
      if (cityId) where.cityId = cityId;
      if (q) where.id = await textSearch(this.prisma, 'listings', q);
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
          skip: entity === SearchEntity.LISTINGS ? skip : 0,
          take: entity === SearchEntity.LISTINGS ? limit : 5,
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
            images: { take: 1 },
            _count: { select: { reviews: true, followers: true } },
          },
          orderBy: [{ averageRating: 'desc' }],
          skip: entity === SearchEntity.BUSINESSES ? skip : 0,
          take: entity === SearchEntity.BUSINESSES ? limit : 5,
        }),
        this.prisma.business.count({ where }),
      ]);
      results.businesses = { data: businesses, total: businessesCount };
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
          skip: entity === SearchEntity.EVENTS ? skip : 0,
          take: entity === SearchEntity.EVENTS ? limit : 5,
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
          skip: entity === SearchEntity.JOBS ? skip : 0,
          take: entity === SearchEntity.JOBS ? limit : 5,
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

    // Cache trending increment
    if (q) {
      await this.redis.zincrby('search:trending', 1, q.toLowerCase()).catch(() => {});
    }

    return {
      results,
      total: Object.values(results).reduce(
        (sum: number, r: any) => sum + (r?.total || 0),
        0,
      ),
    };
  }

  async getSuggestions(q: string, userId?: string, language: SupportedLanguage = 'pt') {
    if (!q || q.length < 2) {
      return [];
    }

    const searchCondition = { contains: q, mode: 'insensitive' as const };

    const [listings, businesses, categories, history] = await Promise.all([
      this.prisma.listing.findMany({
        where: { status: 'ACTIVE' as any, deletedAt: null, id: await textSearch(this.prisma, 'listings', q), ...notExpired() },
        select: { title: true },
        take: 3,
        distinct: ['title'],
      }),
      this.prisma.business.findMany({
        where: { status: 'VERIFIED' as any, id: await businessTextSearch(this.prisma, q) },
        select: { name: true },
        take: 3,
        distinct: ['name'],
      }),
      this.prisma.category.findMany({ select: { nameEs: true, namePt: true } }),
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
    listings.forEach((l) => suggestions.add(l.title));
    businesses.forEach((b) => suggestions.add(b.name));
    const wanted = foldText(q.trim());
    const matching = categories.filter((c) => [c.nameEs, c.namePt].some((n) => foldText(n ?? '').includes(wanted)));
    matching.slice(0, 3).forEach((c) => {
      const localized = localizeCategoryName(c, language);
      if (localized) suggestions.add(localized);
    });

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
