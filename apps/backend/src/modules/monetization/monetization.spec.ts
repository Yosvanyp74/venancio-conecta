import { activeLimits, DEFAULT_MONETIZATION, isValidCnpj, StoredMonetization, withDefaults } from './monetization.config';
import { MonetizationService } from './monetization.service';
import { PlanWatchService } from './plan-watch.service';

const NOW = new Date('2027-03-10T15:00:00Z'); // 12:00 en São Paulo
const company = { legalName: 'Empresa Teste', cnpj: '11222333000181', address: 'Rua 1', email: 'a@b.com' };
const settings = (extra: StoredMonetization = {}) => withDefaults({ ...extra });
const business = (extra: object = {}) =>
  ({ id: 'b1', userId: 'u1', name: 'Loja', plan: 'FREE', planExpiresAt: null, createdAt: new Date('2027-01-01'), acceptsOrders: true, ...extra }) as any;

function setup(stored: StoredMonetization, counts = { products: 0, coupons: 0 }) {
  const prisma: any = {
    systemConfig: { findUnique: jest.fn().mockResolvedValue({ value: stored }), upsert: jest.fn() },
    user: { findUnique: jest.fn().mockResolvedValue({ language: 'es' }), findMany: jest.fn().mockResolvedValue([]) },
    product: { count: jest.fn().mockResolvedValue(counts.products) },
    coupon: { count: jest.fn().mockResolvedValue(counts.coupons) },
    business: { findFirst: jest.fn().mockResolvedValue(business()), findMany: jest.fn(), update: jest.fn() },
    activityLog: { create: jest.fn(), findFirst: jest.fn().mockResolvedValue(null) },
    $transaction: jest.fn().mockImplementation((ops) => Promise.all(ops)),
  };
  const redis: any = { get: jest.fn().mockResolvedValue(null), set: jest.fn(), del: jest.fn() };
  const notifications: any = { create: jest.fn() };
  const service = new MonetizationService(prisma, redis, notifications);
  return { prisma, notifications, service, watch: new PlanWatchService(prisma, redis, service, notifications) };
}

describe('CNPJ', () => {
  it('acepta los numéricos y los nuevos con letras', () => {
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('12.ABC.345/01DE-35')).toBe(true); // ejemplo oficial de la Receita Federal
  });
  it('rechaza los mal escritos', () => {
    for (const bad of ['', '11.222.333/0001-82', '00000000000000', '12.ABC.345/01DE-36', '1122233300018']) expect(isValidCnpj(bad)).toBe(false);
  });
});

describe('límites de los planes', () => {
  it('apagado: nadie tiene límites', () => {
    expect(activeLimits(DEFAULT_MONETIZATION, business(), NOW)).toBeNull();
  });
  it('en prueba: solo las cuentas elegidas', () => {
    const s = settings({ features: { plans: 'test' }, testUserIds: ['u1'] });
    expect(activeLimits(s, business(), NOW)?.maxProducts).toBe(5);
    expect(activeLimits(s, business({ userId: 'u2' }), NOW)).toBeNull();
  });
  it('activo: los negocios de antes tienen plazo de gracia y los nuevos no', () => {
    const s = settings({ features: { plans: 'on' }, plansActivatedAt: '2027-03-01T00:00:00Z' });
    expect(activeLimits(s, business(), NOW)).toBeNull();
    expect(activeLimits(s, business(), new Date('2027-04-01T00:00:00Z'))?.plan).toBe('FREE');
    expect(activeLimits(s, business({ createdAt: new Date('2027-03-05') }), NOW)?.plan).toBe('FREE');
  });
  it('un plan vencido vuelve al gratuito', () => {
    const s = settings({ features: { plans: 'test' }, testUserIds: ['u1'] });
    expect(activeLimits(s, business({ plan: 'BASIC', planExpiresAt: new Date('2027-03-11') }), NOW)?.maxProducts).toBe(30);
    expect(activeLimits(s, business({ plan: 'BASIC', planExpiresAt: new Date('2027-03-09') }), NOW)?.maxProducts).toBe(5);
  });
});

