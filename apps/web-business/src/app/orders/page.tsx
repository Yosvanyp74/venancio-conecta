'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Inbox, MapPin, ShoppingBag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { OrderDetail } from '@/components/orders/OrderDetail';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { ordersApi } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { useRealtimeStatus } from '@/lib/realtime';
import { cn, formatDateTime, formatPrice, formatRelative } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types';

const COLUMNS: { key: string; statuses: OrderStatus[] }[] = [
  { key: 'new', statuses: ['PENDING'] },
  { key: 'accepted', statuses: ['CONFIRMED'] },
  { key: 'preparing', statuses: ['PREPARING'] },
  { key: 'ready', statuses: ['READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'] },
];
const HISTORY_FILTERS: (OrderStatus | '')[] = ['', 'DELIVERED', 'CANCELLED', 'PENDING', 'CONFIRMED', 'PREPARING'];

function OrderCard({ order, onOpen }: { order: Order; onOpen: () => void }) {
  const { t } = useTranslation();
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <button
      onClick={onOpen}
      className={cn(
        'w-full rounded-lg border bg-white p-3 text-left text-sm shadow-sm transition hover:shadow-md',
        order.status === 'PENDING' ? 'border-accent-300' : 'border-gray-200',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-gray-900">#{order.number}</span>
        <span className="text-xs text-gray-500">{formatRelative(order.createdAt)}</span>
      </div>
      <p className="mt-1 text-gray-700">
        {order.user.firstName} {order.user.lastName}
      </p>
      <p className="text-xs text-gray-500">{t('marketplace.order.itemsCount', { count })}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs text-gray-600">
          {order.type === 'DELIVERY' ? <MapPin className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
          {t(`marketplace.orderType.${order.type}`)}
        </span>
        <span className="font-semibold text-gray-900">{formatPrice(order.total)}</span>
      </div>
    </button>
  );
}

function OrdersContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const [tab, setTab] = useState<'board' | 'history'>('board');
  const [historyStatus, setHistoryStatus] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Order | null>(null);

  // Con conexión en vivo (Socket.IO, ver BusinessLayout) basta un refresco lento de respaldo;
  // sin ella se consulta cada 15 s mientras la pestaña está abierta.
  const live = useRealtimeStatus((s) => s.connected);
  const active = useQuery({
    queryKey: ['orders', business.id, 'active'],
    queryFn: () => ordersApi.list(business.id, { active: true, limit: 100 }),
    refetchInterval: live ? 60_000 : 15_000,
    refetchIntervalInBackground: true,
  });
  const history = useQuery({
    queryKey: ['orders', business.id, 'history', historyStatus, page],
    queryFn: () => ordersApi.list(business.id, { status: historyStatus || undefined, page, limit: 20 }),
    enabled: tab === 'history',
  });

  // Aviso de pedidos nuevos en el título de la pestaña
  const pendingCount = active.data?.data.filter((o) => o.status === 'PENDING').length ?? 0;
  const lastPending = useRef(pendingCount);
  useEffect(() => {
    document.title = pendingCount > 0 ? `(${pendingCount}) ${t('marketplace.merchant.nav.orders')}` : t('marketplace.merchant.nav.orders');
    if (pendingCount > lastPending.current && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') new Notification(t('marketplace.merchant.orders.newOrderAlert'));
    }
    lastPending.current = pendingCount;
  }, [pendingCount, t]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.nav.orders')}</h1>
        <div className="flex gap-2">
          {(['board', 'history'] as const).map((key) => (
            <button key={key} onClick={() => setTab(key)} className={tab === key ? 'btn-primary' : 'btn-secondary'}>
              {t(`marketplace.merchant.orders.tabs.${key}`)}
            </button>
          ))}
          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default' && (
            <button onClick={() => Notification.requestPermission()} className="btn-secondary">
              {t('marketplace.merchant.orders.enableAlerts')}
            </button>
          )}
        </div>
      </div>

      {tab === 'board' &&
        (active.isLoading ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : active.isError ? (
          <div className="card text-center text-sm text-gray-600">
            {t('marketplace.merchant.errors.load')}{' '}
            <button className="underline" onClick={() => active.refetch()}>
              {t('web.common.retry')}
            </button>
          </div>
        ) : active.data!.data.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-8 w-8" />}
            title={t('marketplace.merchant.orders.emptyBoard')}
            description={t('marketplace.merchant.orders.emptyBoardHint')}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-4">
            {COLUMNS.map((column) => {
              const orders = active.data!.data.filter((o) => column.statuses.includes(o.status));
              return (
                <div key={column.key} className="rounded-xl bg-gray-100 p-3">
                  <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-gray-700">
                    {t(`marketplace.merchant.orders.columns.${column.key}`)}
                    <span className="rounded-full bg-white px-2 text-xs">{orders.length}</span>
                  </h2>
                  <div className="space-y-2">
                    {orders.map((order) => (
                      <OrderCard key={order.id} order={order} onOpen={() => setSelected(order)} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {tab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {HISTORY_FILTERS.map((status) => (
              <button
                key={status || 'all'}
                onClick={() => {
                  setHistoryStatus(status);
                  setPage(1);
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium',
                  historyStatus === status ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 shadow-sm',
                )}
              >
                {status ? t(`marketplace.orderStatus.${status}`) : t('marketplace.merchant.orders.all')}
              </button>
            ))}
          </div>
          {history.isLoading ? (
            <LoadingSpinner size="lg" className="py-20" />
          ) : history.isError ? (
            <div className="card text-center text-sm text-gray-600">{t('marketplace.merchant.errors.load')}</div>
          ) : (
            <div className="overflow-hidden rounded-xl bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">{t('marketplace.order.customer')}</th>
                      <th className="px-4 py-3">{t('marketplace.order.placedAt')}</th>
                      <th className="px-4 py-3">{t('marketplace.order.type')}</th>
                      <th className="px-4 py-3">{t('marketplace.order.status')}</th>
                      <th className="px-4 py-3 text-right">{t('marketplace.order.total')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {history.data!.data.map((order) => (
                      <tr key={order.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelected(order)}>
                        <td className="px-4 py-3 font-medium">#{order.number}</td>
                        <td className="px-4 py-3">
                          {order.user.firstName} {order.user.lastName}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{formatDateTime(order.createdAt)}</td>
                        <td className="px-4 py-3">{t(`marketplace.orderType.${order.type}`)}</td>
                        <td className="px-4 py-3">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3 text-right font-medium">{formatPrice(order.total)}</td>
                      </tr>
                    ))}
                    {history.data!.data.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                          {t('marketplace.merchant.orders.emptyHistory')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {history.data!.meta.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-2 text-sm">
                  <span>
                    {page} / {history.data!.meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button className="btn-secondary px-2 py-1" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      className="btn-secondary px-2 py-1"
                      disabled={!history.data!.meta.hasNext}
                      onClick={() => setPage(page + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Modal
        open={!!selected}
        title={selected ? t('marketplace.order.number', { number: selected.number }) : ''}
        onClose={() => setSelected(null)}
      >
        {selected && <OrderDetail key={selected.id + selected.status} order={selected} onChanged={setSelected} />}
      </Modal>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <BusinessLayout>
      <OrdersContent />
    </BusinessLayout>
  );
}
