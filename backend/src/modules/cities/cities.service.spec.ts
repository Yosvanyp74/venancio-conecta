import { ConflictException, NotFoundException } from '@nestjs/common';
import { CityContextMiddleware } from '../../common/city/city-context';
import { CitiesService } from './cities.service';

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
