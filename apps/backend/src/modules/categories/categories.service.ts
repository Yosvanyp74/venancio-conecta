import { notExpired } from '../../common/utils/not-expired';
import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import type { Category } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CATEGORIES_CACHE_TTL } from '../../common/constants';
import { CitiesService } from '../cities/cities.service';
import { withDescendants } from '../../common/utils/category-tree';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
import { localizeCategory, localizeCategoryList, SupportedLanguage } from '../../common/utils/language';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
  ) {}

  // ──────────────────────────────────────────
  // CREAR CATEGORÍA
  // ──────────────────────────────────────────
  async create(dto: CreateCategoryDto) {
    // Verificar slug único
    const existing = await this.prisma.category.findUnique({
      where: { slug: dto.slug },
    });

    if (existing) {
      throw new ConflictException(`Ya existe una categoría con el slug "${dto.slug}"`);
    }

    // Determinar nivel según padre
    let level = 0;
    if (dto.parentId) {
      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException('Categoría padre no encontrada');
      }
      level = parent.level + 1;
    }

    const category = await this.prisma.category.create({
      data: {
        ...dto,
        level,
      },
      include: {
        parent: { select: { id: true, nameEs: true, namePt: true, slug: true } },
      },
    });

    // Invalidar cache
    await this.invalidateCache();

    return localizeCategory(category, 'pt');
  }

  // ──────────────────────────────────────────
  // LISTAR TODAS (PLANO)
  // ──────────────────────────────────────────
  async findAll(includeInactive = false, language: SupportedLanguage) {
    const cacheKey = includeInactive
      ? 'categories:all:admin'
      : 'categories:all';

    // Intentar cache
    const cached = await this.redisService.get<string>(cacheKey);
    if (cached) {
      return localizeCategoryList(await this.withListingCounts(JSON.parse(cached) as Category[]), language);
    }

    const where: any = {};
    if (!includeInactive) {
      where.isActive = true;
      where.isVisible = true;
    }

    const categories = await this.prisma.category.findMany({
      where,
      orderBy: [{ level: 'asc' }, { order: 'asc' }, { nameEs: 'asc' }],
      include: {
        parent: { select: { id: true, nameEs: true, namePt: true, slug: true } },
        _count: { select: { children: true, listings: true } },
      },
    });

    // Cachear
    await this.redisService.set(
      cacheKey,
      JSON.stringify(categories),
      CATEGORIES_CACHE_TTL,
    );

    return localizeCategoryList(await this.withListingCounts(categories), language);
  }

  /**
   * Anuncios activos de cada categoría sumando los de sus subcategorías, en la ciudad de la petición.
   * Se cuenta siempre al momento: el resto de la categoría sí viene de la caché.
   */
  private async withListingCounts<T extends { id: string; parentId: string | null }>(categories: T[]) {
    const cityId = await this.cities.cityFilterId();
    const groups = await this.prisma.listing.groupBy({
      by: ['categoryId'],
      where: { deletedAt: null, status: 'ACTIVE', ...notExpired(), ...(cityId ? { cityId } : {}) },
      _count: { _all: true },
    });
    const own = new Map(groups.map((g) => [g.categoryId, g._count._all]));
    return categories.map((c) => ({
      ...c,
      listingsCount: withDescendants(categories, c.id).reduce((sum, id) => sum + (own.get(id) ?? 0), 0),
    }));
  }

  // ──────────────────────────────────────────
  // OBTENER ÁRBOL JERÁRQUICO
  // ──────────────────────────────────────────
  async findTree(language: SupportedLanguage) {
    const cacheKey = 'categories:tree';
    const cached = await this.redisService.get<string>(cacheKey);
    if (cached) {
      return localizeCategoryList(JSON.parse(cached), language);
    }

    const categories = await this.prisma.category.findMany({
      where: {
        isActive: true,
        isVisible: true,
        parentId: null, // Solo raíces
      },
      orderBy: [{ order: 'asc' }, { nameEs: 'asc' }],
      include: {
        children: {
          where: { isActive: true, isVisible: true },
          orderBy: [{ order: 'asc' }, { nameEs: 'asc' }],
          include: {
            children: {
              where: { isActive: true, isVisible: true },
              orderBy: [{ order: 'asc' }, { nameEs: 'asc' }],
              include: {
                _count: { select: { listings: true } },
              },
            },
            _count: { select: { listings: true } },
          },
        },
        _count: { select: { listings: true } },
      },
    });

    await this.redisService.set(
      cacheKey,
      JSON.stringify(categories),
      CATEGORIES_CACHE_TTL,
    );

    return localizeCategoryList(categories, language);
  }

  // ──────────────────────────────────────────
  // OBTENER POR ID
  // ──────────────────────────────────────────
  async findById(id: string, language: SupportedLanguage) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, nameEs: true, namePt: true, slug: true } },
        children: {
          where: { isActive: true },
          orderBy: [{ order: 'asc' }, { nameEs: 'asc' }],
          select: {
            id: true,
            nameEs: true,
            namePt: true,
            slug: true,
            icon: true,
            image: true,
            color: true,
            listingsCount: true,
          },
        },
        _count: { select: { listings: true, children: true } },
      },
    });

    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    return localizeCategory(category, language);
  }

  // ──────────────────────────────────────────
  // OBTENER POR SLUG
  // ──────────────────────────────────────────
  async findBySlug(slug: string, language: SupportedLanguage) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        parent: { select: { id: true, nameEs: true, namePt: true, slug: true } },
        children: {
          where: { isActive: true, isVisible: true },
          orderBy: [{ order: 'asc' }, { nameEs: 'asc' }],
          select: {
            id: true,
            nameEs: true,
            namePt: true,
            slug: true,
            icon: true,
            image: true,
            color: true,
            listingsCount: true,
          },
        },
        _count: { select: { listings: true, children: true } },
      },
    });

    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    return localizeCategory(category, language);
  }

  // ──────────────────────────────────────────
  // ACTUALIZAR
  // ──────────────────────────────────────────
  async update(id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    // Verificar slug único si se cambia
    if (dto.slug && dto.slug !== category.slug) {
      const existing = await this.prisma.category.findUnique({
        where: { slug: dto.slug },
      });
      if (existing) {
        throw new ConflictException(`Ya existe una categoría con el slug "${dto.slug}"`);
      }
    }

    // Determinar nivel si se cambia parentId
    let level = category.level;
    if (dto.parentId !== undefined && dto.parentId !== category.parentId) {
      if (dto.parentId === null) {
        level = 0;
      } else {
        const parent = await this.prisma.category.findUnique({
          where: { id: dto.parentId },
        });
        if (!parent) {
          throw new NotFoundException('Categoría padre no encontrada');
        }
        // Evitar ciclos
        if (parent.id === id) {
          throw new ConflictException('Una categoría no puede ser padre de sí misma');
        }
        level = parent.level + 1;
      }
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: { ...dto, level },
      include: {
        parent: { select: { id: true, nameEs: true, namePt: true, slug: true } },
      },
    });

    await this.invalidateCache();

    return localizeCategory(updated, 'pt');
  }

  // ──────────────────────────────────────────
  // ELIMINAR
  // ──────────────────────────────────────────
  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { children: true, listings: true } } },
    });

    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }

    if (category._count.children > 0) {
      throw new ConflictException(
        'No se puede eliminar una categoría con subcategorías. Elimina primero las subcategorías.',
      );
    }

    if (category._count.listings > 0) {
      throw new ConflictException(
        'No se puede eliminar una categoría con listings asociados.',
      );
    }

    await this.prisma.category.delete({ where: { id } });

    await this.invalidateCache();

    return { message: 'Categoría eliminada correctamente' };
  }

  // ──────────────────────────────────────────
  // HELPER: INVALIDAR CACHE
  // ──────────────────────────────────────────
  private async invalidateCache() {
    await this.redisService.delPattern('categories:*');
  }
}
