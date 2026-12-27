import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrdersService } from './orders.service';

const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);
const USER = 'user-1';
const OWNER = 'owner-1';

type Mock = jest.Mock;

const buildGateway = () => ({ emitToBusiness: jest.fn(), emitToUser: jest.fn() });

function buildPrisma() {
  const tx = {
    product: { updateMany: jest.fn(), update: jest.fn() },
    coupon: { updateMany: jest.fn(), update: jest.fn() },
    couponUsage: { create: jest.fn(), findFirst: jest.fn(), delete: jest.fn() },
    order: { create: jest.fn(), updateMany: jest.fn(), findUniqueOrThrow: jest.fn(), update: jest.fn() },
    payment: { updateMany: jest.fn() },
    business: { update: jest.fn() },
  };
  const prisma = {
    business: { findFirst: jest.fn() },
    product: { findMany: jest.fn() },
    coupon: { findUnique: jest.fn() },
    couponUsage: { count: jest.fn() },
    order: { findUnique: jest.fn() },
    user: { findUnique: jest.fn().mockResolvedValue({ language: 'pt' }) },
    $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
  };
  return { prisma, tx };
}

const business = (over: Record<string, unknown> = {}) => ({
  id: 'biz-1',
  name: 'Armazém',
  userId: OWNER,
  status: 'VERIFIED',
  acceptsOrders: true,
  hasDelivery: true,
  hasPickup: true,
  deliveryFee: D(5),
  minOrderValue: null,
  cityRef: { hasMarketplace: true },
  ...over,
});

const product = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  name: 'Erva-mate 1kg',
  price: D(20),
  images: ['/uploads/products/a.jpg'],
  trackStock: true,
  stock: 10,
  ...over,
});

const baseDto = (over: Record<string, unknown> = {}) => ({
  businessId: 'biz-1',
  type: 'PICKUP',
  paymentMethod: 'CASH',
  items: [{ productId: 'p1', quantity: 2 }],
  ...over,
});

