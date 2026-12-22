import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { CitiesService } from '../cities/cities.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { SettingsService } from '../settings/settings.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { thumbnailPathOf } from '../uploads/image-optimizer';
import { withDescendants } from '../../common/utils/category-tree';
import { CreateListingDto, UpdateListingDto } from './dto';
import { localizeCategory, SupportedLanguage } from '../../common/utils/language';

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly settings: SettingsService,
    private readonly cities: CitiesService,
  ) {}

  async create(userId: string, dto: CreateListingDto) {
    const { imageUrls, ...listingData } = dto;

    const platform = await this.settings.getPlatformSettings();
    if (imageUrls && imageUrls.length > platform.maxImagesPerListing) {
      throw new BadRequestException(
        `Máximo ${platform.maxImagesPerListing} imágenes por publicación`,
      );
    }

    const listing = await this.prisma.listing.create({
      data: {
        ...listingData,
        status: platform.autoApproveListings ? 'ACTIVE' : 'PENDING_APPROVAL',
        price: listingData.price ?? 0,
        userId,
        cityId: await this.cities.cityIdForCreate(),
      } as any,
      include: {
        category: { select: { id: true, nameEs: true, namePt: true, slug: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
        images: true,
      },
    });

    if (imageUrls && imageUrls.length > 0) {
      await this.prisma.listingImage.createMany({
        data: imageUrls.map((url, index) => ({
          listingId: listing.id,
          url,
          thumbnail: thumbnailPathOf(url),
          order: index,
        })),
      });

      const updatedImages = await this.prisma.listingImage.findMany({
        where: { listingId: listing.id },
        orderBy: { order: 'asc' },
      });
      listing.images = updatedImages;
    }

    return {
      ...listing,
      category: localizeCategory(listing.category, 'pt'),
    };
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters?: {
      query?: string;
      categoryId?: string;
      minPrice?: number;
      maxPrice?: number;
      type?: string;
      city?: string;
      condition?: string;
      sort?: string;
      userId?: string;
      businessId?: string;
      status?: string;
    },
    language: SupportedLanguage = 'pt',
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = { deletedAt: null };
    const cityId = await this.cities.cityFilterId();
    if (cityId) where.cityId = cityId;

    if (filters?.query) {
      where.OR = [
        { title: { contains: filters.query, mode: 'insensitive' } },
        { description: { contains: filters.query, mode: 'insensitive' } },
      ];
    }
    if (filters?.categoryId) {
      // Una categoría principal incluye también lo publicado en sus subcategorías.
      const ids = withDescendants(
        await this.prisma.category.findMany({ select: { id: true, parentId: true } }),
        filters.categoryId,
      );
      where.categoryId = { in: ids };
    }
    if (filters?.type) where.type = filters.type;
    if (filters?.city) where.city = { contains: filters.city, mode: 'insensitive' };
    if (filters?.condition) where.condition = filters.condition;
    if (filters?.userId) where.userId = filters.userId;
    if (filters?.businessId) where.businessId = filters.businessId;
    if (filters?.status) where.status = filters.status;
    else where.status = 'ACTIVE';

    if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
      where.price = {};
      if (filters.minPrice !== undefined) where.price.gte = filters.minPrice;
      if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice;
    }

    let orderBy: any = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
    switch (filters?.sort) {
      case 'oldest': orderBy = { createdAt: 'asc' }; break;
      case 'price_asc': orderBy = { price: 'asc' }; break;
      case 'price_desc': orderBy = { price: 'desc' }; break;
      case 'popular': orderBy = { views: 'desc' }; break;
    }

    const [listings, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          images: { take: 1, orderBy: { order: 'asc' } },
          category: { select: { id: true, nameEs: true, namePt: true } },
          user: { select: { id: true, firstName: true, lastName: true } },
          business: { select: { id: true, name: true, slug: true } },
          _count: { select: { favorites: true } },
        },
      }),
      this.prisma.listing.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: listings.map((listing) => ({
        ...listing,
        category: localizeCategory(listing.category, language),
      })),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  /** Publicaciones del propio usuario, también las pendientes, vendidas o inactivas. */
  async getMine(
    userId: string,
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    language: SupportedLanguage = 'pt',
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const where = { userId, deletedAt: null };
    const [listings, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        skip: (page - 1) * take,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          images: { take: 1, orderBy: { order: 'asc' } },
          category: { select: { id: true, nameEs: true, namePt: true } },
        },
      }),
      this.prisma.listing.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: listings.map((listing) => ({
        ...listing,
        category: localizeCategory(listing.category, language),
      })),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findById(id: string, language: SupportedLanguage = 'pt') {
    const listing = await this.prisma.listing.findUnique({
      where: { id, deletedAt: null },
      include: {
        category: { select: { id: true, nameEs: true, namePt: true, slug: true } },
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        business: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { order: 'asc' } },
        _count: { select: { favorites: true } },
      },
    });

    if (!listing) throw new NotFoundException('Publicación no encontrada');

    await this.prisma.listing.update({ where: { id }, data: { views: { increment: 1 } } });

    return {
      ...listing,
      category: localizeCategory(listing.category, language),
    };
  }

  async update(id: string, userId: string, userRole: string, dto: UpdateListingDto) {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    if (listing.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para editar esta publicación');
    }
    // Una publicación pendiente o rechazada solo la reactiva la moderación.
    if (
      dto.status === 'ACTIVE' &&
      ['PENDING_APPROVAL', 'REJECTED'].includes(listing.status) &&
      userRole !== 'ADMIN'
    ) {
      throw new ForbiddenException('La publicación todavía no fue aprobada');
    }

    const updated = await this.prisma.listing.update({
      where: { id },
      data: dto as any,
      include: {
        category: { select: { id: true, nameEs: true, namePt: true } },
        images: true,
      },
    });

    return {
      ...updated,
      category: localizeCategory(updated.category, 'pt'),
    };
  }

  async remove(id: string, userId: string, userRole: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    if (listing.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para eliminar esta publicación');
    }

    await this.prisma.listing.update({ where: { id }, data: { deletedAt: new Date() } });
    return { message: 'Publicación eliminada correctamente' };
  }

  async favorite(listingId: string, userId: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');

    if (listing.userId === userId) {
      throw new BadRequestException('No puedes guardar en favoritos tu propia publicación');
    }

    const existing = await this.prisma.favoriteListing.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });
    if (existing) throw new ConflictException('Ya tienes esta publicación en favoritos');

    await this.prisma.$transaction([
      this.prisma.favoriteListing.create({ data: { userId, listingId } }),
      this.prisma.listing.update({ where: { id: listingId }, data: { favoritesCount: { increment: 1 } } }),
    ]);

    return { message: 'Publicación agregada a favoritos' };
  }

  async unfavorite(listingId: string, userId: string) {
    const existing = await this.prisma.favoriteListing.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });
    if (!existing) throw new NotFoundException('No tienes esta publicación en favoritos');

    await this.prisma.$transaction([
      this.prisma.favoriteListing.delete({ where: { userId_listingId: { userId, listingId } } }),
      this.prisma.listing.update({ where: { id: listingId }, data: { favoritesCount: { decrement: 1 } } }),
    ]);

    return { message: 'Publicación eliminada de favoritos' };
  }

  async getMyFavoriteIds(userId: string): Promise<string[]> {
    const favorites = await this.prisma.favoriteListing.findMany({
      where: { userId, listing: { deletedAt: null } },
      select: { listingId: true },
    });
    return favorites.map((f) => f.listingId);
  }

  async getMyFavorites(
    userId: string,
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    language: SupportedLanguage = 'pt',
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const [favorites, total] = await Promise.all([
      this.prisma.favoriteListing.findMany({
        where: { userId, listing: { deletedAt: null } },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          listing: {
            include: {
              images: { take: 1, orderBy: { order: 'asc' } },
              category: { select: { id: true, nameEs: true, namePt: true } },
            },
          },
        },
      }),
      this.prisma.favoriteListing.count({ where: { userId, listing: { deletedAt: null } } }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: favorites.map((f) => ({
        ...f.listing,
        category: localizeCategory(f.listing.category, language),
      })),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async boost(id: string, userId: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    if (listing.userId !== userId) {
      throw new ForbiddenException('No tienes permisos para promover esta publicación');
    }

    const boostedUntil = new Date();
    boostedUntil.setDate(boostedUntil.getDate() + 7);

    return this.prisma.listing.update({
      where: { id },
      data: { isBoosted: true, boostedUntil },
      select: { id: true, title: true, isBoosted: true, boostedUntil: true },
    });
  }
}
