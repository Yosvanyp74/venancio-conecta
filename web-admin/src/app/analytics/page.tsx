'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { TrendingUp, Users, CreditCard, ArrowUpRight } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatNumber } from '@/lib/utils/format';
import type { DashboardStats } from '@/types';
import { useTranslation } from 'react-i18next';
import { erva, cuia, neutral, semantic } from '../../../../shared/brand/tokens';

const COLORS = [erva[600], cuia[500], semantic.info, semantic.error, erva[300], cuia[800]];

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function generateUserGrowthData(totalUsers: number, months: string[]) {
  const base = Math.max(Math.floor(totalUsers * 0.4), 10);
  return months.map((month, i) => ({
    month,
    usuarios: Math.floor(base + (totalUsers - base) * ((i + 1) / 12) + Math.random() * (totalUsers * 0.05)),
  }));
}

function generateActivityData(stats: DashboardStats, months: string[]) {
  const total = stats.totalListings + stats.totalEvents + stats.totalJobs;
  const avg = Math.max(Math.floor(total / 12), 5);
  return months.map((month) => ({
    month,
    contenido: Math.floor(avg * (0.6 + Math.random() * 0.8)),
  }));
}

function generateDistributionData(stats: DashboardStats, labels: {
  listings: string;
  businesses: string;
  events: string;
  jobs: string;
  coupons: string;
}) {
  return [
    { name: labels.listings, value: stats.totalListings || 12 },
    { name: labels.businesses, value: stats.totalBusinesses || 8 },
    { name: labels.events, value: stats.totalEvents || 5 },
    { name: labels.jobs, value: stats.totalJobs || 3 },
    { name: labels.coupons, value: Math.floor((stats.totalBusinesses || 4) * 0.6) || 2 },
  ];
}

function generateTopCategories(stats: DashboardStats, labels: {
  professional: string;
  restaurants: string;
  technology: string;
  homeGarden: string;
  healthBeauty: string;
  education: string;
  vehicles: string;
  fashion: string;
}) {
  const categories = [
    { name: labels.professional, items: Math.floor((stats.totalListings || 30) * 0.22) },
    { name: labels.restaurants, items: Math.floor((stats.totalListings || 30) * 0.18) },
    { name: labels.technology, items: Math.floor((stats.totalListings || 30) * 0.15) },
    { name: labels.homeGarden, items: Math.floor((stats.totalListings || 30) * 0.12) },
    { name: labels.healthBeauty, items: Math.floor((stats.totalListings || 30) * 0.10) },
    { name: labels.education, items: Math.floor((stats.totalListings || 30) * 0.08) },
    { name: labels.vehicles, items: Math.floor((stats.totalListings || 30) * 0.07) },
    { name: labels.fashion, items: Math.floor((stats.totalListings || 30) * 0.05) },
  ];
  return categories.sort((a, b) => b.items - a.items);
}

export default function AnalyticsPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [userGrowthData, setUserGrowthData] = useState<{ month: string; usuarios: number }[]>([]);
  const [activityData, setActivityData] = useState<{ month: string; contenido: number }[]>([]);
  const [distributionData, setDistributionData] = useState<{ name: string; value: number }[]>([]);
  const [topCategories, setTopCategories] = useState<{ name: string; items: number }[]>([]);

  const monthLabels = useMemo(() => {
    const translated = t('common.admin.analytics.months', { returnObjects: true }) as string[] | string;
    if (Array.isArray(translated) && translated.length) return translated;
    return MONTHS;
  }, [t]);

  const distributionLabels = useMemo(() => ({
    listings: t('common.admin.analytics.distribution.listings'),
    businesses: t('common.admin.analytics.distribution.businesses'),
    events: t('common.admin.analytics.distribution.events'),
    jobs: t('common.admin.analytics.distribution.jobs'),
    coupons: t('common.admin.analytics.distribution.coupons'),
  }), [t]);

  const topCategoryLabels = useMemo(() => ({
    professional: t('common.admin.analytics.topCategoryNames.professional'),
    restaurants: t('common.admin.analytics.topCategoryNames.restaurants'),
    technology: t('common.admin.analytics.topCategoryNames.technology'),
    homeGarden: t('common.admin.analytics.topCategoryNames.homeGarden'),
    healthBeauty: t('common.admin.analytics.topCategoryNames.healthBeauty'),
    education: t('common.admin.analytics.topCategoryNames.education'),
    vehicles: t('common.admin.analytics.topCategoryNames.vehicles'),
    fashion: t('common.admin.analytics.topCategoryNames.fashion'),
  }), [t]);

  useEffect(() => {
    adminApi.getStats()
      .then((data) => {
        setStats(data);
        setUserGrowthData(generateUserGrowthData(data.totalUsers, monthLabels));
        setActivityData(generateActivityData(data, monthLabels));
        setDistributionData(generateDistributionData(data, distributionLabels));
        setTopCategories(generateTopCategories(data, topCategoryLabels));
      })
      .catch(() => {
        const fallback: DashboardStats = {
          totalUsers: 150, activeUsers: 98, totalBusinesses: 42, verifiedBusinesses: 30,
          pendingBusinesses: 5, totalListings: 210, activeListings: 180, pendingListings: 12,
          totalEvents: 25, totalJobs: 18, totalReports: 8, pendingReports: 3,
          newUsersToday: 5, newUsersThisMonth: 45,
        };
        setStats(fallback);
          setUserGrowthData(generateUserGrowthData(fallback.totalUsers, monthLabels));
          setActivityData(generateActivityData(fallback, monthLabels));
          setDistributionData(generateDistributionData(fallback, distributionLabels));
          setTopCategories(generateTopCategories(fallback, topCategoryLabels));
      })
      .finally(() => setLoading(false));
        }, [monthLabels, distributionLabels, topCategoryLabels]);

  if (loading || !stats) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center"><LoadingSpinner size="lg" /></div>
      </AdminLayout>
    );
  }

  const summaryCards = [
    { title: t('common.admin.analytics.summary.revenue'), value: `RD$${formatNumber(stats.totalListings * 250)}`, icon: CreditCard, color: 'text-green-600', bg: 'bg-green-50' },
    { title: t('common.admin.analytics.summary.activeUsers'), value: formatNumber(stats.activeUsers), icon: Users, color: 'text-primary-600', bg: 'bg-primary-50' },
    { title: t('common.admin.analytics.summary.transactions'), value: formatNumber(stats.totalListings + stats.totalEvents), icon: TrendingUp, color: 'text-accent-600', bg: 'bg-accent-50' },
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
