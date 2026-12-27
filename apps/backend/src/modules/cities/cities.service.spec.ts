import { ConflictException, NotFoundException } from '@nestjs/common';
import { CityContextMiddleware } from '../../common/city/city-context';
import { CitiesService } from './cities.service';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateCityDto } from './dto';
import { cityHeroGeometry } from '../../../../../packages/brand/cityHero';

const city = (over: Record<string, unknown> = {}) => ({
  id: 'city-va',
  slug: 'venancio-aires',
  name: 'Venâncio Aires',
  isActive: true,
  isDefault: true,
  createdAt: new Date(),
  ...over,
});

/** Ejecuta `fn` dentro del contexto de una petición con la cabecera X-City dada. */
function withCityHeader<T>(header: string | undefined, fn: () => Promise<T>): Promise<T> {
  let result!: Promise<T>;
  new CityContextMiddleware().use({ headers: header === undefined ? {} : { 'x-city': header } } as never, {} as never, () => {
    result = fn();
  });
  return result;
}

describe('CitiesService', () => {
  let prisma: {
    city: { findUnique: jest.Mock; findFirst: jest.Mock; findMany: jest.Mock; create: jest.Mock; update: jest.Mock; updateMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let service: CitiesService;

  beforeEach(() => {
    prisma = {
      city: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((cb: (tx: typeof prisma) => unknown) => cb(prisma));
    service = new CitiesService(prisma as never);
  });

  describe('city filter from the X-City header', () => {
    it('does not filter when the header is missing', async () => {
      await expect(withCityHeader(undefined, () => service.cityFilterId())).resolves.toBeUndefined();
      expect(prisma.city.findUnique).not.toHaveBeenCalled();
    });

    it('returns the city id for a known active slug', async () => {
      prisma.city.findUnique.mockResolvedValue(city());
      await expect(withCityHeader('venancio-aires', () => service.cityFilterId())).resolves.toBe('city-va');
    });

    it('returns an impossible id for an unknown slug so cities are never mixed', async () => {
      prisma.city.findUnique.mockResolvedValue(null);
      await expect(withCityHeader('nowhere', () => service.cityFilterId())).resolves.toBe('__unknown_city__');
    });

    it('treats inactive cities as unknown', async () => {
      prisma.city.findUnique.mockResolvedValue(city({ isActive: false }));
      await expect(withCityHeader('venancio-aires', () => service.cityFilterId())).resolves.toBe('__unknown_city__');
    });

    it('ignores malformed headers', async () => {
      await expect(withCityHeader('Not A Slug!!', () => service.cityFilterId())).resolves.toBeUndefined();
      await expect(withCityHeader('x', () => service.cityFilterId())).resolves.toBeUndefined();
    });

    it('is case-insensitive', async () => {
      prisma.city.findUnique.mockResolvedValue(city());
      await withCityHeader('Venancio-Aires', () => service.cityFilterId());
      expect(prisma.city.findUnique).toHaveBeenCalledWith({ where: { slug: 'venancio-aires' } });
    });
  });

  describe('city assigned on create', () => {
    it('uses the requested city', async () => {
      prisma.city.findUnique.mockResolvedValue(city({ id: 'city-sc', slug: 'santa-cruz' }));
      await expect(withCityHeader('santa-cruz', () => service.cityIdForCreate())).resolves.toBe('city-sc');
    });

    it('falls back to the default city, then to the oldest active one', async () => {
      prisma.city.findFirst.mockResolvedValueOnce(city());
      await expect(withCityHeader(undefined, () => service.cityIdForCreate())).resolves.toBe('city-va');

      service = new CitiesService(prisma as never);
      prisma.city.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(city({ id: 'oldest' }));
      await expect(withCityHeader(undefined, () => service.cityIdForCreate())).resolves.toBe('oldest');
    });

    it('is undefined when there are no cities at all', async () => {
      prisma.city.findFirst.mockResolvedValue(null);
      await expect(withCityHeader(undefined, () => service.cityIdForCreate())).resolves.toBeUndefined();
    });
  });

  describe('cache', () => {
    afterEach(() => jest.useRealTimers());

    it('serves repeated lookups from memory for 60 s', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-20T12:00:00Z'));
      prisma.city.findUnique.mockResolvedValue(city());

      await service.findBySlugCached('venancio-aires');
      await service.findBySlugCached('venancio-aires');
      expect(prisma.city.findUnique).toHaveBeenCalledTimes(1);

      jest.setSystemTime(new Date('2026-12-20T12:01:01Z'));
      await service.findBySlugCached('venancio-aires');
      expect(prisma.city.findUnique).toHaveBeenCalledTimes(2);
    });

    it('is invalidated when a city is updated', async () => {
      prisma.city.findUnique.mockResolvedValue(city());
      prisma.city.update.mockResolvedValue(city({ name: 'Nuevo' }));

      await service.findBySlugCached('venancio-aires');
      await service.update('city-va', { name: 'Nuevo' } as never);
      await service.findBySlugCached('venancio-aires');

      // 1 lectura inicial + 1 en update() + 1 tras invalidar
      expect(prisma.city.findUnique).toHaveBeenCalledTimes(3);
    });
  });

  describe('admin operations', () => {
    it('rejects duplicate slugs on create and update', async () => {
      prisma.city.findUnique.mockResolvedValue(city());
      await expect(service.create({ slug: 'venancio-aires' } as never)).rejects.toThrow(ConflictException);

      prisma.city.findUnique
        .mockResolvedValueOnce(city({ id: 'other', slug: 'other' }))
        .mockResolvedValueOnce(city());
      await expect(service.update('other', { slug: 'venancio-aires' } as never)).rejects.toThrow(ConflictException);
    });

    it('keeps a single default city', async () => {
      prisma.city.findUnique.mockResolvedValue(null);
      prisma.city.create.mockResolvedValue(city({ id: 'new' }));
      await service.create({ slug: 'new-city', isDefault: true } as never);
      expect(prisma.city.updateMany).toHaveBeenCalledWith({ data: { isDefault: false } });

      prisma.city.findUnique.mockResolvedValue(city({ id: 'x', slug: 'x' }));
      await service.update('x', { isDefault: true } as never);
      expect(prisma.city.updateMany).toHaveBeenCalledWith({ where: { id: { not: 'x' } }, data: { isDefault: false } });
    });

    it('404s when updating or reading an unknown city', async () => {
      prisma.city.findUnique.mockResolvedValue(null);
      await expect(service.update('nope', {} as never)).rejects.toThrow(NotFoundException);
      await expect(service.findBySlug('nope')).rejects.toThrow(NotFoundException);
    });
  });
});


describe('City hero configuration', () => {
  it('accepts a photo with independent desktop and mobile framing and allows removing it', async () => {
    expect(await validate(plainToInstance(UpdateCityDto, {
      heroImage: '/uploads/cities/sample.webp', heroDesktopX: 10, heroDesktopY: 80, heroMobileX: 60, heroMobileY: 90,
    }))).toHaveLength(0);
    expect(await validate(plainToInstance(UpdateCityDto, { heroImage: null }))).toHaveLength(0);
  });
  it.each([-1, 101, 4.5, null, '50'])('rejects invalid framing %p', async value => {
    const errors = await validate(plainToInstance(UpdateCityDto, { heroMobileY: value }));
    expect(errors.some(error => error.property === 'heroMobileY')).toBe(true);
  });
  it.each(['javascript:alert(1)', '/uploads/cities/../../secret.webp', '/uploads/listings/a.webp'])('rejects an image outside city uploads: %s', async heroImage => {
    expect(await validate(plainToInstance(UpdateCityDto, { heroImage }))).not.toHaveLength(0);
  });
  it.each([0, 301, 1.5, null])('rejects invalid zoom %p', async heroMobileZoom => {
    expect(await validate(plainToInstance(UpdateCityDto, { heroMobileZoom }))).not.toHaveLength(0);
  });
  it('accepts independent zoom for mobile and desktop', async () => {
    expect(await validate(plainToInstance(UpdateCityDto, { heroDesktopZoom: 50, heroMobileZoom: 180 }))).toHaveLength(0);
  });
  it('keeps the saved framing scoped to each city without inheriting another photo', async () => {
    const first = city({ heroImage: '/uploads/cities/first.webp', heroDesktopY: 80, heroMobileY: 20 });
    const second = city({ id: 'other', slug: 'other-city', heroImage: null });
    const prisma = { city: { findUnique: jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second) } };
    const service = new CitiesService(prisma as never);
    expect((await service.findBySlug('venancio-aires')).heroImage).toBe('/uploads/cities/first.webp');
    expect((await service.findBySlug('other-city')).heroImage).toBeNull();
  });
});


describe('Hero framing geometry', () => {
  it('enables horizontal pan after zooming without changing the aspect ratio', () => {
    const base = cityHeroGeometry(800, 1200, 400, 200, {}, 'mobile');
    expect(base.canMoveX).toBe(false);
    const zoom = { heroMobileZoom: 150, heroMobileX: 0 };
    const left = cityHeroGeometry(800, 1200, 400, 200, zoom, 'mobile');
    const right = cityHeroGeometry(800, 1200, 400, 200, { ...zoom, heroMobileX: 100 }, 'mobile');
    expect(left.canMoveX).toBe(true);
    expect(left.left).toBeCloseTo(0);
    expect(right.left + right.width).toBe(400);
    expect(left.width / left.height).toBeCloseTo(800 / 1200);
  });
  it('zooming out reveals the complete image, with no inherited clipping', () => {
    const base = cityHeroGeometry(800, 1200, 400, 200, {}, 'desktop');
    const fit = cityHeroGeometry(800, 1200, 400, 200, { heroDesktopZoom: base.fitZoom }, 'desktop');
    expect(fit.width).toBeLessThanOrEqual(400);
    expect(fit.height).toBeLessThanOrEqual(200);
    expect(fit.top).toBeGreaterThanOrEqual(0);
    expect(fit.left).toBeGreaterThanOrEqual(0);
  });
});
