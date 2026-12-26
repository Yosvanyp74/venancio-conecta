import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import sharp from 'sharp';
import { PrismaService } from '../../prisma/prisma.service';
import { notEndedWhere } from '../../common/utils/event-time';
import { localizeCategoryName } from '../../common/utils/language';
import { notExpired } from '../../common/utils/not-expired';
import { CitiesService } from '../cities/cities.service';
import { HIDDEN_STATUSES } from '../listings/listing-review';

export const PAGE_TYPES = ['business', 'listing', 'event', 'job', 'category', 'user'] as const;
export type PageType = (typeof PAGE_TYPES)[number];

interface PageData {
  title: string;
  description: string;
  /** Foto principal tal como está en la base. */
  photo: string | null;
  /** Un logo no se recorta. */
  fitWhole?: boolean;
  path: string;
  updatedAt: Date;
  /** Si los buscadores deben mostrarla. */
  index: boolean;
}

const UPLOAD = /^\/uploads\/[a-z]+\/[\w-]+\.(webp|jpe?g|png|gif)$/i;
const IMAGE = { width: 1200, height: 630 };
const BACKGROUND = '#FAF7F0'; // crema de la marca (packages/brand)
const MAX_PER_TYPE = 10_000;

const money = (value: unknown, currency: string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(Number(value)).replace(/\u00a0/g, ' ');

/** Une los datos en una frase corta, como la muestran Google y WhatsApp. */
export function summary(...parts: (string | null | undefined | false)[]): string {
  const text = parts.filter(Boolean).join(' · ').replace(/\s+/g, ' ').trim();
  return text.length <= 200 ? text : `${text.slice(0, 199).replace(/\s+\S*$/, '')}…`;
}

/** Lo que ven Google y WhatsApp de cada página. Solo lee: no suma visitas ni enseña nada oculto. */
@Injectable()
export class SeoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cities: CitiesService,
  ) {}

  async page(type: PageType, id: string) {
    const { photo, fitWhole, updatedAt, ...page } = await this.find(type, id);
    const own = photo && UPLOAD.test(photo);
    return {
      ...page,
      updatedAt,
      // La versión cambia con el contenido: WhatsApp y Google guardan la imagen por su dirección.
      imagePath: own ? `/seo/image/${type}/${encodeURIComponent(id)}?v=${updatedAt.getTime()}` : null,
      imageUrl: !own && photo?.startsWith('https://') ? photo : null,
    };
  }

  /** JPEG apaisado: las fotos se guardan en WebP y vertical, y no todos los programas las muestran así. */
  async image(type: PageType, id: string): Promise<Buffer> {
    const { photo, fitWhole } = await this.find(type, id);
    if (!photo || !UPLOAD.test(photo)) throw new NotFoundException('Sin imagen');
    const file = await fs.readFile(path.join(process.cwd(), photo)).catch(() => null);
    if (!file) throw new NotFoundException('Sin imagen');
    return sharp(file)
      .resize({ ...IMAGE, ...(fitWhole ? { fit: 'contain' as const, background: BACKGROUND } : { fit: 'cover' as const, position: 'attention' }) })
      .flatten({ background: BACKGROUND })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
  }

  /** Direcciones públicas de la ciudad para el mapa del sitio. */
  async sitemap(): Promise<{ path: string; updatedAt: Date }[]> {
    const cityId = await this.cities.cityFilterId();
    const city = cityId ? { cityId } : {};
    const recent = { orderBy: { updatedAt: 'desc' as const }, take: MAX_PER_TYPE };
    const [businesses, listings, events, jobs, categories] = await Promise.all([
      this.prisma.business.findMany({ where: { ...city, status: 'VERIFIED', deletedAt: null }, select: { slug: true, updatedAt: true }, ...recent }),
      this.prisma.listing.findMany({
        where: { ...city, status: 'ACTIVE', deletedAt: null, AND: [notExpired()] },
        select: { id: true, updatedAt: true },
        ...recent,
      }),
      this.prisma.event.findMany({ where: { ...city, status: 'PUBLISHED', ...notEndedWhere() }, select: { id: true, updatedAt: true }, ...recent }),
      this.prisma.job.findMany({
        where: { status: 'ACTIVE', AND: [notExpired(), cityId ? { OR: [{ cityId }, { business: { cityId } }] } : {}] },
        select: { id: true, updatedAt: true },
        ...recent,
      }),
      this.prisma.category.findMany({ where: { isActive: true, isVisible: true }, select: { slug: true, updatedAt: true } }),
    ]);
    return [
      ...businesses.map((b) => ({ path: `/businesses/${b.slug}`, updatedAt: b.updatedAt })),
      ...listings.map((l) => ({ path: `/listings/${l.id}`, updatedAt: l.updatedAt })),
      ...events.map((e) => ({ path: `/events/${e.id}`, updatedAt: e.updatedAt })),
      ...jobs.map((j) => ({ path: `/jobs/${j.id}`, updatedAt: j.updatedAt })),
      ...categories.map((c) => ({ path: `/categories/${c.slug}`, updatedAt: c.updatedAt })),
    ];
  }

  private async find(type: PageType, id: string): Promise<PageData> {
    const page = await this[type](id);
    if (!page) throw new NotFoundException('Página no encontrada');
    return page;
  }

  private async business(id: string): Promise<PageData | null> {
    const b = await this.prisma.business.findFirst({
      where: { OR: [{ slug: id }, { id }], deletedAt: null, status: { notIn: ['REJECTED', 'SUSPENDED'] } },
      select: { name: true, slug: true, description: true, address: true, city: true, logo: true, coverImage: true, status: true, updatedAt: true },
    });
    return b && {
      title: b.name,
      description: summary(`${b.address}, ${b.city}`, b.description),
      photo: b.coverImage || b.logo,
      fitWhole: !b.coverImage,
      path: `/businesses/${b.slug}`,
      updatedAt: b.updatedAt,
      index: b.status === 'VERIFIED',
    };
  }

  private async listing(id: string): Promise<PageData | null> {
    const l = await this.prisma.listing.findFirst({
      where: { id, deletedAt: null, status: { notIn: HIDDEN_STATUSES } },
      select: {
        title: true, description: true, price: true, currency: true, neighborhood: true, city: true, status: true, expiresAt: true, updatedAt: true,
        images: { orderBy: { order: 'asc' }, take: 1, select: { url: true } },
      },
    });
    return l && {
      title: l.title,
      description: summary(Number(l.price) > 0 && money(l.price, l.currency), l.neighborhood || l.city, l.description),
      photo: l.images[0]?.url ?? null,
      path: `/listings/${id}`,
      updatedAt: l.updatedAt,
      index: l.status === 'ACTIVE' && (!l.expiresAt || l.expiresAt > new Date()),
    };
  }

  private async event(id: string): Promise<PageData | null> {
    const e = await this.prisma.event.findFirst({
      where: { id, status: { not: 'DRAFT' } },
      select: { title: true, description: true, coverImage: true, images: true, location: true, startDate: true, timezone: true, status: true, updatedAt: true },
    });
    if (!e) return null;
    const when = new Intl.DateTimeFormat('pt-BR', {
      timeZone: e.timezone, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(e.startDate);
    return {
      title: e.title,
      description: summary(e.status === 'CANCELLED' && 'Cancelado', when, e.location, e.description),
      photo: e.coverImage || e.images[0] || null,
      path: `/events/${id}`,
      updatedAt: e.updatedAt,
      index: e.status !== 'CANCELLED',
    };
  }

  private async job(id: string): Promise<PageData | null> {
    const j = await this.prisma.job.findFirst({
      where: { id },
      select: {
        title: true, description: true, location: true, status: true, expiresAt: true, updatedAt: true,
        business: { select: { name: true, logo: true, deletedAt: true } },
      },
    });
    return j && !j.business?.deletedAt
      ? {
          title: j.title,
          description: summary(j.business?.name, j.location, j.description),
          photo: j.business?.logo ?? null,
          fitWhole: true,
          path: `/jobs/${id}`,
          updatedAt: j.updatedAt,
          index: j.status === 'ACTIVE' && (!j.expiresAt || j.expiresAt > new Date()),
        }
      : null;
  }

  private async category(slug: string): Promise<PageData | null> {
    const c = await this.prisma.category.findFirst({ where: { slug, isActive: true, isVisible: true } });
    return c && {
      title: localizeCategoryName(c, 'pt') ?? slug,
      description: '',
      photo: null,
      path: `/categories/${c.slug}`,
      updatedAt: c.updatedAt,
      index: true,
    };
  }

  /** El nombre se ve al compartir el perfil, pero los buscadores no muestran a las personas. */
  private async user(id: string): Promise<PageData | null> {
    const u = await this.prisma.user.findFirst({
      where: { id, deletedAt: null, status: 'ACTIVE' },
      select: { firstName: true, lastName: true, avatar: true, updatedAt: true },
    });
    return u && {
      title: [u.firstName, u.lastName].filter(Boolean).join(' '),
      description: '',
      photo: u.avatar,
      fitWhole: true,
      path: `/users/${id}`,
      updatedAt: u.updatedAt,
      index: false,
    };
  }
}
