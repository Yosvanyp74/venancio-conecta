import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT, CACHE_TTL } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { CreateBusinessDto, UpdateBusinessDto, VerifyBusinessDto } from './dto';
import { localizeCategory, SupportedLanguage } from '../../common/utils/language';
import { businessTextSearch } from '../../common/utils/text-search';
import { withDescendants } from '../../common/utils/category-tree';
import { openStatus } from '../../common/utils/opening-hours';
import { MonetizationService } from '../monetization/monetization.service';
import { HIDDEN_STATUSES } from '../listings/listing-review';
import { CitiesService } from '../cities/cities.service';
import { SubscriptionsService } from '../payments/subscriptions.service';
import { NotificationsService } from '../notifications/notifications.service';
import { businessReviewNotice } from './business-review';
import { EventsService } from '../events/events.service';
import { ACTIVE_STATUSES } from '../orders/order-status';
import { notEndedWhere } from '../../common/utils/event-time';

/** Para decir si está abierto hace falta la hora de su ciudad. */
export const withCity = { cityRef: { select: { id: true, name: true, slug: true, timezone: true } } };

@Injectable()
export class BusinessesService {
  private readonly logger = new Logger(BusinessesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
    private readonly events: EventsService,
    private readonly monetization: MonetizationService,
    private readonly subscriptions: SubscriptionsService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(userId: string, dto: CreateBusinessDto) {
    // Verificar slug único
    const existing = await this.prisma.business.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(`Ya existe un negocio con el slug "${dto.slug}"`);
    }

    const { categoryIds, ...businessData } = dto;

    const business = await this.prisma.business.create({
      data: {
        ...businessData,
        userId,
        cityId: await this.cities.cityIdForCreate(),
        categories: categoryIds?.length
          ? {
              create: categoryIds.map((catId, i) => ({
                categoryId: catId,
                isPrimary: i === 0,
              })),
            }
          : undefined,
      },
      include: {
        categories: { include: { category: { select: { id: true, nameEs: true, namePt: true, slug: true } } } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return {
      ...business,
      categories: business.categories.map((item) => ({
        ...item,
        category: localizeCategory(item.category, 'pt'),
      })),
    };
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters?: {
      search?: string;
      status?: string;
      type?: string;
      city?: string;
      plan?: string;
      isFeatured?: boolean;
      categoryId?: string;
      openNow?: boolean;
    },
    language: SupportedLanguage = 'pt',
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = { deletedAt: null };
    const cityId = await this.cities.cityFilterId();
    if (cityId) where.cityId = cityId;

    if (filters?.search) {
      where.id = await businessTextSearch(this.prisma, filters.search);
    }
    if (filters?.status) where.status = filters.status;
    if (filters?.type) where.businessType = filters.type;
    if (filters?.city) where.city = { contains: filters.city, mode: 'insensitive' };
    if (filters?.plan) where.plan = filters.plan;
    if (filters?.isFeatured !== undefined) where.isFeatured = filters.isFeatured;
    if (filters?.categoryId) {
      const ids = withDescendants(
        await this.prisma.category.findMany({ select: { id: true, parentId: true } }),
        filters.categoryId,
      );
      where.categories = { some: { categoryId: { in: ids } } };
    }
    if (filters?.openNow) {
      const withHours = await this.prisma.business.findMany({
        where: { ...where, openingHours: { not: Prisma.DbNull } },
        select: { id: true, openingHours: true, cityRef: { select: { timezone: true } } },
      });
      const open = withHours.filter((b) => openStatus(b.openingHours, b.cityRef?.timezone)?.isOpen);
      where.AND = [{ id: { in: open.map((b) => b.id) } }];
    }

    const [businesses, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        skip,
        take,
        orderBy: [{ isFeatured: 'desc' }, { featuredOrder: 'asc' }, { createdAt: 'desc' }],
        include: {
          ...withCity,
          images: { take: 1, orderBy: { order: 'asc' } },
          categories: { include: { category: { select: { id: true, nameEs: true, namePt: true } } } },
          _count: { select: { followers: true, reviews: true, listings: { where: { deletedAt: null, status: { notIn: HIDDEN_STATUSES } } } } },
        },
      }),
      this.prisma.business.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: businesses.map((business) => ({
        ...business,
        openStatus: openStatus(business.openingHours, business.cityRef?.timezone),
        categories: business.categories.map((item) => ({
          ...item,
          category: localizeCategory(item.category, language),
        })),
      })),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  /** Negocios del usuario autenticado (para el panel del comerciante y el perfil). */
  async findMine(userId: string) {
    return this.prisma.business.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      include: {
        cityRef: { select: { id: true, name: true, slug: true } },
        _count: { select: { products: true, orders: true, followers: true, reviews: true } },
      },
    });
  }

  async findById(id: string, language: SupportedLanguage = 'pt') {
    const business = await this.prisma.business.findUnique({
      where: { id, deletedAt: null },
      include: {
        ...withCity,
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        images: { orderBy: { order: 'asc' } },
        categories: { include: { category: { select: { id: true, nameEs: true, namePt: true, slug: true, icon: true } } } },
        _count: { select: { followers: true, reviews: true, listings: { where: { deletedAt: null, status: { notIn: HIDDEN_STATUSES } } }, events: true, jobs: true, coupons: true } },
      },
    });

    if (!business) throw new NotFoundException('Negocio no encontrado');

    // Incrementar views
    await this.prisma.business.update({ where: { id }, data: { views: { increment: 1 } } });

    return {
      ...business,
      openStatus: openStatus(business.openingHours, business.cityRef?.timezone),
      categories: business.categories.map((item) => ({
        ...item,
        category: localizeCategory(item.category, language),
      })),
    };
  }

  async findBySlug(slug: string, language: SupportedLanguage = 'pt') {
    const business = await this.prisma.business.findUnique({
      where: { slug, deletedAt: null },
      include: {
        ...withCity,
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        images: { orderBy: { order: 'asc' } },
        categories: { include: { category: { select: { id: true, nameEs: true, namePt: true, slug: true, icon: true } } } },
        _count: { select: { followers: true, reviews: true, listings: { where: { deletedAt: null, status: { notIn: HIDDEN_STATUSES } } }, events: true, jobs: true, coupons: true } },
      },
    });

    if (!business) throw new NotFoundException('Negocio no encontrado');

    await this.prisma.business.update({ where: { slug }, data: { views: { increment: 1 } } });

    return {
      ...business,
      openStatus: openStatus(business.openingHours, business.cityRef?.timezone),
      categories: business.categories.map((item) => ({
        ...item,
        category: localizeCategory(item.category, language),
      })),
    };
  }

  async update(id: string, userId: string, userRole: string, dto: UpdateBusinessDto) {
    const business = await this.prisma.business.findUnique({ where: { id } });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para editar este negocio');
    }

    if (dto.acceptsOrders && !business.acceptsOrders) await this.monetization.assertCanTakeOrders(business);

    // Verificar slug si cambió
    if (dto.slug && dto.slug !== business.slug) {
      const existing = await this.prisma.business.findUnique({ where: { slug: dto.slug } });
      if (existing) throw new ConflictException(`Ya existe un negocio con el slug "${dto.slug}"`);
    }

    const { categoryIds, ...updateData } = dto;

    // Actualizar categorías si se proporcionan
    if (categoryIds) {
      await this.prisma.businessCategory.deleteMany({ where: { businessId: id } });
      if (categoryIds.length > 0) {
        await this.prisma.businessCategory.createMany({
          data: categoryIds.map((catId, i) => ({
            businessId: id,
            categoryId: catId,
            isPrimary: i === 0,
          })),
        });
      }
    }

    const updated = await this.prisma.business.update({
      where: { id },
      // Lo que su dueño corrige tras un rechazo vuelve a revisión.
      data: business.status === 'REJECTED' && business.userId === userId ? { ...updateData, status: 'PENDING', rejectionReason: null } : updateData,
      include: {
        categories: { include: { category: { select: { id: true, nameEs: true, namePt: true } } } },
      },
    });

    await this.redisService.delPattern('businesses:*');
    return {
      ...updated,
      categories: updated.categories.map((item) => ({
        ...item,
        category: localizeCategory(item.category, 'pt'),
      })),
    };
  }

  async remove(id: string, userId: string, userRole: string) {
    const business = await this.prisma.business.findUnique({ where: { id } });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para eliminar este negocio');
    }

    await this.assertNoOpenOrders([id]);
    await this.retire(id, business.userId);
    return { message: 'Negocio eliminado correctamente' };
  }

