'use client';

import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { OrderStatus } from '@/types';

const COLORS: Record<OrderStatus, string> = {
  PENDING: 'bg-accent-100 text-accent-800',
  CONFIRMED: 'bg-primary-100 text-primary-800',
  PREPARING: 'bg-primary-100 text-primary-800',
  READY_FOR_PICKUP: 'bg-success/10 text-success',
  OUT_FOR_DELIVERY: 'bg-success/10 text-success',
  DELIVERED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-danger/10 text-danger',
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', COLORS[status], className)}>
      {t(`marketplace.orderStatus.${status}`)}
    </span>
  );
}
