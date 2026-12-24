import { pinnedPage } from '../../common/utils/pinned-page';
import { BannersService } from './banners.service';
import { HighlightsService } from './highlights.service';
import { FeatureState, withDefaults } from './monetization.config';

const NOW = new Date('2027-03-10T15:00:00Z');
const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);
const monetization = (state: FeatureState) =>
  ({ getSettings: async () => withDefaults({ features: { highlights: state, banners: state }, testUserIds: ['tester'] }) }) as any;

describe('pinnedPage', () => {
  const all = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  // Entiende los filtros que arma `pinnedPage`.
  const matching = (where: any) => {
    const id = where.AND?.[1].id;
    return all.filter((x) => (id?.in ? id.in.includes(x) : id?.notIn ? !id.notIn.includes(x) : true));
  };
  const page = (skip: number, take: number, pinnedIds: string[]) =>
    pinnedPage({
      pinnedIds,
      where: {},
      skip,
      take,
      count: async (w) => matching(w).length,
      find: async (w, s, n) => matching(w).slice(s, s + n),
    });

  it('pone los destacados delante sin repetir ni perder nada entre páginas', async () => {
    const pages = [await page(0, 3, ['e', 'c']), await page(3, 3, ['e', 'c']), await page(6, 3, ['e', 'c'])];
    expect(pages).toEqual([['c', 'e', 'a'], ['b', 'd', 'f'], ['g']]);
  });
  it('sigue bien si los destacados llenan más de una página', async () => {
    const pages = await Promise.all([0, 2, 4, 6].map((skip) => page(skip, 2, ['b', 'd', 'g'])));
    expect(pages).toEqual([['b', 'd'], ['g', 'a'], ['c', 'e'], ['f']]);
  });
  it('sin destacados no cambia nada', async () => expect(await page(2, 2, [])).toEqual(['c', 'd']));
});

describe('HighlightsService', () => {
  function setup(state: FeatureState, rows: object[] = []) {
    const prisma: any = {
      highlight: { findMany: jest.fn().mockResolvedValue(rows), findFirst: jest.fn().mockResolvedValue(null), create: jest.fn() },
      listing: { findFirst: jest.fn().mockResolvedValue({ title: 'Bici', user: { id: 'tester', language: 'es' }, cityRef: null }), updateMany: jest.fn() },
      activityLog: { create: jest.fn() },
      $transaction: jest.fn().mockImplementation((ops) => Promise.all(ops)),
    };
    const notifications: any = { create: jest.fn() };
    return { prisma, notifications, service: new HighlightsService(prisma, monetization(state), notifications, {} as any) };
  }

  it('apagado ni siquiera consulta la tabla', async () => {
    const { prisma, service } = setup('off');
    expect((await service.active('listing', 'tester')).size).toBe(0);
    expect(prisma.highlight.findMany).not.toHaveBeenCalled();
  });
  it('en prueba solo lo ven las cuentas elegidas', async () => {
    const { service } = setup('test', [{ listingId: 'l1', jobId: null, startsAt: day(-1), endsAt: day(6) }]);
    expect((await service.active('listing', 'tester', NOW)).size).toBe(1);
    expect((await service.active('listing', 'otra', NOW)).size).toBe(0);
    expect((await service.active('listing', null, NOW)).size).toBe(0);
  });
  it('gratis lo ve todo el mundo, sin precios ni botón para contratar', async () => {
    const { prisma, service } = setup('free', [{ listingId: null, jobId: 'j1', startsAt: day(-1), endsAt: new Date(Date.now() + 86_400_000) }]);
    expect((await service.active('job', null, NOW)).size).toBe(1);
    expect(await service.options('tester')).toEqual({ enabled: false });

    prisma.business = { findFirst: jest.fn().mockResolvedValue({ id: 'b1', userId: 'u1' }), findUnique: jest.fn().mockResolvedValue({ id: 'b1', userId: 'u1' }) };
    prisma.job = { findMany: jest.fn().mockResolvedValue([]) };
    (service as any).banners = { forBusiness: async () => [] };
    expect(await service.forBusiness('b1', { id: 'u1', role: 'USER' })).toEqual({ enabled: false });
    (service as any).banners = { forBusiness: async () => [{ id: 'b' }] };
    expect(await service.forBusiness('b1', { id: 'u1', role: 'USER' })).toMatchObject({ enabled: true, highlights: null, banners: { prices: null, items: [{ id: 'b' }] } });
  });
  it('una prórroga alarga la fecha; lo que aún no empezó no cuenta', async () => {
    const { service } = setup('on', [
      { listingId: 'l1', jobId: null, startsAt: day(-1), endsAt: day(6) },
      { listingId: 'l1', jobId: null, startsAt: day(6), endsAt: day(13) },
      { listingId: 'l2', jobId: null, startsAt: day(2), endsAt: day(20) },
    ]);
    expect([...(await service.active('listing', null, NOW))]).toEqual([['l1', day(13)]]);
  });
  it('alarga desde donde acaba lo que ya tenía y no deja caducar el anuncio', async () => {
    const { prisma, notifications, service } = setup('test');
    const end = new Date(Date.now() + 3 * 86_400_000);
    prisma.highlight.findFirst.mockResolvedValue({ endsAt: end });
    await service.create({ listingId: 'l1', days: 7 }, 'admin', 'es');
    const until = new Date(end.getTime() + 7 * 86_400_000);
    expect(prisma.highlight.create.mock.calls[0][0].data).toMatchObject({ startsAt: end, endsAt: until });
    expect(prisma.listing.updateMany.mock.calls[0][0].data.expiresAt).toEqual(until);
    expect(notifications.create.mock.calls[0][0]).toMatchObject({ userId: 'tester', title: 'Tu anuncio está destacado' });
  });
  it('apagado, la administración puede prepararlos sin avisar a nadie', async () => {
    const { notifications, service } = setup('off');
    await service.create({ listingId: 'l1', days: 7 }, 'admin');
    expect(notifications.create).not.toHaveBeenCalled();
  });
  it('pide exactamente un destino', async () => {
    const { service } = setup('on');
    await expect(service.create({ days: 7 }, 'admin')).rejects.toThrow();
    await expect(service.create({ listingId: 'a', jobId: 'b', days: 7 }, 'admin')).rejects.toThrow();
  });
});

