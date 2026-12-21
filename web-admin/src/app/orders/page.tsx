'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Receipt, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import apiClient from '@/lib/api/client';
import { cn, formatDateTime, formatPrice } from '@/lib/utils';
import type { PaginatedResponse } from '@/types';

type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';

interface AdminOrder {
  id: string;
  number: number;
  status: OrderStatus;
  type: 'DELIVERY' | 'PICKUP';
  paymentMethod: string;
  total: string | number;
  createdAt: string;
  business: { id: string; name: string };
  user: { firstName: string; lastName: string; email: string };
}

interface City {
  id: string;
  name: string;
}

const STATUSES: (OrderStatus | '')[] = ['', 'PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
const COLORS: Record<OrderStatus, string> = {
  PENDING: 'bg-accent-100 text-accent-800',
  CONFIRMED: 'bg-primary-100 text-primary-800',
  PREPARING: 'bg-primary-100 text-primary-800',
  READY_FOR_PICKUP: 'bg-success/10 text-success',
  OUT_FOR_DELIVERY: 'bg-success/10 text-success',
  DELIVERED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-danger/10 text-danger',
};

export default function AdminOrdersPage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [cityId, setCityId] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const cities = useQuery({
    queryKey: ['admin', 'cities'],
    queryFn: async () => (await apiClient.get<City[]>('/cities/admin/all')).data,
  });
  const orders = useQuery({
    queryKey: ['admin', 'orders', status, cityId, query, page],
    queryFn: async () =>
      (
        await apiClient.get<PaginatedResponse<AdminOrder>>('/orders/admin/all', {
          params: { status: status || undefined, cityId: cityId || undefined, search: query || undefined, page, limit: 20 },
        })
      ).data,
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('navigation.adminNav.orders')}</h1>
          <p className="text-sm text-gray-500">{t('marketplace.admin.orders.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form
            className="relative min-w-64 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(search.trim());
              setPage(1);
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('marketplace.admin.orders.searchPlaceholder')}
              className="input-field pl-10"
            />
          </form>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as OrderStatus | '');
              setPage(1);
            }}
            className="input-field w-auto"
            aria-label={t('marketplace.order.status')}
          >
            {STATUSES.map((s) => (
              <option key={s || 'all'} value={s}>
                {s ? t(`marketplace.orderStatus.${s}`) : t('marketplace.merchant.orders.all')}
              </option>
            ))}
          </select>
          <select
            value={cityId}
            onChange={(e) => {
              setCityId(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto"
            aria-label={t('navigation.adminNav.cities')}
          >
            <option value="">{t('marketplace.admin.orders.allCities')}</option>
            {cities.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {orders.isLoading ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : orders.isError ? (
          <div className="card text-center text-sm text-gray-600">
            {t('web.admin.errors.load')}{' '}
            <button className="underline" onClick={() => orders.refetch()}>
              {t('web.common.retry')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">{t('marketplace.admin.orders.business')}</th>
                  <th className="px-4 py-3">{t('marketplace.order.customer')}</th>
                  <th className="px-4 py-3">{t('marketplace.order.placedAt')}</th>
                  <th className="px-4 py-3">{t('marketplace.order.type')}</th>
                  <th className="px-4 py-3">{t('marketplace.order.status')}</th>
                  <th className="px-4 py-3 text-right">{t('marketplace.order.total')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.data!.data.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-medium">#{o.number}</td>
                    <td className="px-4 py-3">
                      {o.business.name}
                    </td>
                    <td className="px-4 py-3">
                      {o.user.firstName} {o.user.lastName}
                      <span className="block text-xs text-gray-500">{o.user.email}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{formatDateTime(o.createdAt)}</td>
                    <td className="px-4 py-3">{t(`marketplace.orderType.${o.type}`)}</td>
                    <td className="px-4 py-3">
                      <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', COLORS[o.status])}>
                        {t(`marketplace.orderStatus.${o.status}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatPrice(Number(o.total))}</td>
                  </tr>
                ))}
                {orders.data!.data.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                      <Receipt className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                      {t('marketplace.merchant.orders.emptyHistory')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {orders.data!.meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-2 text-sm">
                <span>
                  {page} / {orders.data!.meta.totalPages} · {orders.data!.meta.total}
                </span>
                <div className="flex gap-2">
                  <button className="btn-secondary px-2 py-1" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="‹">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button className="btn-secondary px-2 py-1" disabled={page >= orders.data!.meta.totalPages} onClick={() => setPage(page + 1)} aria-label="›">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
