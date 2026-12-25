import { isDeepStrictEqual } from 'util';
import { textSearch } from '../../common/utils/text-search';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CitiesService } from '../cities/cities.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { SettingsService } from '../settings/settings.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { thumbnailPathOf } from '../uploads/image-optimizer';
import { removeUnusedFiles } from '../uploads/unused-files';
import { withDescendants } from '../../common/utils/category-tree';
import { notExpired } from '../../common/utils/not-expired';
import { AlertsService } from '../alerts/alerts.service';
import { HighlightsService } from '../monetization/highlights.service';
import { pinnedPage } from '../../common/utils/pinned-page';
import { freshExpiry } from './listing-expiry';
import { HIDDEN_STATUSES } from './listing-review';
import { attributeFilters, cleanAttributes, fieldsByCategory, fieldsOf } from './listing-fields';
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
    private readonly alerts: AlertsService,
    private readonly highlights: HighlightsService,
  ) {}

  private categoryTree() {
    return this.prisma.category.findMany({ select: { id: true, slug: true, parentId: true } });
  }

  /** Datos propios de cada categoría, por id. */
  async fields() {
    return fieldsByCategory(await this.categoryTree());
  }

  private async fieldsFor(categoryId: string) {
    const all = await this.categoryTree();
    const category = all.find((c) => c.id === categoryId);
    if (!category) throw new BadRequestException('La categoría no existe');
    return fieldsOf(category, all);
  }

  async create(userId: string, dto: CreateListingDto) {
    const { imageUrls, ...listingData } = dto;

    const platform = await this.settings.getPlatformSettings();
    if (imageUrls && imageUrls.length > platform.maxImagesPerListing) {
      throw new BadRequestException(
        `Máximo ${platform.maxImagesPerListing} imágenes por publicación`,
      );
    }

    const cityId = await this.cities.cityIdForCreate();
    await this.cities.assertNeighborhood(cityId, dto.neighborhood);

    const own = await this.fieldsFor(dto.categoryId);

    const listing = await this.prisma.listing.create({
      data: {
        ...listingData,
        type: own.type ?? listingData.type,
        condition: own.condition ? listingData.condition : null,
        attributes: cleanAttributes(own, dto.attributes),
        ...freshExpiry(),
        status: platform.autoApproveListings ? 'ACTIVE' : 'PENDING_APPROVAL',
        price: listingData.price ?? 0,
        userId,
        cityId,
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
    void this.alerts.notifyNewListing(listing.id);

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
      neighborhood?: string;
      /** Solo los destacados. */
      highlighted?: boolean;
      /** Datos propios de la categoría: `a.<campo>`. */
      attributes?: Record<string, unknown>;
    },
    language: SupportedLanguage = 'pt',
    viewerId?: string,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = { deletedAt: null, AND: [notExpired()] };
    const cityId = await this.cities.cityFilterId();
    if (cityId) where.cityId = cityId;

    if (filters?.query) {
      where.id = await textSearch(this.prisma, 'listings', filters.query);
    }
    if (filters?.categoryId) {
      // Una categoría principal incluye también lo publicado en sus subcategorías.
      const all = await this.categoryTree();
      where.categoryId = { in: withDescendants(all, filters.categoryId) };
      where.AND.push(...attributeFilters(fieldsOf(all.find((c) => c.id === filters.categoryId), all), filters.attributes));
    }
    if (filters?.type) where.type = filters.type;
    if (filters?.city) where.city = { contains: filters.city, mode: 'insensitive' };
    if (filters?.neighborhood) where.neighborhood = filters.neighborhood;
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

    const featured = await this.highlights.active('listing', viewerId);
    if (filters?.highlighted) where.AND.push({ id: { in: [...featured.keys()] } });

    // Los destacados solo van delante en el orden normal: quien elige un orden lo recibe tal cual.
    let orderBy: any = { createdAt: 'desc' };
    let pinned = true;
    switch (filters?.sort) {
      case 'newest': pinned = false; break;
      case 'oldest': orderBy = { createdAt: 'asc' }; pinned = false; break;
      case 'price_asc': orderBy = { price: 'asc' }; pinned = false; break;
      case 'price_desc': orderBy = { price: 'desc' }; pinned = false; break;
      case 'popular': orderBy = { views: 'desc' }; pinned = false; break;
    }

    const [listings, total] = await Promise.all([
      pinnedPage({
        pinnedIds: pinned ? [...featured.keys()] : [],
        where,
        skip,
        take,
        count: (w) => this.prisma.listing.count({ where: w }),
        find: (w, s, n) =>
          this.prisma.listing.findMany({
            where: w,
            skip: s,
            take: n,
            orderBy,
            include: {
              images: { take: 1, orderBy: { order: 'asc' } },
              category: { select: { id: true, nameEs: true, namePt: true } },
              user: { select: { id: true, firstName: true, lastName: true } },
              business: { select: { id: true, name: true, slug: true } },
              _count: { select: { favorites: true } },
            },
          }),
      }),
      this.prisma.listing.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: this.highlights.mark(listings, featured).map((listing) => ({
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
    const [featured, listings, total] = await Promise.all([
      this.highlights.active('listing', userId),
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
      data: this.highlights.mark(listings, featured).map((listing) => ({
        ...listing,
        category: localizeCategory(listing.category, language),
      })),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  /** `viewer` es null si llegó un token que ya no vale: para un anuncio oculto se pide renovarlo. */
  async findById(id: string, language: SupportedLanguage = 'pt', viewer?: { id: string; role: string } | null) {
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
    if (HIDDEN_STATUSES.includes(listing.status) && viewer?.id !== listing.userId && !['ADMIN', 'MODERATOR'].includes(viewer?.role ?? '')) {
      if (viewer === null) throw new UnauthorizedException();
      throw new NotFoundException('Publicación no encontrada');
    }

    await this.prisma.listing.update({ where: { id }, data: { views: { increment: 1 } } });

    return {
      ...listing,
      category: localizeCategory(listing.category, language),
    };
  }

  async update(id: string, userId: string, userRole: string, { imageUrls, ...dto }: UpdateListingDto) {
    const listing = await this.prisma.listing.findUnique({ where: { id, deletedAt: null }, include: { images: true } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    if (listing.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para editar esta publicación');
    }
    // De una pendiente o rechazada solo decide la moderación: si se pudiera marcar como vendida, al reponerla se la saltaría.
    if (
      dto.status &&
      HIDDEN_STATUSES.includes(listing.status) &&
      userRole !== 'ADMIN'
    ) {
      throw new ForbiddenException('La publicación todavía no fue aprobada');
    }

    // El que ya tenía vale aunque la ciudad lo haya quitado de su lista.
    if (dto.neighborhood && dto.neighborhood !== listing.neighborhood) {
      await this.cities.assertNeighborhood(listing.cityId, dto.neighborhood);
    }
    const platform = await this.settings.getPlatformSettings();
    // La lista completa de fotos, en su orden: las que no estén se quitan.
    const urls = imageUrls && [...new Set(imageUrls)];
    if (urls && urls.length > Math.max(platform.maxImagesPerListing, listing.images.length)) {
      throw new BadRequestException(`Máximo ${platform.maxImagesPerListing} imágenes por publicación`);
    }
    const photoOf = new Map(listing.images.map((i) => [i.url, i]));
    const removed = urls ? listing.images.filter((i) => !urls.includes(i.url)) : [];
    // Reactivar uno caducado lo vuelve a publicar de verdad.
    const expired = !!listing.expiresAt && listing.expiresAt <= new Date();

    // Al cambiar de categoría, los datos que ya no le tocan se quitan.
    const ownData: Prisma.ListingUpdateInput = {};
    if (dto.attributes || (dto.categoryId && dto.categoryId !== listing.categoryId)) {
      const own = await this.fieldsFor(dto.categoryId ?? listing.categoryId);
      ownData.attributes = cleanAttributes(own, dto.attributes ?? (listing.attributes as Record<string, unknown> | null), !!dto.attributes);
      if (own.type) ownData.type = own.type;
      if (!own.condition) ownData.condition = null;
    }

    // Con revisión previa, lo que ya se aprobó y cambia de contenido vuelve a revisarse.
    const changed =
      (['title', 'description', 'categoryId', 'city', 'state'] as const).some((k) => dto[k] !== undefined && dto[k] !== listing[k]) ||
      (!!ownData.attributes && !isDeepStrictEqual(ownData.attributes, listing.attributes ?? {})) ||
      !!urls?.some((url) => !photoOf.has(url));
    // Una rechazada se reenvía a revisión con cualquier edición de su dueño (el motivo podía ser el precio).
    const review = userRole !== 'ADMIN' && (listing.status === 'REJECTED' || (changed && !platform.autoApproveListings));

    const updated = await this.prisma.listing.update({
      where: { id },
      data: {
        ...dto,
        ...ownData,
        ...(dto.status === 'ACTIVE' && expired ? freshExpiry() : {}),
        ...(review ? { status: 'PENDING_APPROVAL' } : {}),
        ...(urls && {
          images: {
            deleteMany: { id: { in: removed.map((i) => i.id) } },
            update: urls.flatMap((url, order) => (photoOf.has(url) ? [{ where: { id: photoOf.get(url)!.id }, data: { order } }] : [])),
            create: urls.flatMap((url, order) => (photoOf.has(url) ? [] : [{ url, thumbnail: thumbnailPathOf(url), order }])),
          },
        }),
      } as any,
      include: {
        category: { select: { id: true, nameEs: true, namePt: true } },
        images: { orderBy: { order: 'asc' } },
      },
    });
    await removeUnusedFiles(this.prisma, removed.flatMap((i) => [i.url, i.thumbnail]));

    return {
      ...updated,
      category: localizeCategory(updated.category, 'pt'),
    };
  }

  /** «Renovar»: otros 30 días visible desde hoy. */
  async renew(id: string, userId: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id, deletedAt: null } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    if (listing.userId !== userId) throw new ForbiddenException('No tienes permisos para renovar esta publicación');
    if (listing.status !== 'ACTIVE') throw new BadRequestException('Solo se renuevan las publicaciones activas');
    return this.prisma.listing.update({
      where: { id },
      data: freshExpiry(),
      select: { id: true, status: true, expiresAt: true },
    });
  }

  /** Borrado lógico, con sus fotos. Si hay una denuncia sin resolver, las fotos se quedan para quien la revise; si borra el equipo, la denuncia queda resuelta. */
  async remove(id: string, userId: string, userRole: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id, deletedAt: null }, include: { images: true } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    const own = listing.userId === userId;
    if (!own && !['ADMIN', 'MODERATOR'].includes(userRole)) {
      throw new ForbiddenException('No tienes permisos para eliminar esta publicación');
    }

    const open: Prisma.ReportWhereInput = { listingId: id, status: { in: ['PENDING', 'UNDER_REVIEW'] } };
    if (!own) {
      await this.prisma.report.updateMany({
        where: open,
        data: { status: 'RESOLVED', resolution: 'Anúncio excluído', resolvedBy: userId, resolvedAt: new Date() },
      });
    }
    const reported = await this.prisma.report.count({ where: open });
    await this.prisma.listing.update({
      where: { id },
      data: { deletedAt: new Date(), ...(reported ? {} : { images: { deleteMany: {} } }) },
    });
    if (!reported) await removeUnusedFiles(this.prisma, listing.images.flatMap((i) => [i.url, i.thumbnail]));
    return { message: 'Publicación eliminada correctamente' };
  }

  async favorite(listingId: string, userId: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId, deletedAt: null, status: { notIn: HIDDEN_STATUSES } } });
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
      where: { userId, listing: { deletedAt: null, status: { notIn: HIDDEN_STATUSES } } },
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
        where: { userId, listing: { deletedAt: null, status: { notIn: HIDDEN_STATUSES } } },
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
      this.prisma.favoriteListing.count({ where: { userId, listing: { deletedAt: null, status: { notIn: HIDDEN_STATUSES } } } }),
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
}