  /** Un negocio con pedidos sin terminar no se puede eliminar: hay clientes esperando. */
  async assertNoOpenOrders(businessIds: string[]) {
    const open = await this.prisma.order.count({
      where: { businessId: { in: businessIds }, status: { in: ['PENDING', ...ACTIVE_STATUSES] } },
    });
    if (open > 0) throw new ConflictException('El negocio tiene pedidos sin terminar: entrégalos o cancélalos antes');
  }

  /** Quita el negocio y todo lo que publica. Los pedidos y sus productos se conservan como historial. */
  async retire(id: string, ownerId: string) {
    // Lo primero: si no se puede dejar de cobrar, no se retira.
    await this.subscriptions.cancelForBusiness(id);
    // Por el servicio de eventos, para que se avise a quienes iban a asistir.
    const events = await this.prisma.event.findMany({
      where: { businessId: id, status: 'PUBLISHED', ...notEndedWhere() },
      select: { id: true },
    });
    for (const event of events) await this.events.update(event.id, ownerId, 'USER', { status: 'CANCELLED' });

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.event.updateMany({ where: { businessId: id, status: 'DRAFT' }, data: { status: 'CANCELLED' } }),
      this.prisma.job.updateMany({ where: { businessId: id, status: 'ACTIVE' }, data: { status: 'CLOSED' } }),
      this.prisma.coupon.updateMany({ where: { businessId: id, status: 'ACTIVE' }, data: { status: 'DISABLED' } }),
      this.prisma.product.updateMany({ where: { businessId: id, deletedAt: null }, data: { deletedAt: now, isActive: false } }),
      this.prisma.listing.updateMany({ where: { businessId: id, deletedAt: null }, data: { deletedAt: now } }),
      this.prisma.business.update({ where: { id }, data: { deletedAt: now, acceptsOrders: false } }),
    ]);
    await this.redisService.delPattern('businesses:*');
  }

  async follow(businessId: string, userId: string) {
    const business = await this.prisma.business.findUnique({ where: { id: businessId } });
    if (!business) throw new NotFoundException('Negocio no encontrado');

    const existing = await this.prisma.businessFollower.findUnique({
      where: { businessId_userId: { businessId, userId } },
    });
    if (existing) throw new ConflictException('Ya sigues a este negocio');

    await this.prisma.$transaction([
      this.prisma.businessFollower.create({ data: { businessId, userId } }),
      this.prisma.business.update({ where: { id: businessId }, data: { totalFollowers: { increment: 1 } } }),
    ]);

    return { message: 'Ahora sigues a este negocio' };
  }

  async unfollow(businessId: string, userId: string) {
    const existing = await this.prisma.businessFollower.findUnique({
      where: { businessId_userId: { businessId, userId } },
    });
    if (!existing) throw new NotFoundException('No sigues a este negocio');

    await this.prisma.$transaction([
      this.prisma.businessFollower.delete({ where: { businessId_userId: { businessId, userId } } }),
      this.prisma.business.update({ where: { id: businessId }, data: { totalFollowers: { decrement: 1 } } }),
    ]);

    return { message: 'Dejaste de seguir a este negocio' };
  }

  async verify(id: string, dto: VerifyBusinessDto) {
    const business = await this.prisma.business.findUnique({
      where: { id, deletedAt: null },
      include: { user: { select: { language: true } } },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');

    const approved = dto.status === 'VERIFIED';
    const reason = approved ? null : dto.rejectionReason!;
    const updated = await this.prisma.business.update({
      where: { id },
      data: { status: dto.status, verifiedAt: approved ? new Date() : null, rejectionReason: reason },
      select: { id: true, name: true, status: true, verifiedAt: true, rejectionReason: true },
    });
    await this.redisService.delPattern('businesses:*');

    // Repetir la misma decisión no vuelve a avisar.
    if (business.status !== dto.status || business.rejectionReason !== reason) {
      // Si el aviso falla, la decisión sigue en pie.
      void this.notifications
        .create({
          userId: business.userId,
          type: 'SYSTEM_ANNOUNCEMENT',
          ...businessReviewNotice(business.name, business.user.language, reason ?? undefined),
          data: { reviewedBusinessId: id },
        } as any)
        .catch((error) => this.logger.error(`No se pudo avisar de la revisión del negocio ${id}`, error));
    }
    return updated;
  }

  async getStats(id: string, userId: string, userRole: string) {
    const business = await this.prisma.business.findUnique({ where: { id } });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para ver estas estadísticas');
    }

    const [listings, reviews, followers, events, jobs, coupons] = await Promise.all([
      this.prisma.listing.count({ where: { businessId: id, deletedAt: null } }),
      this.prisma.review.count({ where: { businessId: id } }),
      this.prisma.businessFollower.count({ where: { businessId: id } }),
      this.prisma.event.count({ where: { businessId: id } }),
      this.prisma.job.count({ where: { businessId: id } }),
      this.prisma.coupon.count({ where: { businessId: id } }),
    ]);

    return {
      views: business.views,
      averageRating: business.averageRating,
      totalReviews: reviews,
      totalListings: listings,
      totalFollowers: followers,
      totalEvents: events,
      totalJobs: jobs,
      totalCoupons: coupons,
      plan: business.plan,
      planExpiresAt: business.planExpiresAt,
    };
  }
}
