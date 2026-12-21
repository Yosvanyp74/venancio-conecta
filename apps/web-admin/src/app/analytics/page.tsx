'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { TrendingUp, Users, CreditCard, ArrowUpRight } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatNumber, formatPrice } from '@/lib/utils/format';
import type { AnalyticsData, DashboardStats } from '@/types';
import { useTranslation } from 'react-i18next';
import { erva, cuia, neutral, semantic } from '../../../../../packages/brand/tokens';

const COLORS = [erva[600], cuia[500], semantic.info, semantic.error, erva[300], cuia[800]];

export default function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [statsData, analyticsData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getAnalytics('year'),
      ]);
      setStats(statsData);
      setAnalytics(analyticsData);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const monthLabel = useCallback(
    (m: { month: number; year: number }) => {
      const label = new Date(m.year, m.month, 1).toLocaleDateString(i18n.language, { month: 'short' });
      return label.charAt(0).toUpperCase() + label.slice(1).replace('.', '');
    },
    [i18n.language],
  );

  const userGrowthData = useMemo(
    () => (analytics?.userGrowth ?? []).map((m) => ({ month: monthLabel(m), usuarios: m.count })),
    [analytics, monthLabel],
  );
  const activityData = useMemo(
    () => (analytics?.contentActivity ?? []).map((m) => ({ month: monthLabel(m), contenido: m.count })),
    [analytics, monthLabel],
  );
  const topCategories = useMemo(
    () => (analytics?.topCategories ?? []).map((c) => ({ name: c.category?.name ?? '—', items: c.count })),
    [analytics],
  );
  const distributionData = useMemo(
    () =>
      stats
        ? [
            { name: t('common.admin.analytics.distribution.listings'), value: stats.totalListings },
            { name: t('common.admin.analytics.distribution.businesses'), value: stats.totalBusinesses },
            { name: t('common.admin.analytics.distribution.events'), value: stats.totalEvents },
            { name: t('common.admin.analytics.distribution.jobs'), value: stats.totalJobs },
            { name: t('common.admin.analytics.distribution.coupons'), value: stats.totalCoupons },
          ].filter((d) => d.value > 0)
        : [],
    [stats, t],
  );

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center"><LoadingSpinner size="lg" /></div>
      </AdminLayout>
    );
  }

  if (failed || !stats || !analytics) {
    return (
      <AdminLayout>
        <div role="alert" className="mx-auto mt-16 max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-gray-700">{t('web.admin.errors.load')}</p>
          <button onClick={load} className="btn-secondary mt-4">{t('web.common.retry')}</button>
        </div>
      </AdminLayout>
    );
  }

  const summaryCards = [
    { title: t('common.admin.analytics.summary.revenue'), value: formatPrice(stats.totalRevenue), icon: CreditCard, color: 'text-green-600', bg: 'bg-green-50' },
    { title: t('common.admin.analytics.summary.activeUsers'), value: formatNumber(stats.activeUsers), icon: Users, color: 'text-primary-600', bg: 'bg-primary-50' },
    { title: t('web.admin.analytics.activeListings'), value: formatNumber(stats.activeListings), icon: TrendingUp, color: 'text-accent-600', bg: 'bg-accent-50' },
    { title: t('common.admin.analytics.summary.growth'), value: `+${((stats.newUsersThisMonth / Math.max(stats.totalUsers, 1)) * 100).toFixed(1)}%`, icon: ArrowUpRight, color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.analytics.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('common.admin.analytics.subtitle')}</p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <div key={card.title} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">{card.title}</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">{card.value}</p>
                </div>
                <div className={`rounded-lg ${card.bg} p-3`}>
                  <card.icon className={`h-6 w-6 ${card.color}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* User Growth */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('common.admin.analytics.charts.userGrowth')}</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke={neutral[200]} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="usuarios"
                  stroke={erva[600]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Content Distribution */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('common.admin.analytics.charts.contentDistribution')}</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                  label={(props) => `${props.name || ''} ${(((props.percent as number) || 0) * 100).toFixed(0)}%`}
                >
                  {distributionData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Activity by Month */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('common.admin.analytics.charts.activityByMonth')}</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke={neutral[200]} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="contenido" fill={cuia[500]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Categories */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('common.admin.analytics.charts.topCategories')}</h2>
            <div className="overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-3 text-left text-xs font-medium uppercase text-gray-500">{t('common.admin.analytics.table.rank')}</th>
                    <th className="pb-3 text-left text-xs font-medium uppercase text-gray-500">{t('common.admin.analytics.table.category')}</th>
                    <th className="pb-3 text-right text-xs font-medium uppercase text-gray-500">{t('common.admin.analytics.table.items')}</th>
                    <th className="pb-3 text-right text-xs font-medium uppercase text-gray-500">{t('common.admin.analytics.table.percent')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {topCategories.map((cat, i) => {
                    const totalItems = topCategories.reduce((sum, c) => sum + c.items, 0);
                    const pct = totalItems > 0 ? ((cat.items / totalItems) * 100).toFixed(1) : '0';
                    return (
                      <tr key={cat.name} className="hover:bg-gray-50">
                        <td className="py-3 text-sm text-gray-500">{i + 1}</td>
                        <td className="py-3 text-sm font-medium text-gray-900">{cat.name}</td>
                        <td className="py-3 text-right text-sm text-gray-700">{cat.items}</td>
                        <td className="py-3 text-right text-sm text-gray-500">{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
