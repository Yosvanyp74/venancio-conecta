import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { CreateReviewDto, UpdateReviewDto, ReviewResponseDto } from './dto';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async create(userId: string, dto: CreateReviewDto) {
    if (!dto.businessId && !dto.targetUserId) {
      throw new BadRequestException('Debes especificar un negocio o un usuario objetivo');
    }

    // Verificar que no haya reseña duplicada
    const whereCheck: any = { userId };
    if (dto.businessId) whereCheck.businessId = dto.businessId;
    if (dto.targetUserId) whereCheck.targetUserId = dto.targetUserId;

    const existing = await this.prisma.review.findFirst({ where: whereCheck });
    if (existing) throw new ConflictException('Ya has dejado una reseña');

    const review = await this.prisma.review.create({
      data: {
        ...dto,
        userId,
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        business: dto.businessId ? { select: { id: true, name: true } } : false,
      },
    });

    // Actualizar rating promedio del negocio si aplica
    if (dto.businessId) {
      await this.updateBusinessRating(dto.businessId);
    }

    return review;
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters?: {
      businessId?: string;
      targetUserId?: string;
      minRating?: number;
      maxRating?: number;
    },
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = {};

    if (filters?.businessId) where.businessId = filters.businessId;
    if (filters?.targetUserId) where.targetUserId = filters.targetUserId;
    if (filters?.minRating || filters?.maxRating) {
      where.rating = {};
      if (filters.minRating) where.rating.gte = filters.minRating;
      if (filters.maxRating) where.rating.lte = filters.maxRating;
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          business: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: reviews,
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findById(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        business: { select: { id: true, name: true, slug: true } },
        targetUser: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (!review) throw new NotFoundException('Reseña no encontrada');
    return review;
  }

  async update(id: string, userId: string, dto: UpdateReviewDto) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Reseña no encontrada');
    if (review.userId !== userId) throw new ForbiddenException('No puedes editar esta reseña');

    const updated = await this.prisma.review.update({
      where: { id },
      data: dto,
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    // Recalcular rating si cambió
    if (dto.rating && review.businessId) {
      await this.updateBusinessRating(review.businessId);
    }

    return updated;
  }

  async remove(id: string, userId: string, userRole: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Reseña no encontrada');
    if (review.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No puedes eliminar esta reseña');
    }

    const businessId = review.businessId;
    await this.prisma.review.delete({ where: { id } });

    if (businessId) {
      await this.updateBusinessRating(businessId);
    }

    return { message: 'Reseña eliminada correctamente' };
  }

  async respond(id: string, userId: string, dto: ReviewResponseDto) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: { business: { select: { userId: true } } },
    });
    if (!review) throw new NotFoundException('Reseña no encontrada');

    // Solo el dueño del negocio o admin puede responder
    if (!review.business || review.business.userId !== userId) {
      throw new ForbiddenException('Solo el dueño del negocio puede responder reseñas');
    }

    return this.prisma.review.update({
      where: { id },
      data: {
        response: dto.response,
        respondedAt: new Date(),
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async markHelpful(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Reseña no encontrada');

    // Incrementar contador
    await this.prisma.review.update({
      where: { id },
      data: { helpfulCount: { increment: 1 } },
    });

    return { message: 'Marcada como útil' };
  }

  private async updateBusinessRating(businessId: string) {
    const result = await this.prisma.review.aggregate({
      where: { businessId },
      _avg: { rating: true },
      _count: true,
    });

    await this.prisma.business.update({
      where: { id: businessId },
      data: {
        averageRating: result._avg.rating || 0,
        totalReviews: result._count,
      },
    });
  }
}