describe('OrdersService.create', () => {
  let prisma: ReturnType<typeof buildPrisma>['prisma'];
  let tx: ReturnType<typeof buildPrisma>['tx'];
  let notifications: { create: Mock };
  let gateway: ReturnType<typeof buildGateway>;
  let service: OrdersService;

  beforeEach(() => {
    ({ prisma, tx } = buildPrisma());
    notifications = { create: jest.fn().mockResolvedValue({}) };
    gateway = buildGateway();
    service = new OrdersService(prisma as never, notifications as never, gateway as never);

    prisma.business.findFirst.mockResolvedValue(business());
    prisma.product.findMany.mockResolvedValue([product()]);
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.order.create.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({
        id: 'order-1',
        number: 1001,
        status: 'PENDING',
        businessId: 'biz-1',
        userId: USER,
        type: data.type,
        total: data.total,
        business: { userId: OWNER, name: 'Armazém' },
        user: { firstName: 'Ana' },
      }),
    );
  });

  it('creates a pickup order, decrements stock and notifies the merchant', async () => {
    const result = await service.create(USER, baseDto() as never);

    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 'p1', stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
    const data = tx.order.create.mock.calls[0][0].data;
    expect(Number(data.subtotal)).toBe(40);
    expect(Number(data.deliveryFee)).toBe(0); // retirada: sin tarifa de entrega
    expect(Number(data.total)).toBe(40);
    expect(data.items.create[0]).toMatchObject({ productName: 'Erva-mate 1kg', quantity: 2 });
    expect(tx.business.update).toHaveBeenCalled();
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: OWNER, type: 'NEW_ORDER' }));
    expect(result.nextStatuses).toEqual(['CONFIRMED', 'CANCELLED']);
    // aviso en vivo al panel del negocio
    expect(gateway.emitToBusiness).toHaveBeenCalledWith('biz-1', 'order:new', {
      orderId: 'order-1',
      number: 1001,
      status: 'PENDING',
    });
  });

  it.each([1, 6])('rejects services even with quantity %i, before any stock, payment or order mutation', async quantity => {
    prisma.product.findMany.mockResolvedValue([product({ kind: 'SERVICE' })]);
    await expect(service.create(USER, baseDto({ items: [{ productId: 'p1', quantity }] }) as never)).rejects.toThrow('Los servicios se solicitan');
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.order.create).not.toHaveBeenCalled();
    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('rejects the entire mixed cart instead of silently placing only the goods', async () => {
    prisma.product.findMany.mockResolvedValue([product({kind:'GOODS'}),product({id:'service',kind:'SERVICE'})]);
    await expect(service.create(USER, baseDto({items:[{productId:'p1',quantity:1},{productId:'service',quantity:1}]}) as never)).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('adds the delivery fee for delivery orders and requires an address', async () => {
    await expect(service.create(USER, baseDto({ type: 'DELIVERY' }) as never)).rejects.toThrow(BadRequestException);

    await service.create(USER, baseDto({ type: 'DELIVERY', deliveryAddress: 'Rua A, 1' }) as never);
    const data = tx.order.create.mock.calls[0][0].data;
    expect(Number(data.deliveryFee)).toBe(5);
    expect(Number(data.total)).toBe(45);
  });

  it('merges repeated lines of the same product', async () => {
    await service.create(
      USER,
      baseDto({ items: [{ productId: 'p1', quantity: 1 }, { productId: 'p1', quantity: 2 }] }) as never,
    );
    expect(tx.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { stock: { decrement: 3 } } }));
  });

  it('rejects when stock is not enough (before opening a transaction)', async () => {
    prisma.product.findMany.mockResolvedValue([product({ stock: 1 })]);
    await expect(service.create(USER, baseDto() as never)).rejects.toThrow(/Stock insuficiente/);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('reports a conflict when someone else took the last units meanwhile', async () => {
    tx.product.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.create(USER, baseDto() as never)).rejects.toThrow(ConflictException);
  });

  it('does not touch stock of products that do not track it', async () => {
    prisma.product.findMany.mockResolvedValue([product({ trackStock: false, stock: 0 })]);
    await service.create(USER, baseDto() as never);
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ['their own business', business({ userId: USER })],
    ['a business that does not accept orders', business({ acceptsOrders: false })],
    ['an unverified business', business({ status: 'PENDING' })],
    ['a city without marketplace', business({ cityRef: { hasMarketplace: false } })],
  ])('rejects orders to %s', async (_label, biz) => {
    prisma.business.findFirst.mockResolvedValue(biz);
    await expect(service.create(USER, baseDto() as never)).rejects.toThrow(BadRequestException);
  });

  it('enforces the minimum order value', async () => {
    prisma.business.findFirst.mockResolvedValue(business({ minOrderValue: D(100) }));
    await expect(service.create(USER, baseDto() as never)).rejects.toThrow(/pedido mínimo/);
  });

  it('rejects products that are inactive or from another business', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    await expect(service.create(USER, baseDto() as never)).rejects.toThrow(/ya no está disponible/);
  });

  describe('coupons', () => {
    const coupon = (over: Record<string, unknown> = {}) => ({
      id: 'c1',
      businessId: 'biz-1',
      status: 'ACTIVE',
      type: 'PERCENTAGE',
      discountValue: D(10),
      maxDiscount: null,
      minPurchase: null,
      maxUsage: null,
      currentUsage: 0,
      maxUsagePerUser: 1,
      startDate: new Date(Date.now() - 86_400_000),
      endDate: new Date(Date.now() + 86_400_000),
      ...over,
    });

    beforeEach(() => {
      prisma.couponUsage.count.mockResolvedValue(0);
      tx.coupon.updateMany.mockResolvedValue({ count: 1 });
    });

    it('applies a percentage discount capped by maxDiscount', async () => {
      prisma.coupon.findUnique.mockResolvedValue(coupon({ discountValue: D(50), maxDiscount: D(8) }));
      await service.create(USER, baseDto({ couponCode: 'ervA10' }) as never);

      expect(prisma.coupon.findUnique).toHaveBeenCalledWith({ where: { code: 'ERVA10' } });
      const data = tx.order.create.mock.calls[0][0].data;
      expect(Number(data.discount)).toBe(8);
      expect(Number(data.total)).toBe(32);
      expect(tx.couponUsage.create).toHaveBeenCalled();
    });

    it('free shipping zeroes the fee, but only for delivery', async () => {
      prisma.coupon.findUnique.mockResolvedValue(coupon({ type: 'FREE_SHIPPING' }));
      await expect(service.create(USER, baseDto({ couponCode: 'FRETE' }) as never)).rejects.toThrow(/entregas/);

      await service.create(USER, baseDto({ type: 'DELIVERY', deliveryAddress: 'Rua A', couponCode: 'FRETE' }) as never);
      expect(Number(tx.order.create.mock.calls[0][0].data.deliveryFee)).toBe(0);
    });

    it('never discounts more than the subtotal', async () => {
      prisma.coupon.findUnique.mockResolvedValue(coupon({ type: 'FIXED_AMOUNT', discountValue: D(500) }));
      await service.create(USER, baseDto({ couponCode: 'BIG' }) as never);
      expect(Number(tx.order.create.mock.calls[0][0].data.total)).toBe(0);
    });

    it.each([
      ['another business', { businessId: 'other' }],
      ['an expired coupon', { endDate: new Date(Date.now() - 1000) }],
      ['a paused coupon', { status: 'DISABLED' }],
      ['a buy-x-get-y coupon', { type: 'BUY_X_GET_Y' }],
      ['an exhausted coupon', { maxUsage: 5, currentUsage: 5 }],
      ['a coupon below its minimum purchase', { minPurchase: D(1000) }],
    ])('rejects %s', async (_label, over) => {
      prisma.coupon.findUnique.mockResolvedValue(coupon(over));
      await expect(service.create(USER, baseDto({ couponCode: 'X' }) as never)).rejects.toThrow(BadRequestException);
    });

    it('rejects a coupon the user already used', async () => {
      prisma.coupon.findUnique.mockResolvedValue(coupon());
      prisma.couponUsage.count.mockResolvedValue(1);
      await expect(service.create(USER, baseDto({ couponCode: 'X' }) as never)).rejects.toThrow(/Ya usaste/);
    });

    it('fails with a conflict if the usage limit is hit concurrently', async () => {
      prisma.coupon.findUnique.mockResolvedValue(coupon({ maxUsage: 5, currentUsage: 4 }));
      tx.coupon.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.create(USER, baseDto({ couponCode: 'X' }) as never)).rejects.toThrow(ConflictException);
    });
  });
});

