import { OrderStatus, OrderType } from '@prisma/client';

/** Transiciones permitidas para el negocio. El cliente solo puede cancelar un pedido PENDING. */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  READY_FOR_PICKUP: ['DELIVERED', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

export function allowedNextStatuses(status: OrderStatus, type: OrderType): OrderStatus[] {
  return TRANSITIONS[status].filter((next) => next !== 'OUT_FOR_DELIVERY' || type === 'DELIVERY');
}

export function canTransition(from: OrderStatus, to: OrderStatus, type: OrderType) {
  return allowedNextStatuses(from, type).includes(to);
}

export const STATUS_TIMESTAMP: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'confirmedAt',
  PREPARING: 'preparingAt',
  READY_FOR_PICKUP: 'readyAt',
  OUT_FOR_DELIVERY: 'outForDeliveryAt',
  DELIVERED: 'deliveredAt',
  CANCELLED: 'cancelledAt',
};

export const ACTIVE_STATUSES: OrderStatus[] = ['CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'];

// Textos de notificación en el idioma del destinatario.
const STATUS_LABELS: Record<'pt' | 'es', Record<OrderStatus, string>> = {
  pt: {
    PENDING: 'Pendente',
    CONFIRMED: 'Confirmado',
    PREPARING: 'Em preparo',
    READY_FOR_PICKUP: 'Pronto para retirada',
    OUT_FOR_DELIVERY: 'Saiu para entrega',
    DELIVERED: 'Entregue',
    CANCELLED: 'Cancelado',
  },
  es: {
    PENDING: 'Pendiente',
    CONFIRMED: 'Confirmado',
    PREPARING: 'En preparación',
    READY_FOR_PICKUP: 'Listo para retirar',
    OUT_FOR_DELIVERY: 'En camino',
    DELIVERED: 'Entregado',
    CANCELLED: 'Cancelado',
  },
};

export function notificationLang(language?: string | null): 'pt' | 'es' {
  return language?.toLowerCase().startsWith('es') ? 'es' : 'pt';
}

export function statusLabel(status: OrderStatus, language?: string | null) {
  return STATUS_LABELS[notificationLang(language)][status];
}
