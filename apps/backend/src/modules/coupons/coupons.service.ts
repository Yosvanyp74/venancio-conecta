import { textSearch } from '../../common/utils/text-search';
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
import { getOwnedBusiness } from '../../common/utils/business-access';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { MonetizationService } from '../monetization/monetization.service';
import { CreateCouponDto, UpdateCouponDto } from './dto';

@Injectable()
export class CouponsService {
  private readonly logger = new Logger(CouponsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
    private readonly monetization: MonetizationService,
  ) {}

  async create(userId: string, dto: CreateCouponDto) {
    const business = await this.prisma.business.findUnique({ where: { id: dto.businessId } });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId !== userId) throw new ForbiddenException('No eres dueño de este negocio');

    // Verificar código único
    const existing = await this.prisma.coupon.findUnique({ where: { code: dto.code.toUpperCase() } });
    if (existing) throw new ConflictException(`El código "${dto.code}" ya existe`);

    await this.monetization.assertCanAddCoupon(business);

    const { startDate, endDate, ...rest } = dto;
    return this.prisma.coupon.create({
      data: {
        ...rest,
        code: dto.code.toUpperCase(),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      } as any,
      include: {
        business: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  /** Panel del comerciante: todos los cupones del negocio (el listado público solo muestra ACTIVE). */
  async findForOwner(businessId: string, user: { id: string; role: string }, status?: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    await getOwnedBusiness(this.prisma, businessId, user);
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;
    const where: any = { businessId, ...(status ? { status } : {}) };
    const [data, total] = await Promise.all([
      this.prisma.coupon.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.coupon.count({ where }),
    ]);
    const totalPages = Math.ceil(total / take);
    return { data, meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters?: {
      search?: string;
      type?: string;
      businessId?: string;
      status?: string;
      active?: boolean;
    },
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = {};
    const cityId = await this.cities.cityFilterId();
    if (cityId) where.business = { cityId };

    if (filters?.search) {
      where.id = await textSearch(this.prisma, 'coupons', filters.search);
    }
    if (filters?.type) where.type = filters.type;
    if (filters?.businessId) where.businessId = filters.businessId;
    if (filters?.status) where.status = filters.status;
    else where.status = 'ACTIVE';
    if (filters?.active) {
      const now = new Date();
      where.startDate = { lte: now };
      where.endDate = { gte: now };
    }

    const [coupons, total] = await Promise.all([
      this.prisma.coupon.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          business: { select: { id: true, name: true, slug: true } },
          _count: { select: { usages: true } },
        },
      }),
      this.prisma.coupon.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: coupons,
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findById(id: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
      include: {
        business: { select: { id: true, name: true, slug: true } },
        _count: { select: { usages: true } },
      },
    });

    if (!coupon) throw new NotFoundException('Cupón no encontrado');
    return coupon;
  }

  async findByCode(code: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        business: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!coupon) throw new NotFoundException('Cupón no encontrado');
    return coupon;
  }

  async update(id: string, userId: string, dto: UpdateCouponDto) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
      include: { business: true },
    });
    if (!coupon) throw new NotFoundException('Cupón no encontrado');
    if (coupon.business.userId !== userId) throw new ForbiddenException('No tienes permisos para editar este cupón');

    const data: any = { ...dto };
    if (dto.startDate) data.startDate = new Date(dto.startDate);
    if (dto.endDate) data.endDate = new Date(dto.endDate);

    // Reactivarlo o alargar uno vencido cuenta como poner uno más.
    const isLive = (c: { status: string; endDate: Date }) => c.status === 'ACTIVE' && c.endDate > new Date();
    if (!isLive(coupon) && isLive({ ...coupon, ...data })) await this.monetization.assertCanAddCoupon(coupon.business);

    return this.prisma.coupon.update({
      where: { id },
      data,
      include: {
        business: { select: { id: true, name: true } },
      },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
      include: { business: { select: { userId: true } } },
    });
    if (!coupon) throw new NotFoundException('Cupón no encontrado');
    if (coupon.business.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para eliminar este cupón');
    }

    await this.prisma.coupon.delete({ where: { id } });
    return { message: 'Cupón eliminado correctamente' };
  }

  async redeem(code: string, userId: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        _count: { select: { usages: true } },
      },
    });

    if (!coupon) throw new NotFoundException('Cupón no encontrado');
    if (coupon.status !== 'ACTIVE') throw new BadRequestException('Este cupón no está activo');

    const now = new Date();
    if (now < coupon.startDate) throw new BadRequestException('Este cupón aún no está vigente');
    if (now > coupon.endDate) throw new BadRequestException('Este cupón ha expirado');

    // Verificar uso máximo global
    if (coupon.maxUsage && coupon._count.usages >= coupon.maxUsage) {
      throw new ConflictException('Este cupón ha alcanzado su uso máximo');
    }

    // Verificar uso máximo por usuario
    if (coupon.maxUsagePerUser) {
      const userUsages = await this.prisma.couponUsage.count({
        where: { couponId: coupon.id, userId },
      });
      if (userUsages >= coupon.maxUsagePerUser) {
        throw new ConflictException('Ya has usado este cupón el máximo de veces permitido');
      }
    }

    const usage = await this.prisma.couponUsage.create({
      data: { couponId: coupon.id, userId },
      include: {
        coupon: {
          select: { id: true, title: true, code: true, type: true, discountValue: true },
        },
      },
    });

    // Actualizar contador
    await this.prisma.coupon.update({
      where: { id: coupon.id },
      data: { currentUsage: { increment: 1 } },
    });

    return usage;
  }
}
