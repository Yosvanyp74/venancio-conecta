import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { PLATFORM_SETTINGS_KEY, SettingsService } from '../settings/settings.service';
import {
  CreateBannerDto,
  UpdateBannerDto,
  UpsertConfigDto,
  UpdateUserStatusDto,
  UpdateUserRoleDto,
  CreateTeamInvitationDto,
} from './dto';
import { DEFAULT_PAGE, DEFAULT_LIMIT } from '../../common/constants';
import { MONETIZATION_KEY } from '../monetization/monetization.config';
import { AlertsService } from '../alerts/alerts.service';
import { freshExpiry } from '../listings/listing-expiry';
import { localizeCategory } from '../../common/utils/language';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
    private readonly settings: SettingsService,
    private readonly alerts: AlertsService,
  ) {}

  // ========================
  // Dashboard Stats
  // ========================

  async getDashboardStats() {
    const cacheKey = 'admin:dashboard:stats';
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const [
      totalUsers,
      activeUsers,
      totalBusinesses,
      verifiedBusinesses,
      totalListings,
      activeListings,
      totalJobs,
      totalEvents,
      totalReviews,
      pendingReports,
      totalRevenue,
      pendingBusinesses,
      pendingListings,
      totalReports,
      totalCoupons,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' as any } }),
      this.prisma.business.count(),
      this.prisma.business.count({ where: { status: 'VERIFIED' as any } }),
      this.prisma.listing.count(),
      this.prisma.listing.count({ where: { status: 'ACTIVE' as any } }),
      this.prisma.job.count(),
      this.prisma.event.count(),
      this.prisma.review.count(),
      this.prisma.report.count({ where: { status: 'PENDING' as any } }),
      this.prisma.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'COMPLETED' as any },
      }),
      this.prisma.business.count({ where: { status: 'PENDING' as any } }),
      this.prisma.listing.count({ where: { status: 'PENDING_APPROVAL' as any } }),
      this.prisma.report.count(),
      this.prisma.coupon.count(),
    ]);

    // New users last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [newUsersLast30, newListingsLast30, newBusinessesLast30, newUsersToday] = await Promise.all([
      this.prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.listing.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.business.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
    ]);

    const stats = {
      users: { total: totalUsers, active: activeUsers, newLast30Days: newUsersLast30, newToday: newUsersToday },
      businesses: { total: totalBusinesses, verified: verifiedBusinesses, pending: pendingBusinesses, newLast30Days: newBusinessesLast30 },
      listings: { total: totalListings, active: activeListings, pending: pendingListings, newLast30Days: newListingsLast30 },
      jobs: { total: totalJobs },
      events: { total: totalEvents },
      reviews: { total: totalReviews },
      coupons: { total: totalCoupons },
      reports: { total: totalReports, pending: pendingReports },
      revenue: { total: totalRevenue._sum.amount || 0 },
    };

    await this.redis.set(cacheKey, stats, 300); // cache 5 min
    return stats;
  }

  async getAnalytics(period: 'week' | 'month' | 'year' = 'month') {
    const startDate = new Date();
    if (period === 'week') startDate.setDate(startDate.getDate() - 7);
    else if (period === 'month') startDate.setMonth(startDate.getMonth() - 1);
    else startDate.setFullYear(startDate.getFullYear() - 1);

    // Serie mensual de los últimos 12 meses (mes en curso incluido)
    const seriesStart = new Date();
    seriesStart.setDate(1);
    seriesStart.setHours(0, 0, 0, 0);
    seriesStart.setMonth(seriesStart.getMonth() - 11);

    const [users, listings, businesses, events, jobs, recentActivity] = await Promise.all([
      this.prisma.user.findMany({ where: { createdAt: { gte: seriesStart } }, select: { createdAt: true } }),
      this.prisma.listing.findMany({ where: { createdAt: { gte: seriesStart } }, select: { createdAt: true } }),
      this.prisma.business.findMany({ where: { createdAt: { gte: seriesStart } }, select: { createdAt: true } }),
      this.prisma.event.findMany({ where: { createdAt: { gte: seriesStart } }, select: { createdAt: true } }),
      this.prisma.job.findMany({ where: { createdAt: { gte: seriesStart } }, select: { createdAt: true } }),
      this.prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
    ]);

    const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(seriesStart);
      d.setMonth(seriesStart.getMonth() + i);
      return { key: monthKey(d), month: d.getMonth(), year: d.getFullYear() };
    });
    const bucket = (rows: { createdAt: Date }[]) => {
      const counts = new Map<string, number>();
      rows.forEach((r) => counts.set(monthKey(r.createdAt), (counts.get(monthKey(r.createdAt)) ?? 0) + 1));
      return counts;
    };
    const usersByMonth = bucket(users);
    const contentByMonth = bucket([...listings, ...businesses, ...events, ...jobs]);

    const inPeriod = (rows: { createdAt: Date }[]) => rows.filter((r) => r.createdAt >= startDate).length;

    // Top categories
    const topCategories = await this.prisma.listing.groupBy({
      by: ['categoryId'],
      _count: { categoryId: true },
      orderBy: { _count: { categoryId: 'desc' } },
      take: 10,
    });

    const categoryIds = topCategories.map((c) => c.categoryId);
    const categories = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, nameEs: true, namePt: true },
    });

    const topCategoriesWithNames = topCategories.map((tc) => ({
      category: localizeCategory(categories.find((c) => c.id === tc.categoryId) || null, 'pt'),
      count: tc._count.categoryId,
    }));

    // Top cities
    const topCities = await this.prisma.listing.groupBy({
      by: ['city'],
      _count: { city: true },
      orderBy: { _count: { city: 'desc' } },
      take: 10,
      where: { city: { not: null } },
    });

    return {
      period,
      registrations: inPeriod(users),
      listings: inPeriod(listings),
      userGrowth: months.map((m) => ({ month: m.month, year: m.year, count: usersByMonth.get(m.key) ?? 0 })),
      contentActivity: months.map((m) => ({ month: m.month, year: m.year, count: contentByMonth.get(m.key) ?? 0 })),
      recentActivity,
      topCategories: topCategoriesWithNames,
      topCities,
    };
  }

  // ========================
  // User Management
  // ========================

  async getUsers(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    search?: string,
    role?: string,
    status?: string,
  ) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          avatar: true,
          emailVerified: true,
          phoneVerified: true,
          createdAt: true,
          _count: { select: { listings: true, businesses: true, reviews: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async updateUserStatus(userId: string, dto: UpdateUserStatusDto, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status as any },
      select: { id: true, firstName: true, lastName: true, email: true, status: true },
    });

    // Log activity
    await this.prisma.activityLog.create({
      data: {
        userId: adminId,
        action: `USER_STATUS_CHANGED_TO_${dto.status}`,
        entityType: 'User',
        entityId: userId,
        metadata: { reason: dto.reason } as any,
      },
    });

    return updated;
  }

  async updateUserRole(userId: string, dto: UpdateUserRoleDto, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { role: dto.role as any },
      select: { id: true, firstName: true, lastName: true, email: true, role: true },
    });

    await this.prisma.activityLog.create({
      data: {
        userId: adminId,
        action: `USER_ROLE_CHANGED_TO_${dto.role}`,
        entityType: 'User',
        entityId: userId,
      },
    });

    return updated;
  }

  // ========================
  // Content Moderation
  // ========================

  async getPendingBusinesses(page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    const skip = (page - 1) * limit;
    const where = { status: 'PENDING' as any };

    const [data, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          images: { take: 3 },
          _count: { select: { listings: true, reviews: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.business.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getPendingListings(page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    const skip = (page - 1) * limit;
    const where = { status: 'PENDING_APPROVAL' as any };

    const [data, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
          category: { select: { id: true, nameEs: true, namePt: true } },
          images: { take: 1 },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async approveListing(id: string, adminId: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');

    const updated = await this.prisma.listing.update({
      where: { id },
      // El plazo cuenta desde que se ve, no desde que se envió a revisión.
      data: { status: 'ACTIVE' as any, ...freshExpiry() },
    });
    if (listing.status !== 'ACTIVE') void this.alerts.notifyNewListing(id);

    await this.prisma.activityLog.create({
      data: {
        userId: adminId,
        action: 'LISTING_APPROVED',
        entityType: 'Listing',
        entityId: id,
      },
    });

    return updated;
  }

  async rejectListing(id: string, adminId: string, reason?: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Publicación no encontrada');

    await this.prisma.listing.delete({ where: { id } });

    await this.prisma.activityLog.create({
      data: {
        userId: adminId,
        action: 'LISTING_REJECTED',
        entityType: 'Listing',
        entityId: id,
        metadata: { reason } as any,
      },
    });

    return { message: 'Publicación rechazada' };
  }

  // ========================
  // Banners
  // ========================

  async getBanners(page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.banner.findMany({
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.banner.count(),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getActiveBanners(placement?: string) {
    const now = new Date();
    const where: any = {
      isActive: true,
      startDate: { lte: now },
      endDate: { gte: now },
    };
    if (placement) where.placement = placement;

    return this.prisma.banner.findMany({
      where,
      orderBy: { order: 'asc' },
    });
  }

  async createBanner(dto: CreateBannerDto, adminId: string) {
    return this.prisma.banner.create({
      data: {
        title: dto.title,
        description: dto.description,
        image: dto.image,
        link: dto.link,
        placement: dto.placement,
        order: dto.order || 0,
        targetCities: dto.targetCities || [],
        targetRoles: (dto.targetRoles || []) as any,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        isActive: dto.isActive ?? true,
      } as any,
    });
  }

  async updateBanner(id: string, dto: UpdateBannerDto) {
    const banner = await this.prisma.banner.findUnique({ where: { id } });
    if (!banner) throw new NotFoundException('Banner no encontrado');

    const data: any = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.image !== undefined) data.image = dto.image;
    if (dto.link !== undefined) data.link = dto.link;
    if (dto.placement !== undefined) data.placement = dto.placement;
    if (dto.order !== undefined) data.order = dto.order;
    if (dto.targetCities !== undefined) data.targetCities = dto.targetCities;
    if (dto.targetRoles !== undefined) data.targetRoles = dto.targetRoles;
    if (dto.startDate !== undefined) data.startDate = new Date(dto.startDate);
    if (dto.endDate !== undefined) data.endDate = new Date(dto.endDate);
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    return this.prisma.banner.update({ where: { id }, data });
  }

  async deleteBanner(id: string) {
    const banner = await this.prisma.banner.findUnique({ where: { id } });
    if (!banner) throw new NotFoundException('Banner no encontrado');
    await this.prisma.banner.delete({ where: { id } });
    return { message: 'Banner eliminado' };
  }

  async trackBannerImpression(id: string) {
    await this.prisma.banner.update({
      where: { id },
      data: { impressions: { increment: 1 } },
    });
  }

  async trackBannerClick(id: string) {
    await this.prisma.banner.update({
      where: { id },
      data: { clicks: { increment: 1 } },
    });
  }

  // ========================
  // System Config
  // ========================

  async getConfigs() {
    return this.prisma.systemConfig.findMany({
      orderBy: { key: 'asc' },
    });
  }

  async getConfig(key: string) {
    const config = await this.prisma.systemConfig.findUnique({ where: { key } });
    if (!config) throw new NotFoundException('Configuración no encontrada');
    return config;
  }

  /** La monetización tiene su propia ruta, que comprueba los datos antes de guardar. */
  private assertEditable(key: string) {
    if (key === MONETIZATION_KEY) throw new BadRequestException('Usa /monetization/admin para cambiar esta configuración');
  }

  async upsertConfig(dto: UpsertConfigDto, adminId: string) {
    this.assertEditable(dto.key);
    const saved = await this.prisma.systemConfig.upsert({
      where: { key: dto.key },
      create: {
        key: dto.key,
        value: dto.value,
        description: dto.description,
        updatedBy: adminId,
      },
      update: {
        value: dto.value,
        description: dto.description,
        updatedBy: adminId,
      },
    });
    if (dto.key === PLATFORM_SETTINGS_KEY) await this.settings.invalidate();
    return saved;
  }

  async deleteConfig(key: string) {
    this.assertEditable(key);
    const config = await this.prisma.systemConfig.findUnique({ where: { key } });
    if (!config) throw new NotFoundException('Configuración no encontrada');
    await this.prisma.systemConfig.delete({ where: { key } });
    if (key === PLATFORM_SETTINGS_KEY) await this.settings.invalidate();
    return { message: 'Configuración eliminada' };
  }

  // ========================
  // Listados de moderación
  // ========================

  private paginate(page?: number, limit?: number) {
    const take = Math.min(limit || DEFAULT_LIMIT, 100);
    const current = page && page > 0 ? page : DEFAULT_PAGE;
    return { take, skip: (current - 1) * take, page: current };
  }

  async listBusinesses(page?: number, limit?: number, search?: string, status?: string, cityId?: string) {
    const { take, skip, page: current } = this.paginate(page, limit);
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (cityId) where.cityId = cityId;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }
    const [data, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          cityRef: { select: { id: true, name: true, slug: true } },
          _count: { select: { listings: true, events: true, jobs: true, coupons: true, reviews: true } },
        },
      }),
      this.prisma.business.count({ where }),
    ]);
    return { data, meta: { total, page: current, limit: take, totalPages: Math.ceil(total / take) } };
  }

  async getBusiness(id: string) {
    const business = await this.prisma.business.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        cityRef: { select: { id: true, name: true, slug: true } },
        _count: { select: { listings: true, events: true, jobs: true, coupons: true, reviews: true } },
      },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    return business;
  }

  async listListings(page?: number, limit?: number, search?: string, status?: string) {
    const { take, skip, page: current } = this.paginate(page, limit);
    const where: any = {};
    if (status) where.status = status;
    if (search) where.title = { contains: search, mode: 'insensitive' };
    const [data, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          category: { select: { id: true, nameEs: true, namePt: true, slug: true } },
          images: { take: 1, orderBy: { order: 'asc' } },
        },
      }),
      this.prisma.listing.count({ where }),
    ]);
    return {
      data: data.map((l) => ({ ...l, category: localizeCategory(l.category, 'pt') })),
      meta: { total, page: current, limit: take, totalPages: Math.ceil(total / take) },
    };
  }

  async getListing(id: string) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        category: { select: { id: true, nameEs: true, namePt: true, slug: true } },
        images: { orderBy: { order: 'asc' } },
      },
    });
    if (!listing) throw new NotFoundException('Publicación no encontrada');
    return { ...listing, category: localizeCategory(listing.category, 'pt') };
  }

  async listReviews(page?: number, limit?: number, search?: string) {
    const { take, skip, page: current } = this.paginate(page, limit);
    const where: any = {};
    if (search) {
      where.OR = [
        { comment: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { user: { firstName: { contains: search, mode: 'insensitive' } } },
        { business: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }
    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          business: { select: { id: true, name: true, logo: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);
    return { data, meta: { total, page: current, limit: take, totalPages: Math.ceil(total / take) } };
  }

  // ========================
  // Team invitations
  // ========================

  private static readonly INVITATION_TTL_DAYS = 7;

  async createInvitation(dto: CreateTeamInvitationDto, adminId: string) {
    const email = dto.email.toLowerCase();

    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictException(
        'Ese email ya tiene una cuenta. Cambia su rol desde la lista del equipo.',
      );
    }

    // Una sola invitación vigente por email
    await this.prisma.teamInvitation.deleteMany({ where: { email, acceptedAt: null } });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + AdminService.INVITATION_TTL_DAYS);

    const invitation = await this.prisma.teamInvitation.create({
      data: {
        email,
        role: dto.role as any,
        token: crypto.randomBytes(24).toString('hex'),
        invitedById: adminId,
        expiresAt,
      },
    });

    await this.prisma.activityLog.create({
      data: {
        userId: adminId,
        action: `TEAM_INVITATION_CREATED_${dto.role}`,
        entityType: 'TeamInvitation',
        entityId: invitation.id,
        metadata: { email } as any,
      },
    });

    // No hay servicio de correo: el admin comparte el enlace manualmente.
    const frontendUrl = this.config.get<string>('app.frontendUrl', 'http://localhost:4201');
    const inviteUrl = `${frontendUrl}/register?invite=${invitation.token}&email=${encodeURIComponent(email)}`;

    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      inviteUrl,
    };
  }

  async listInvitations() {
    return this.prisma.teamInvitation.findMany({
      where: { acceptedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
    });
  }

  async revokeInvitation(id: string) {
    const invitation = await this.prisma.teamInvitation.findUnique({ where: { id } });
    if (!invitation) throw new NotFoundException('Invitación no encontrada');
    await this.prisma.teamInvitation.delete({ where: { id } });
    return { message: 'Invitación revocada' };
  }

  // ========================
  // Cache
  // ========================

  async clearCache() {
    // Solo claves de caché: nunca tokens de sesión ni de verificación.
    await Promise.all([
      this.redis.delPattern('admin:*'),
      this.redis.delPattern('categories:*'),
      this.redis.delPattern('user:*:profile'),
    ]);
    return { message: 'Caché limpiada' };
  }

  // ========================
  // Activity Logs
  // ========================

  async getActivityLogs(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    userId?: string,
    action?: string,
  ) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (userId) where.userId = userId;
    if (action) where.action = { contains: action, mode: 'insensitive' };

    const [data, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.activityLog.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