describe('OrdersService cancellation and status changes', () => {
  let prisma: ReturnType<typeof buildPrisma>['prisma'];
  let tx: ReturnType<typeof buildPrisma>['tx'];
  let gateway: ReturnType<typeof buildGateway>;
  let service: OrdersService;

  const order = (over: Record<string, unknown> = {}) => ({
    id: 'order-1',
    number: 1001,
    userId: USER,
    businessId: 'biz-1',
    status: 'PENDING',
    type: 'PICKUP',
    ...over,
  });

  beforeEach(() => {
    ({ prisma, tx } = buildPrisma());
    gateway = buildGateway();
    service = new OrdersService(prisma as never, { create: jest.fn().mockResolvedValue({}) } as never, gateway as never);
  });

  it('lets only the customer cancel, and only while PENDING', async () => {
    prisma.order.findUnique.mockResolvedValue(order({ userId: 'someone-else' }));
    await expect(service.cancelByCustomer('order-1', { id: USER, role: 'USER' }, {})).rejects.toThrow(ForbiddenException);

    prisma.order.findUnique.mockResolvedValue(order({ status: 'CONFIRMED' }));
    await expect(service.cancelByCustomer('order-1', { id: USER, role: 'USER' }, {})).rejects.toThrow(/ya aceptó/);
  });

  it('restores stock and the coupon when a pending order is cancelled', async () => {
    prisma.order.findUnique.mockResolvedValue(order());
    tx.order.updateMany.mockResolvedValue({ count: 1 });
    tx.order.findUniqueOrThrow
      .mockResolvedValueOnce({
        id: 'order-1',
        userId: USER,
        couponId: 'c1',
        paymentStatus: 'PENDING',
        items: [
          { productId: 'p1', quantity: 2, product: { trackStock: true, deletedAt: null } },
          { productId: 'p2', quantity: 1, product: { trackStock: false, deletedAt: null } },
          { productId: 'p3', quantity: 1, product: { trackStock: true, deletedAt: new Date() } },
        ],
      })
      .mockResolvedValueOnce({ id: 'order-1', number: 1001, status: 'CANCELLED', type: 'PICKUP', userId: USER, businessId: 'biz-1', business: { userId: OWNER } });
    tx.couponUsage.findFirst.mockResolvedValue({ id: 'u1' });

    await service.cancelByCustomer('order-1', { id: USER, role: 'USER' }, { reason: 'Mudei de ideia' });

    // Solo se repone el producto que controla stock y no está borrado
    expect(tx.product.update).toHaveBeenCalledTimes(1);
    expect(tx.product.update).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { stock: { increment: 2 } } });
    expect(tx.couponUsage.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
    expect(tx.coupon.update).toHaveBeenCalledWith({ where: { id: 'c1' }, data: { currentUsage: { decrement: 1 } } });
    expect(tx.order.update).toHaveBeenCalledWith({ where: { id: 'order-1' }, data: { paymentStatus: 'FAILED' } });
    // cliente y negocio ven el cambio al instante
    const payload = { orderId: 'order-1', number: 1001, status: 'CANCELLED' };
    expect(gateway.emitToUser).toHaveBeenCalledWith(USER, 'order:updated', payload);
    expect(gateway.emitToBusiness).toHaveBeenCalledWith('biz-1', 'order:updated', payload);
  });

  it('refunds instead of failing the payment when it was already completed', async () => {
    prisma.order.findUnique.mockResolvedValue(order());
    tx.order.updateMany.mockResolvedValue({ count: 1 });
    tx.order.findUniqueOrThrow
      .mockResolvedValueOnce({ id: 'order-1', userId: USER, couponId: null, paymentStatus: 'COMPLETED', items: [] })
      .mockResolvedValueOnce({ id: 'order-1', number: 1001, status: 'CANCELLED', type: 'PICKUP', userId: USER, businessId: 'biz-1', business: { userId: OWNER } });

    await service.cancelByCustomer('order-1', { id: USER, role: 'USER' }, {});
    expect(tx.order.update).toHaveBeenCalledWith({ where: { id: 'order-1' }, data: { paymentStatus: 'REFUNDED' } });
  });

  it('refuses invalid transitions with the list of allowed ones', async () => {
    prisma.order.findUnique.mockResolvedValue(order({ status: 'PENDING' }));
    prisma.business.findFirst.mockResolvedValue({ id: 'biz-1', userId: OWNER });
    await expect(
      service.updateStatus('order-1', { status: 'DELIVERED' } as never, { id: OWNER, role: 'BUSINESS' }),
    ).rejects.toThrow(/Permitidos: CONFIRMED, CANCELLED/);
  });

  it('reports a conflict when another request changed the status first', async () => {
    prisma.order.findUnique.mockResolvedValue(order({ status: 'PENDING' }));
    prisma.business.findFirst.mockResolvedValue({ id: 'biz-1', userId: OWNER });
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.updateStatus('order-1', { status: 'CONFIRMED' } as never, { id: OWNER, role: 'BUSINESS' }),
    ).rejects.toThrow(ConflictException);
    expect(gateway.emitToUser).not.toHaveBeenCalled(); // sin cambio no hay aviso
  });

  it('marks the payment as completed when delivered', async () => {
    prisma.order.findUnique.mockResolvedValue(order({ status: 'READY_FOR_PICKUP' }));
    prisma.business.findFirst.mockResolvedValue({ id: 'biz-1', userId: OWNER });
    tx.order.updateMany.mockResolvedValue({ count: 1 });
    tx.order.findUniqueOrThrow.mockResolvedValue({
      id: 'order-1',
      number: 1001,
      status: 'DELIVERED',
      type: 'PICKUP',
      userId: USER,
      businessId: 'biz-1',
      business: { name: 'Armazém', userId: OWNER },
    });

    await service.updateStatus('order-1', { status: 'DELIVERED' } as never, { id: OWNER, role: 'BUSINESS' });

    expect(tx.order.updateMany.mock.calls[0][0].data).toMatchObject({ status: 'DELIVERED', paymentStatus: 'COMPLETED' });
    expect(gateway.emitToUser).toHaveBeenCalledWith(USER, 'order:updated', expect.objectContaining({ status: 'DELIVERED' }));
    expect(tx.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { orderId: 'order-1' }, data: expect.objectContaining({ status: 'COMPLETED' }) }),
    );
  });
});
