'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Receipt } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '@/lib/api/marketplace';
import { useAuthStore } from '@/lib/store/authStore';
import { useOrdersRealtime } from '@/lib/realtime';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { OrderStatusBadge } from '@/components/marketplace/OrderStatusBadge';
import { formatPrice, formatRelativeDate, toNumber } from '@/lib/utils';
import type { Order } from '@/types';

export default function MyOrdersPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setFailed(false);
    try {
      const res = await ordersApi.mine(page);
      setOrders(res.data);
      setTotalPages(res.meta.totalPages);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) router.push('/login?redirect=/orders');
    else load();
  }, [isInitialized, user, router, load]);

  // Cuando un negocio cambia un pedido, la lista se actualiza sola.
  useOrdersRealtime(() => load(true), !!user);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">{t('marketplace.myOrders.title')}</h1>
      {loading ? (
        <LoadingSpinner />
      ) : failed ? (
        <ErrorMessage onRetry={load} />
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Receipt className="mb-3 h-10 w-10 text-gray-300" />
          <p className="text-gray-600">{t('marketplace.myOrders.empty')}</p>
          <Link href="/businesses" className="btn-primary mt-4">
            {t('marketplace.cart.browse')}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-gray-900">{order.business.name}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  #{order.number} · {formatRelativeDate(order.createdAt)} · {t('marketplace.order.itemsCount', { count: order.items.reduce((n, i) => n + i.quantity, 0) })}
                </p>
              </div>
              <span className="font-semibold text-gray-900">{formatPrice(toNumber(order.total))}</span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </Link>
          ))}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                {t('common.actions.previous')}
              </button>
              <button className="btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                {t('common.actions.next')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
