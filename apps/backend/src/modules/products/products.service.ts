import { ProductBrowseQueryDto } from './dto/product-browse-query.dto';
import { openStatus } from '../../common/utils/opening-hours';
import { StorefrontQueryDto } from './dto/storefront-query.dto';
import { businessTextSearch, textSearch } from '../../common/utils/text-search';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { CitiesService } from '../cities/cities.service';
import { MonetizationService } from '../monetization/monetization.service';
import { AdjustStockDto, CreateProductDto, UpdateProductDto } from './dto';

type AuthUser = { id: string; role: string };

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly monetization: MonetizationService,
    private readonly cities: CitiesService,
  ) {}

  /** Shopping mezcla productos comprables, no escaparates ni negocios sin aprobar. */
  async browse(query: ProductBrowseQueryDto) {
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
      throw new BadRequestException('El precio mínimo no puede superar el máximo');
    }
    const page = query.page ?? 1;
    const take = query.limit ?? 12;
    const cityId = await this.cities.cityFilterId();
    const where: Prisma.ProductWhereInput = {
      deletedAt: null, isActive: true,
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.onSale ? { compareAtPrice: { gt: this.prisma.product.fields.price } } : {}),
      OR: [{ trackStock: false }, { stock: { gt: 0 } }],
      business: { deletedAt: null, status: 'VERIFIED', acceptsOrders: true,
        ...(cityId ? { cityId } : {}) },
      ...(query.minPrice !== undefined || query.maxPrice !== undefined ? {
        price: { ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}), ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}) },
      } : {}),
    };
    if (query.search?.trim()) where.id = await textSearch(this.prisma, 'products', query.search.trim());
    const orderBy: Prisma.ProductOrderByWithRelationInput[] = query.sort === 'priceAsc' ? [{ price: 'asc' }, { id: 'asc' }]
      : query.sort === 'priceDesc' ? [{ price: 'desc' }, { id: 'asc' }] : [{ createdAt: 'desc' }, { id: 'asc' }];
    const [data, total] = await Promise.all([
      this.prisma.product.findMany({ where, skip: (page - 1) * take, take, orderBy,
        include: { business: { select: { id: true, name: true, slug: true, logo: true, acceptsOrders: true } } } }),
      this.prisma.product.count({ where }),
    ]);
    return this.paginate(data, total, page, take);
  }

  /** Escaparates públicos: un negocio aprobado de la ciudad con sus productos visibles. */
  async findStorefronts(query: StorefrontQueryDto) {
    const page = query.page ?? 1;
    const take = query.limit ?? 6;
    const cityId = await this.cities.cityFilterId();
    const available: Prisma.ProductWhereInput = { deletedAt: null, isActive: true, OR: [{ trackStock: false }, { stock: { gt: 0 } }] };
    const where: Prisma.BusinessWhereInput = {
      deletedAt: null, status: 'VERIFIED', acceptsOrders: true,
      ...(cityId ? { cityId } : {}),
      ...(query.type ? { businessType: query.type } : {}),
      products: { some: available },
    };
    if (query.search?.trim()) where.id = await businessTextSearch(this.prisma, query.search.trim());
    const [rows, total] = await Promise.all([
      this.prisma.business.findMany({
        where, skip: (page - 1) * take, take, orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true, name: true, slug: true, businessType: true, logo: true, coverImage: true,
          city: true, state: true, averageRating: true, totalReviews: true,
          acceptsOrders: true, hasPickup: true, hasDelivery: true, deliveryFee: true, preparationMinutes: true,
          openingHours: true, cityRef: { select: { timezone: true } },
          products: { where: { deletedAt: null, isActive: true }, take: 8, orderBy: [{ order: 'asc' }, { name: 'asc' }, { id: 'asc' }] },
        },
      }),
      this.prisma.business.count({ where }),
    ]);
    return this.paginate(rows.map(({ products, openingHours, cityRef, ...business }) => ({
      business: { ...business, openStatus: openStatus(openingHours, cityRef?.timezone) },
      products,
    })), total, page, take);
  }

  /** Catálogo público de un negocio: solo productos activos de negocios que aceptan pedidos. */
  async findPublic(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters: { businessId?: string; section?: string; search?: string; featured?: boolean; onSale?: boolean },
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      isActive: true,
      business: { deletedAt: null, status: { notIn: ['SUSPENDED', 'REJECTED'] } },
    };
    if (filters.businessId) where.businessId = filters.businessId;
    if (filters.section) where.section = filters.section;
    if (filters.featured) where.isFeatured = true;
    if (filters.onSale) {
      // Rebajas de la portada: solo de la ciudad, de negocios aprobados y con existencias.
      const cityId = await this.cities.cityFilterId();
      where.compareAtPrice = { gt: this.prisma.product.fields.price };
      where.OR = [{ trackStock: false }, { stock: { gt: 0 } }];
      where.business = { deletedAt: null, status: 'VERIFIED', ...(cityId ? { cityId } : {}) };
    }
    if (filters.search) {
      where.id = await textSearch(this.prisma, 'products', filters.search);
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take,
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }, { name: 'asc' }],
        include: { business: { select: { id: true, name: true, slug: true, logo: true, acceptsOrders: true } } },
      }),
      this.prisma.product.count({ where }),
    ]);
    return this.paginate(data, total, page, take);
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null, isActive: true },
      include: {
        business: {
          select: {
            id: true, name: true, slug: true, logo: true, acceptsOrders: true,
            hasDelivery: true, hasPickup: true, deliveryFee: true, minOrderValue: true,
          },
        },
      },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  /** Catálogo completo para el panel del comerciante (incluye inactivos y agotados). */
  async findForOwner(businessId: string, user: AuthUser, search?: string) {
    await getOwnedBusiness(this.prisma, businessId, user);
    return this.prisma.product.findMany({
      where: {
        businessId,
        deletedAt: null,
        ...(search ? { id: await textSearch(this.prisma, 'products', search) } : {}),
      },
      orderBy: [{ section: 'asc' }, { order: 'asc' }, { name: 'asc' }],
    });
  }

  async create(dto: CreateProductDto, user: AuthUser) {
    const business = await getOwnedBusiness(this.prisma, dto.businessId, user);
    this.assertPrices(dto.price, dto.compareAtPrice);
    if (dto.isActive !== false) await this.monetization.assertCanAddProduct(business);
    return this.prisma.product.create({ data: { ...dto, images: dto.images ?? [] } });
  }

  async update(id: string, dto: UpdateProductDto, user: AuthUser) {
    const { business, ...product } = await this.getOwnedProduct(id, user);
    if (dto.isActive && !product.isActive) await this.monetization.assertCanAddProduct(business);
    this.assertPrices(dto.price ?? Number(product.price), dto.compareAtPrice);
    return this.prisma.product.update({ where: { id }, data: dto });
  }

  async adjustStock(id: string, dto: AdjustStockDto, user: AuthUser) {
    const product = await this.getOwnedProduct(id, user);
    if (product.stock + dto.delta < 0) throw new BadRequestException('El stock no puede quedar negativo');
    return this.prisma.product.update({ where: { id }, data: { stock: { increment: dto.delta } } });
  }

  async remove(id: string, user: AuthUser) {
    await this.getOwnedProduct(id, user);
    // Borrado lógico: los pedidos antiguos conservan su copia del nombre y precio.
    await this.prisma.product.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    return { message: 'Producto eliminado' };
  }

  private async getOwnedProduct(id: string, user: AuthUser) {
    const product = await this.prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!product) throw new NotFoundException('Producto no encontrado');
    const business = await getOwnedBusiness(this.prisma, product.businessId, user);
    return { ...product, business };
  }

  private assertPrices(price: number, compareAtPrice?: number) {
    if (compareAtPrice !== undefined && compareAtPrice !== null && compareAtPrice <= price) {
      throw new BadRequestException('El precio anterior debe ser mayor que el precio actual');
    }
  }

  private paginate<T>(data: T[], total: number, page: number, take: number): PaginatedResult<T> {
    const totalPages = Math.ceil(total / take);
    return { data, meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
  }
}
