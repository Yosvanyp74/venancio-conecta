'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, DollarSign, Eye, Package, Receipt, ShoppingBag, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { StatsCard } from '@/components/common/StatsCard';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ordersApi } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { useRealtimeStatus } from '@/lib/realtime';
import { formatPrice } from '@/lib/utils';

const { erva } = require('../../../../../packages/brand/tokens');

function DashboardContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const live = useRealtimeStatus((s) => s.connected);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['summary', business.id],
    queryFn: () => ordersApi.summary(business.id),
    refetchInterval: live ? 120_000 : 30_000,
  });

  if (isLoading) return <LoadingSpinner size="lg" className="py-20" />;
  if (isError || !data) {
    return (
      <div className="card text-center">
        <p className="text-sm text-gray-600">{t('marketplace.merchant.errors.load')}</p>
        <button onClick={() => refetch()} className="btn-secondary mt-3">
          {t('web.common.retry')}
        </button>
      </div>
    );
  }

  const chartData = data.series.map((d) => ({ ...d, label: d.date.slice(8, 10) + '/' + d.date.slice(5, 7) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.dashboard.title', { name: business.name })}</h1>
        <p className="text-sm text-gray-500">{t('marketplace.merchant.dashboard.subtitle')}</p>
      </div>

      {business.status !== 'VERIFIED' && (
        <div className="flex items-start gap-3 rounded-xl border border-accent-200 bg-accent-50 p-4 text-sm text-accent-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <p>{t(`marketplace.merchant.dashboard.status.${business.status}`, { reason: business.rejectionReason ?? '' })}</p>
        </div>
      )}
      {business.status === 'VERIFIED' && !business.acceptsOrders && (
        <div className="flex items-start gap-3 rounded-xl border border-primary-200 bg-primary-50 p-4 text-sm text-primary-900">
          <ShoppingBag className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <p>
            {t('marketplace.merchant.dashboard.ordersDisabled')}{' '}
            <Link href="/settings" className="font-semibold underline">
              {t('marketplace.merchant.dashboard.enableOrders')}
            </Link>
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/orders">
          <StatsCard
            title={t('marketplace.merchant.dashboard.pending')}
            value={data.orders.pending}
            icon={<Clock className="h-5 w-5" />}
            hint={t('marketplace.merchant.dashboard.inProgress', { count: data.orders.active })}
            highlight={data.orders.pending > 0}
          />
        </Link>
        <StatsCard
          title={t('marketplace.merchant.dashboard.today')}
          value={formatPrice(data.orders.todayRevenue)}
          icon={<DollarSign className="h-5 w-5" />}
          hint={t('marketplace.merchant.dashboard.ordersCount', { count: data.orders.todayCount })}
        />
        <StatsCard
          title={t('marketplace.merchant.dashboard.last30')}
          value={formatPrice(data.orders.last30Revenue)}
          icon={<Receipt className="h-5 w-5" />}
          hint={t('marketplace.merchant.dashboard.averageTicket', { value: formatPrice(data.orders.averageTicket) })}
        />
        <Link href="/products">
          <StatsCard
            title={t('marketplace.merchant.dashboard.products')}
            value={data.products.active}
            icon={<Package className="h-5 w-5" />}
            hint={t('marketplace.merchant.dashboard.lowStock', { count: data.products.lowStock })}
            highlight={data.products.lowStock > 0}
          />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-4 font-semibold text-gray-900">{t('marketplace.merchant.dashboard.salesChart')}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} />
                <YAxis tick={{ fontSize: 11 }} width={50} />
                <Tooltip
                  formatter={(value) => formatPrice(Number(value))}
                  labelFormatter={(label) => String(label)}
                />
                <Bar dataKey="revenue" name={t('marketplace.merchant.dashboard.revenue')} fill={erva[600]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-4 font-semibold text-gray-900">{t('marketplace.merchant.dashboard.topProducts')}</h2>
          {data.topProducts.length === 0 ? (
            <p className="text-sm text-gray-500">{t('marketplace.merchant.dashboard.noSales')}</p>
          ) : (
            <ul className="space-y-3">
              {data.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700">
                      {i + 1}
                    </span>
                    <span className="text-gray-800">{p.name}</span>
                  </span>
                  <span className="text-gray-500">
                    {p.quantity} · {formatPrice(p.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-gray-100 pt-4 text-center text-xs text-gray-500">
            <div>
              <Eye className="mx-auto mb-1 h-4 w-4" />
              {data.business.views}
            </div>
            <div>
              <Star className="mx-auto mb-1 h-4 w-4" />
              {data.business.averageRating.toFixed(1)} ({data.business.totalReviews})
            </div>
            <div>
              <Receipt className="mx-auto mb-1 h-4 w-4" />
              {data.business.totalOrders}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <BusinessLayout>
      <DashboardContent />
    </BusinessLayout>
  );
}