describe('BannersService', () => {
  function setup(state: FeatureState) {
    const prisma: any = {
      banner: { findMany: jest.fn().mockResolvedValue([{ id: 'b1' }]), updateMany: jest.fn(), create: jest.fn() },
      city: { findUnique: jest.fn().mockResolvedValue({ id: 'c1', timezone: 'America/Sao_Paulo' }) },
    };
    const set = jest.fn().mockResolvedValue('OK');
    const service = new BannersService(prisma, { getClient: () => ({ set }) } as any, { cityFilterId: async () => 'c1' } as any, monetization(state));
    return { prisma, set, service };
  }
  const dto = { title: 'Oferta', image: '/uploads/banners/a.webp', placement: 'HOME' as const, cityId: 'c1', firstDay: '2027-03-10', lastDay: '2027-03-16', isActive: true };

  it('apagado no da ninguno', async () => {
    const { prisma, service } = setup('off');
    expect(await service.pick('HOME', 'tester')).toBeNull();
    expect(prisma.banner.findMany).not.toHaveBeenCalled();
  });
  it('encendido da uno', async () => expect(await setup('on').service.pick('HOME')).toEqual({ id: 'b1' }));
  it('no cuenta dos veces a la misma persona seguida', async () => {
    const { prisma, set, service } = setup('on');
    await service.track('b1', 'view', 'ip');
    set.mockResolvedValue(null);
    await service.track('b1', 'view', 'ip');
    expect(prisma.banner.updateMany).toHaveBeenCalledTimes(1);
  });
  it('los días van enteros en la hora de la ciudad', async () => {
    const { prisma, service } = setup('on');
    await service.create(dto);
    expect(prisma.banner.create.mock.calls[0][0].data).toMatchObject({
      startDate: new Date('2027-03-10T03:00:00Z'), endDate: new Date('2027-03-17T02:59:59Z'), targetCities: ['c1'], link: null,
    });
    await expect(service.create({ ...dto, lastDay: '2027-03-09' })).rejects.toThrow();
  });
});
