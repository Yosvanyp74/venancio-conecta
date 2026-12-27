import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrdersGateway } from './orders.gateway';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { DEFAULT_TIMEZONE, addDaysToKey, dayKeyInTz, startOfZonedDay } from '../../common/utils/timezone';
import { CancelOrderDto, CreateOrderDto, UpdateOrderStatusDto } from './dto';
import {
  ACTIVE_STATUSES,
  STATUS_TIMESTAMP,
  allowedNextStatuses,
  canTransition,
  notificationLang,
  statusLabel,
} from './order-status';

type AuthUser = { id: string; role: string };
type Tx = Prisma.TransactionClient;
const D = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value);

const ORDER_INCLUDE = {
  items: { orderBy: { productName: 'asc' } },
  payment: { select: { id: true, method: true, status: true, amount: true, paidAt: true } },
  coupon: { select: { id: true, code: true, title: true } },
  business: {
    select: { id: true, name: true, slug: true, logo: true, phone: true, whatsapp: true, address: true, userId: true },
  },
  user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly gateway: OrdersGateway,
  ) {}

  // ============================================
  // Cliente
  // ============================================

  async create(userId: string, dto: CreateOrderDto) {
    const business = await this.prisma.business.findFirst({
      where: { id: dto.businessId, deletedAt: null },
      include: { cityRef: { select: { hasMarketplace: true } } },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId === userId) throw new BadRequestException('No puedes hacer pedidos a tu propio negocio');
    if (!business.acceptsOrders || business.status !== 'VERIFIED') {
      throw new BadRequestException('Este negocio no acepta pedidos online');
    }
    if (business.cityRef && !business.cityRef.hasMarketplace) {
      throw new BadRequestException('Los pedidos online no están disponibles en esta ciudad');
    }
    if (dto.type === 'DELIVERY') {
      if (!business.hasDelivery) throw new BadRequestException('Este negocio no hace entregas');
      if (!dto.deliveryAddress?.trim()) throw new BadRequestException('Indica la dirección de entrega');
    } else if (!business.hasPickup) {
      throw new BadRequestException('Este negocio no permite retirar en el local');
    }

    // Unificar líneas repetidas del mismo producto
    const lines = new Map<string, { quantity: number; notes?: string }>();
    for (const item of dto.items) {
      const prev = lines.get(item.productId);
      lines.set(item.productId, {
        quantity: (prev?.quantity ?? 0) + item.quantity,
        notes: [prev?.notes, item.notes].filter(Boolean).join(' · ') || undefined,
      });
    }

    const products = await this.prisma.product.findMany({
      where: { id: { in: [...lines.keys()] }, businessId: business.id, isActive: true, deletedAt: null },
    });
    if (products.length !== lines.size) throw new BadRequestException('Algún producto ya no está disponible');

    if (products.some(product => product.kind === 'SERVICE')) {
      throw new BadRequestException('Los servicios se solicitan directamente al negocio y no pueden incluirse en el carrito');
    }

    const items = products.map((product) => {
      const line = lines.get(product.id)!;
      if (product.trackStock && product.stock < line.quantity) {
        throw new BadRequestException(`Stock insuficiente para "${product.name}"`);
      }
      return {
        product,
        quantity: line.quantity,
        notes: line.notes,
        subtotal: D(product.price).mul(line.quantity),
      };
    });

    const subtotal = items.reduce((sum, item) => sum.add(item.subtotal), D(0));
    if (business.minOrderValue && subtotal.lessThan(business.minOrderValue)) {
      throw new BadRequestException(`El pedido mínimo es R$ ${D(business.minOrderValue).toFixed(2)}`);
    }

    let deliveryFee = dto.type === 'DELIVERY' ? D(business.deliveryFee ?? 0) : D(0);
    const coupon = dto.couponCode ? await this.validateCoupon(dto.couponCode, business.id, userId, subtotal) : null;
    let discount = D(0);
    if (coupon) {
      if (coupon.type === 'PERCENTAGE') {
        discount = subtotal.mul(coupon.discountValue).div(100);
        if (coupon.maxDiscount && discount.greaterThan(coupon.maxDiscount)) discount = D(coupon.maxDiscount);
      } else if (coupon.type === 'FIXED_AMOUNT') {
        discount = D(coupon.discountValue);
      } else if (coupon.type === 'FREE_SHIPPING') {
        if (dto.type !== 'DELIVERY') throw new BadRequestException('Este cupón solo vale para entregas');
        deliveryFee = D(0);
      }
      if (discount.greaterThan(subtotal)) discount = subtotal;
      discount = discount.toDecimalPlaces(2);
    }
    const total = subtotal.add(deliveryFee).sub(discount);

    const order = await this.prisma.$transaction(async (tx) => {
      // Descuento de stock atómico: falla si otro pedido se llevó las últimas unidades.
      for (const item of items) {
        if (!item.product.trackStock) continue;
        const updated = await tx.product.updateMany({
          where: { id: item.product.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) throw new ConflictException(`Stock insuficiente para "${item.product.name}"`);
      }

      if (coupon) {
        const used = await tx.coupon.updateMany({
          where: { id: coupon.id, ...(coupon.maxUsage ? { currentUsage: { lt: coupon.maxUsage } } : {}) },
          data: { currentUsage: { increment: 1 } },
        });
        if (used.count === 0) throw new ConflictException('El cupón ya alcanzó su límite de usos');
        await tx.couponUsage.create({ data: { couponId: coupon.id, userId } });
      }

      const created = await tx.order.create({
        data: {
          businessId: business.id,
          userId,
          couponId: coupon?.id,
          type: dto.type,
          paymentMethod: dto.paymentMethod,
          subtotal,
          deliveryFee,
          discount,
          total,
          deliveryAddress: dto.type === 'DELIVERY' ? dto.deliveryAddress?.trim() : null,
          customerPhone: dto.customerPhone?.trim(),
          customerNotes: dto.customerNotes?.trim(),
          items: {
            create: items.map((item) => ({
              productId: item.product.id,
              productName: item.product.name,
              productImage: item.product.images[0] ?? null,
              unitPrice: item.product.price,
              quantity: item.quantity,
              subtotal: item.subtotal,
              notes: item.notes,
            })),
          },
          payment: {
            create: {
              userId,
              amount: total,
              type: 'ORDER',
              method: dto.paymentMethod,
              description: `Pedido ${business.name}`,
            },
          },
        },
        include: ORDER_INCLUDE,
      });

      await tx.business.update({ where: { id: business.id }, data: { totalOrders: { increment: 1 } } });
      return created;
    });

    await this.notifyNewOrder(order);
    this.gateway.emitToBusiness(order.businessId, 'order:new', this.eventPayload(order));
    return this.serialize(order);
  }

  async findMine(userId: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, status?: OrderStatus) {
    return this.paginate({ userId, ...(status ? { status } : {}) }, page, limit);
  }

  async findOne(id: string, user: AuthUser) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    const isStaff = user.role === 'ADMIN' || user.role === 'MODERATOR';
    if (order.userId !== user.id && order.business.userId !== user.id && !isStaff) {
      throw new ForbiddenException('No tienes acceso a este pedido');
    }
    return this.serialize(order);
  }

  async cancelByCustomer(id: string, user: AuthUser, dto: CancelOrderDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.userId !== user.id) throw new ForbiddenException('No tienes acceso a este pedido');
    if (order.status !== 'PENDING') {
      throw new BadRequestException('El negocio ya aceptó el pedido; contáctalo para cancelarlo');
    }
    const updated = await this.prisma.$transaction((tx) =>
      this.cancelInTx(tx, order.id, order.status, dto.reason ?? 'Cancelado por el cliente'),
    );
    await this.notifyBusinessOfCancel(updated);
    this.broadcastUpdate(updated);
    return this.serialize(updated);
  }

  // ============================================
  // Negocio
  // ============================================

  async findForBusiness(
    businessId: string,
    user: AuthUser,
    filters: { status?: OrderStatus; active?: boolean; page?: number; limit?: number },
  ) {
    await getOwnedBusiness(this.prisma, businessId, user);
    const where: Prisma.OrderWhereInput = { businessId };
    if (filters.status) where.status = filters.status;
    else if (filters.active) where.status = { in: ['PENDING', ...ACTIVE_STATUSES] };
    return this.paginate(where, filters.page, filters.limit);
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto, user: AuthUser) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    await getOwnedBusiness(this.prisma, order.businessId, user);

    if (!canTransition(order.status, dto.status, order.type)) {
      throw new BadRequestException(
        `No se puede pasar de ${order.status} a ${dto.status}. Permitidos: ${allowedNextStatuses(order.status, order.type).join(', ') || 'ninguno'}`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.status === 'CANCELLED') {
        return this.cancelInTx(tx, order.id, order.status, dto.cancelReason ?? 'Cancelado por el negocio', dto.internalNotes);
      }

      const data: Prisma.OrderUpdateManyMutationInput = {
        status: dto.status,
        [STATUS_TIMESTAMP[dto.status]!]: new Date(),
        ...(dto.internalNotes !== undefined ? { internalNotes: dto.internalNotes } : {}),
      };
      // Pago fuera de línea: se da por cobrado al entregar.
      if (dto.status === 'DELIVERED') data.paymentStatus = 'COMPLETED';

      // Control de concurrencia: solo actualiza si nadie cambió el estado mientras tanto.
      const result = await tx.order.updateMany({ where: { id, status: order.status }, data });
      if (result.count === 0) throw new ConflictException('El pedido cambió de estado; recarga e inténtalo de nuevo');
      if (dto.status === 'DELIVERED') {
        await tx.payment.updateMany({ where: { orderId: id }, data: { status: 'COMPLETED', paidAt: new Date() } });
      }
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    await this.notifyCustomerOfStatus(updated);
    this.broadcastUpdate(updated);
    return this.serialize(updated);
  }

  /** Resumen para la portada del panel del comerciante. */
  async summary(businessId: string, user: AuthUser) {
    const business = await getOwnedBusiness(this.prisma, businessId, user);
    // El día de negocio es el de la ciudad del negocio (City.timezone), no el del servidor.
    const city = business.cityId
      ? await this.prisma.city.findUnique({ where: { id: business.cityId }, select: { timezone: true } })
      : null;
    const tz = city?.timezone ?? DEFAULT_TIMEZONE;
    const todayKey = dayKeyInTz(new Date(), tz);
    const startOfToday = startOfZonedDay(todayKey, tz);
    const since30Key = addDaysToKey(todayKey, -29);
    const since30 = startOfZonedDay(since30Key, tz);
    const notCancelled: Prisma.OrderWhereInput = { businessId, status: { not: 'CANCELLED' } };

    const [pending, active, today, last30, daily, topProducts, activeProducts, lowStock] = await Promise.all([
      this.prisma.order.count({ where: { businessId, status: 'PENDING' } }),
      this.prisma.order.count({ where: { businessId, status: { in: ACTIVE_STATUSES } } }),
      this.prisma.order.aggregate({
        where: { ...notCancelled, createdAt: { gte: startOfToday } },
        _count: true,
        _sum: { total: true },
      }),
      this.prisma.order.aggregate({
        where: { ...notCancelled, createdAt: { gte: since30 } },
        _count: true,
        _sum: { total: true },
        _avg: { total: true },
      }),
      // createdAt se guarda en UTC (timestamp sin zona): se pasa a hora de Brasil antes de agrupar.
      this.prisma.$queryRaw<Array<{ day: string; orders: bigint; revenue: Prisma.Decimal | null }>>`
        SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz}, 'YYYY-MM-DD') AS day,
               COUNT(*) AS orders,
               SUM(total) AS revenue
        FROM orders
        WHERE "businessId" = ${businessId} AND status <> 'CANCELLED' AND "createdAt" >= ${since30}
        GROUP BY 1 ORDER BY 1`,
      this.prisma.orderItem.groupBy({
        by: ['productName'],
        where: { order: { ...notCancelled, createdAt: { gte: since30 } } },
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
      this.prisma.product.count({ where: { businessId, deletedAt: null, isActive: true } }),
      this.prisma.product.count({
        where: { businessId, deletedAt: null, isActive: true, trackStock: true, stock: { lte: 3 } },
      }),
    ]);

    // Serie completa de 30 días (los días sin pedidos van a 0)
    const byDay = new Map(daily.map((row) => [row.day, row]));
    const series = Array.from({ length: 30 }, (_, i) => {
      const key = addDaysToKey(since30Key, i);
      const row = byDay.get(key);
      return { date: key, orders: Number(row?.orders ?? 0), revenue: Number(row?.revenue ?? 0) };
    });

    return {
      business: {
        id: business.id,
        name: business.name,
        status: business.status,
        acceptsOrders: business.acceptsOrders,
        views: business.views,
        averageRating: business.averageRating,
        totalReviews: business.totalReviews,
        totalFollowers: business.totalFollowers,
        totalOrders: business.totalOrders,
      },
      orders: {
        pending,
        active,
        todayCount: today._count,
        todayRevenue: Number(today._sum.total ?? 0),
        last30Count: last30._count,
        last30Revenue: Number(last30._sum.total ?? 0),
        averageTicket: Number(last30._avg.total ?? 0),
      },
      products: { active: activeProducts, lowStock },
      series,
      topProducts: topProducts.map((row) => ({
        name: row.productName,
        quantity: row._sum.quantity ?? 0,
        revenue: Number(row._sum.subtotal ?? 0),
      })),
    };
  }

  // ============================================
  // Admin
  // ============================================

  async findAllAdmin(filters: {
    status?: OrderStatus;
    businessId?: string;
    cityId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const where: Prisma.OrderWhereInput = {};
    if (filters.status) where.status = filters.status;
    if (filters.businessId) where.businessId = filters.businessId;
    if (filters.cityId) where.business = { cityId: filters.cityId };
    if (filters.search) {
      const number = Number(filters.search.replace('#', ''));
      where.OR = [
        ...(Number.isInteger(number) && number > 0 ? [{ number }] : []),
        { business: { name: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }
    return this.paginate(where, filters.page, filters.limit);
  }

  // ============================================
  // Internos
  // ============================================

  private async validateCoupon(code: string, businessId: string, userId: string, subtotal: Prisma.Decimal) {
    const coupon = await this.prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    const now = new Date();
    if (!coupon || coupon.businessId !== businessId) throw new BadRequestException('Cupón no válido para este negocio');
    if (coupon.status !== 'ACTIVE' || coupon.startDate > now || coupon.endDate < now) {
      throw new BadRequestException('El cupón no está vigente');
    }
    if (coupon.type === 'BUY_X_GET_Y') throw new BadRequestException('Este cupón se canjea en el local');
    if (coupon.maxUsage && coupon.currentUsage >= coupon.maxUsage) {
      throw new BadRequestException('El cupón ya alcanzó su límite de usos');
    }
    const usedByUser = await this.prisma.couponUsage.count({ where: { couponId: coupon.id, userId } });
    if (usedByUser >= coupon.maxUsagePerUser) throw new BadRequestException('Ya usaste este cupón');
    if (coupon.minPurchase && subtotal.lessThan(coupon.minPurchase)) {
      throw new BadRequestException(`El cupón requiere una compra mínima de R$ ${D(coupon.minPurchase).toFixed(2)}`);
    }
    return coupon;
  }

  /** Cancela devolviendo stock, liberando el cupón y marcando el pago. */
  private async cancelInTx(tx: Tx, id: string, fromStatus: OrderStatus, reason: string, internalNotes?: string) {
    const result = await tx.order.updateMany({
      where: { id, status: fromStatus },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: reason,
        ...(internalNotes !== undefined ? { internalNotes } : {}),
      },
    });
    if (result.count === 0) throw new ConflictException('El pedido cambió de estado; recarga e inténtalo de nuevo');

    const order = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { items: { include: { product: { select: { trackStock: true, deletedAt: true } } } } },
    });

    for (const item of order.items) {
      if (item.productId && item.product?.trackStock && !item.product.deletedAt) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      }
    }

    if (order.couponId) {
      const usage = await tx.couponUsage.findFirst({
        where: { couponId: order.couponId, userId: order.userId },
        orderBy: { usedAt: 'desc' },
      });
      if (usage) {
        await tx.couponUsage.delete({ where: { id: usage.id } });
        await tx.coupon.update({ where: { id: order.couponId }, data: { currentUsage: { decrement: 1 } } });
      }
    }

    const paymentStatus = order.paymentStatus === 'COMPLETED' ? 'REFUNDED' : 'FAILED';
    await tx.order.update({ where: { id }, data: { paymentStatus } });
    await tx.payment.updateMany({
      where: { orderId: id },
      data: { status: paymentStatus, ...(paymentStatus === 'REFUNDED' ? { refundedAt: new Date() } : {}) },
    });

    return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
  }

  private async paginate(where: Prisma.OrderWhereInput, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: ORDER_INCLUDE }),
      this.prisma.order.count({ where }),
    ]);
    const totalPages = Math.ceil(total / take);
    const result: PaginatedResult<any> = {
      data: orders.map((order) => this.serialize(order)),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
    return result;
  }

  /** Añade las transiciones disponibles para que los clientes no tengan que duplicar la regla. */
  private serialize<T extends { status: OrderStatus; type: any }>(order: T) {
    return { ...order, nextStatuses: allowedNextStatuses(order.status, order.type) };
  }

  private eventPayload(order: { id: string; number: number; status: OrderStatus }) {
    return { orderId: order.id, number: order.number, status: order.status };
  }

  /** Avisa en vivo al cliente y al negocio de que el pedido cambió. */
  private broadcastUpdate(order: { id: string; number: number; status: OrderStatus; userId: string; businessId: string }) {
    const payload = this.eventPayload(order);
    this.gateway.emitToUser(order.userId, 'order:updated', payload);
    this.gateway.emitToBusiness(order.businessId, 'order:updated', payload);
  }

  private async notify(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    orderId: string,
    audience: 'business' | 'customer',
  ) {
    try {
      // `audience` indica a qué pantalla debe llevar el aviso (panel del comerciante o detalle del cliente).
      await this.notifications.create({ userId, type, title, message, data: { orderId, audience }, actionUrl: `/orders/${orderId}` });
    } catch (error) {
      // Una notificación fallida no debe deshacer el pedido.
      this.logger.error(`No se pudo notificar el pedido ${orderId}`, error as Error);
    }
  }

  private async languageOf(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { language: true } });
    return notificationLang(user?.language);
  }

  private async notifyNewOrder(order: { id: string; number: number; total: Prisma.Decimal; business: { userId: string }; user: { firstName: string } }) {
    const lang = await this.languageOf(order.business.userId);
    const amount = `R$ ${D(order.total).toFixed(2)}`;
    await this.notify(
      order.business.userId,
      'NEW_ORDER',
      lang === 'es' ? `Nuevo pedido #${order.number}` : `Novo pedido #${order.number}`,
      lang === 'es' ? `${order.user.firstName} hizo un pedido de ${amount}.` : `${order.user.firstName} fez um pedido de ${amount}.`,
      order.id,
      'business',
    );
  }

  private async notifyBusinessOfCancel(order: { id: string; number: number; business: { userId: string } }) {
    const lang = await this.languageOf(order.business.userId);
    await this.notify(
      order.business.userId,
      'ORDER_UPDATE',
      lang === 'es' ? `Pedido #${order.number} cancelado` : `Pedido #${order.number} cancelado`,
      lang === 'es' ? 'El cliente canceló el pedido.' : 'O cliente cancelou o pedido.',
      order.id,
      'business',
    );
  }

  private async notifyCustomerOfStatus(order: { id: string; number: number; status: OrderStatus; userId: string; business: { name: string } }) {
    const lang = await this.languageOf(order.userId);
    await this.notify(
      order.userId,
      'ORDER_UPDATE',
      `${lang === 'es' ? 'Pedido' : 'Pedido'} #${order.number}: ${statusLabel(order.status, lang)}`,
      `${order.business.name} — ${statusLabel(order.status, lang)}`,
      order.id,
      'customer',
    );
  }
}
