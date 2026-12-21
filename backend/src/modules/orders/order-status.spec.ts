import { OrderStatus } from '@prisma/client';
import { ACTIVE_STATUSES, allowedNextStatuses, canTransition, notificationLang, statusLabel } from './order-status';

const ALL: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

describe('order status machine', () => {
  it('walks the happy path for a pickup order', () => {
    const path: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'];
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransition(path[i], path[i + 1], 'PICKUP')).toBe(true);
    }
  });

  it('only offers OUT_FOR_DELIVERY for delivery orders', () => {
    expect(allowedNextStatuses('PREPARING', 'PICKUP')).not.toContain('OUT_FOR_DELIVERY');
    expect(allowedNextStatuses('PREPARING', 'DELIVERY')).toContain('OUT_FOR_DELIVERY');
    expect(canTransition('PREPARING', 'OUT_FOR_DELIVERY', 'PICKUP')).toBe(false);
  });

  it('does not allow skipping steps or going back', () => {
    expect(canTransition('PENDING', 'PREPARING', 'PICKUP')).toBe(false);
    expect(canTransition('PENDING', 'DELIVERED', 'DELIVERY')).toBe(false);
    expect(canTransition('PREPARING', 'CONFIRMED', 'PICKUP')).toBe(false);
  });

  it('can cancel from any active status but not from a final one', () => {
    for (const status of ['PENDING', ...ACTIVE_STATUSES] as OrderStatus[]) {
      expect(canTransition(status, 'CANCELLED', 'DELIVERY')).toBe(true);
    }
    expect(allowedNextStatuses('DELIVERED', 'DELIVERY')).toEqual([]);
    expect(allowedNextStatuses('CANCELLED', 'PICKUP')).toEqual([]);
  });

  it('has a Portuguese and a Spanish label for every status', () => {
    for (const status of ALL) {
      expect(statusLabel(status, 'pt')).toBeTruthy();
      expect(statusLabel(status, 'es')).toBeTruthy();
    }
    expect(statusLabel('PENDING', 'es')).toBe('Pendiente');
    expect(statusLabel('PENDING', 'pt')).toBe('Pendente');
  });

  it('defaults notifications to Portuguese', () => {
    expect(notificationLang(undefined)).toBe('pt');
    expect(notificationLang('pt-BR')).toBe('pt');
    expect(notificationLang('ES')).toBe('es');
    expect(notificationLang('es-AR')).toBe('es');
  });
});
