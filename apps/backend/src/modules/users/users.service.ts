import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { BCRYPT_ROUNDS, DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { notExpired } from '../../common/utils/not-expired';
import { localizeCategory } from '../../common/utils/language';
import {
  UpdateProfileDto,
  ChangePasswordDto,
  UpdateUserStatusDto,
} from './dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  // ──────────────────────────────────────────
  // LISTAR USUARIOS (ADMIN)
  // ──────────────────────────────────────────
  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    search?: string,
    role?: string,
    status?: string,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = {
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (role) {
      where.role = role;
    }

    if (status) {
      where.status = status;
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          avatar: true,
          role: true,
          status: true,
          emailVerified: true,
          phoneVerified: true,
          city: true,
          state: true,
          totalListings: true,
          averageRating: true,
          totalReviews: true,
          lastLoginAt: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);

    return {
      data: users,
      meta: {
        total,
        page,
        limit: take,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  // ──────────────────────────────────────────
  // OBTENER USUARIO POR ID
  // ──────────────────────────────────────────
  async findById(id: string) {
    // Intentar cache
    const cached = await this.redisService.get<string>(`user:${id}:profile`);
    if (cached) {
      return JSON.parse(cached);
    }

    const user = await this.prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        coverImage: true,
        bio: true,
        city: true,
        state: true,
        country: true,
        role: true,
        status: true,
        emailVerified: true,
        phoneVerified: true,
        totalListings: true,
        totalSales: true,
        averageRating: true,
        totalReviews: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Cachear 5 minutos
    await this.redisService.set(
      `user:${id}:profile`,
      JSON.stringify(user),
      300,
    );

    return user;
  }

  // ──────────────────────────────────────────
  // PERFIL PROPIO
  // ──────────────────────────────────────────
  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        firstName: true,
        lastName: true,
        phone: true,
        phoneVerified: true,
        avatar: true,
        coverImage: true,
        bio: true,
        city: true,
        neighborhood: true,
        state: true,
        country: true,
        address: true,
        latitude: true,
        longitude: true,
        role: true,
        status: true,
        language: true,
        timezone: true,
        notificationsEnabled: true,
        emailNotifications: true,
        pushNotifications: true,
        totalListings: true,
        totalSales: true,
        totalPurchases: true,
        averageRating: true,
        totalReviews: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return user;
  }

  // ──────────────────────────────────────────
  // ACTUALIZAR PERFIL
  // ──────────────────────────────────────────
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { ...dto },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        coverImage: true,
        bio: true,
        city: true,
        neighborhood: true,
        state: true,
        country: true,
        address: true,
        role: true,
        language: true,
        timezone: true,
        notificationsEnabled: true,
        emailNotifications: true,
        pushNotifications: true,
        updatedAt: true,
      },
    });

    // Invalidar cache
    await this.redisService.del(`user:${userId}:profile`);

    return updatedUser;
  }

  // ──────────────────────────────────────────
  // CAMBIAR AVATAR
  // ──────────────────────────────────────────
  async updateAvatar(userId: string, avatarUrl: string) {
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
      select: { id: true, avatar: true },
    });

    await this.redisService.del(`user:${userId}:profile`);

    return updatedUser;
  }

  // ──────────────────────────────────────────
  // CAMBIAR CONTRASEÑA
  // ──────────────────────────────────────────
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Verificar contraseña actual
    const isValid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isValid) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }

    // Hash de nueva contraseña
    const hashedPassword = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Contraseña actualizada correctamente' };
  }

  // ──────────────────────────────────────────
  // ELIMINAR CUENTA (SOFT DELETE)
  // ──────────────────────────────────────────
  async deleteAccount(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });

    // Limpiar cache
    await this.redisService.del(`user:${userId}:profile`);
    await this.redisService.del(`refresh_token:${userId}`);

    return { message: 'Cuenta eliminada correctamente' };
  }

  // ──────────────────────────────────────────
  // LISTINGS DE UN USUARIO
  // ──────────────────────────────────────────
  async getUserListings(
    userId: string,
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where = {
      userId,
      deletedAt: null,
      status: 'ACTIVE' as const,
      ...notExpired(),
    };

    const [listings, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        skip,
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
        category: localizeCategory(listing.category, 'pt'),
      })),
      meta: {
        total,
        page,
        limit: take,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  // ──────────────────────────────────────────
  // REVIEWS DE UN USUARIO
  // ──────────────────────────────────────────
  async getUserReviews(
    userId: string,
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where = {
      targetUserId: userId,
    };

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);

    return {
      data: reviews,
      meta: {
        total,
        page,
        limit: take,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  // ──────────────────────────────────────────
  // ADMIN: CAMBIAR STATUS
  // ──────────────────────────────────────────
  async updateUserStatus(userId: string, dto: UpdateUserStatusDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    // Invalidar cache y revocar sesión si se suspende/banea
    await this.redisService.del(`user:${userId}:profile`);
    if (dto.status === 'SUSPENDED' || dto.status === 'BANNED') {
      await this.redisService.del(`refresh_token:${userId}`);
    }

    return updated;
  }
}