describe('MonetizationService', () => {
  const testing = { features: { plans: 'test' as const }, testUserIds: ['u1'] };
  const dto = (extra: object = {}) =>
    ({ features: { plans: 'on' }, graceDays: 30, testEmails: [], company, plans: DEFAULT_MONETIZATION.plans, ...extra }) as any;

  it('no deja pasar del límite, en el idioma del dueño', async () => {
    await expect(setup(testing, { products: 5, coupons: 0 }).service.assertCanAddProduct(business())).rejects.toThrow('El plan Gratis permite 5 productos');
    await expect(setup(testing, { products: 4, coupons: 1 }).service.assertCanAddProduct(business())).resolves.toBeUndefined();
    await expect(setup({}, { products: 500, coupons: 9 }).service.assertCanAddProduct(business())).resolves.toBeUndefined();
  });

  it('apagado, el comerciante no recibe ninguna pista', async () => {
    expect(await setup({}).service.planForOwner('b1', { id: 'u1', role: 'USER' })).toEqual({ enabled: false });
  });

  it('no se activa sin los datos de la empresa, pero sí se puede probar', async () => {
    const { service, prisma } = setup({});
    await expect(service.update(dto({ company: { ...company, cnpj: '' } }), 'admin', 'es')).rejects.toThrow('datos de la empresa');
    await expect(service.update(dto({ company: { ...company, cnpj: '11222333000182' } }), 'admin')).rejects.toThrow('CNPJ');
    expect(prisma.systemConfig.upsert).not.toHaveBeenCalled();
    await service.update(dto({ features: { plans: 'test' }, company: { legalName: '', cnpj: '', address: '', email: '' } }), 'admin');
    expect(prisma.systemConfig.upsert.mock.calls[0][0].update.value.plansActivatedAt).toBeNull();
  });

  it('gratis no pide los datos de la empresa; de pago, sí', async () => {
    const { service, prisma } = setup({});
    const none = { legalName: '', cnpj: '', address: '', email: '' };
    await service.update(dto({ features: { plans: 'off', highlights: 'free', banners: 'free' }, company: none }), 'admin');
    expect(prisma.systemConfig.upsert.mock.calls[0][0].update.value.features).toEqual({ plans: 'off', highlights: 'free', banners: 'free' });
    await expect(service.update(dto({ features: { plans: 'off', highlights: 'free', banners: 'on' }, company: none }), 'admin', 'es')).rejects.toThrow('datos de la empresa');
  });

  it('guardar otra vez con todo activo no reinicia el plazo de gracia', async () => {
    const { service, prisma } = setup({ features: { plans: 'on' }, plansActivatedAt: '2027-03-01T00:00:00.000Z' });
    await service.update(dto(), 'admin');
    expect(prisma.systemConfig.upsert.mock.calls[0][0].update.value.plansActivatedAt).toBe('2027-03-01T00:00:00.000Z');
  });

  it('una cortesía vence al acabar su último día en la ciudad', async () => {
    const { service, prisma } = setup({});
    await service.assignPlan('b1', { plan: 'BASIC', lastDay: '2099-05-31' }, 'admin');
    expect(prisma.business.update.mock.calls[0][0].data.planExpiresAt.toISOString()).toBe('2099-06-01T02:59:59.000Z');
    await expect(service.assignPlan('b1', { plan: 'BASIC', lastDay: '2020-01-01' }, 'admin', 'es')).rejects.toThrow('ya pasó');
  });
});

describe('PlanWatchService', () => {
  const full = (extra: object = {}) => business({ user: { language: 'es' }, cityRef: { timezone: 'America/Sao_Paulo' }, ...extra });

  it('apagado no hace nada', async () => {
    const { watch, prisma } = setup({});
    expect(await watch.review(NOW)).toBe(0);
    expect(prisma.business.findMany).not.toHaveBeenCalled();
  });

  it('avisa una vez de la gracia y del vencimiento cercano', async () => {
    const { watch, prisma, notifications } = setup({ features: { plans: 'on' }, plansActivatedAt: '2027-03-01T00:00:00Z' });
    prisma.business.findMany.mockResolvedValue([full({ plan: 'BASIC', planExpiresAt: new Date('2027-03-15T02:59:59Z') })]);
    expect(await watch.review(NOW)).toBe(2);
    expect(notifications.create.mock.calls[1][0].message).toContain('14/03/2027');
    prisma.activityLog.findFirst.mockResolvedValue({ id: 'x' });
    expect(await watch.review(NOW)).toBe(0);
    expect(await watch.review(new Date('2027-03-10T03:00:00Z'))).toBe(0); // de noche
  });

  it('cierra los pedidos en línea si el plan no los incluye, nunca durante la gracia', async () => {
    const plans = DEFAULT_MONETIZATION.plans.map((p) => ({ ...p, onlineOrders: p.plan !== 'FREE' }));
    const { watch, prisma } = setup({ features: { plans: 'on' }, plansActivatedAt: '2027-03-01T00:00:00Z', plans });
    prisma.business.findMany.mockResolvedValue([full()]);
    await watch.review(NOW);
    expect(prisma.business.update).not.toHaveBeenCalled();
    await watch.review(new Date('2027-04-10T15:00:00Z'));
    expect(prisma.business.update).toHaveBeenCalledWith({ where: { id: 'b1' }, data: { acceptsOrders: false } });
  });
});
