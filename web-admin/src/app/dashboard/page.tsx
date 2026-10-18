'use client';

import { useCallback, useEffect, useState } from 'react';
import { Users, Building2, ShoppingBag, Flag, TrendingUp, Calendar, Briefcase, AlertTriangle } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import type { DashboardStats } from '@/types';
import { useTranslation } from 'react-i18next';

export default function DashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    adminApi.getStats()
      .then(setStats)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center"><LoadingSpinner size="lg" /></div>
      </AdminLayout>
    );
  }

  if (failed) {
    return (
      <AdminLayout>
        <div role="alert" className="mx-auto mt-16 max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-gray-700">{t('web.admin.errors.load')}</p>
          <button onClick={load} className="btn-secondary mt-4">{t('web.common.retry')}</button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.dashboard.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('common.admin.dashboard.subtitle')}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title={t('common.admin.dashboard.stats.totalUsers')}
            value={stats?.totalUsers || 0}
            icon={<Users className="h-6 w-6 text-primary-600" />}
          />
          <StatsCard
            title={t('common.admin.dashboard.stats.businesses')}
            value={stats?.totalBusinesses || 0}
            icon={<Building2 className="h-6 w-6 text-primary-600" />}
            badge={stats?.pendingBusinesses}
            badgeLabel={t('common.admin.dashboard.badges.pending')}
          />
          <StatsCard
            title={t('common.admin.dashboard.stats.listings')}
            value={stats?.totalListings || 0}
            icon={<ShoppingBag className="h-6 w-6 text-primary-600" />}
            badge={stats?.pendingListings}
            badgeLabel={t('common.admin.dashboard.badges.toApprove')}
          />
          <StatsCard
            title={t('common.admin.dashboard.stats.reports')}
            value={stats?.totalReports || 0}
            icon={<Flag className="h-6 w-6 text-primary-600" />}
            badge={stats?.pendingReports}
            badgeLabel={t('common.admin.dashboard.badges.pending')}
          />
        </div>

        {/* Secondary Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title={t('common.admin.dashboard.stats.activeUsers')}
            value={stats?.activeUsers || 0}
            icon={<TrendingUp className="h-6 w-6 text-green-600" />}
          />
          <StatsCard
            title={t('common.admin.dashboard.stats.verifiedBusinesses')}
            value={stats?.verifiedBusinesses || 0}
            icon={<Building2 className="h-6 w-6 text-green-600" />}
          />
          <StatsCard
            title={t('common.admin.dashboard.stats.events')}
            value={stats?.totalEvents || 0}
            icon={<Calendar className="h-6 w-6 text-accent-600" />}
          />
          <StatsCard
            title={t('common.admin.dashboard.stats.jobs')}
            value={stats?.totalJobs || 0}
            icon={<Briefcase className="h-6 w-6 text-primary-600" />}
          />
        </div>

        {/* Quick Actions & Recent Activity */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Quick Actions */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900">{t('common.admin.dashboard.quickActions.title')}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <a href="/businesses?status=PENDING_VERIFICATION" className="rounded-lg border border-gray-200 p-4 text-center hover:bg-gray-50">
                <Building2 className="mx-auto h-6 w-6 text-yellow-600" />
                <p className="mt-2 text-sm font-medium text-gray-700">{t('common.admin.dashboard.quickActions.verifyBusinesses')}</p>
                {(stats?.pendingBusinesses || 0) > 0 && (
                  <span className="mt-1 inline-block rounded-full bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">
                    {stats?.pendingBusinesses}
                  </span>
                )}
              </a>
              <a href="/listings?status=PENDING_APPROVAL" className="rounded-lg border border-gray-200 p-4 text-center hover:bg-gray-50">
                <ShoppingBag className="mx-auto h-6 w-6 text-primary-600" />
                <p className="mt-2 text-sm font-medium text-gray-700">{t('common.admin.dashboard.quickActions.moderateListings')}</p>
                {(stats?.pendingListings || 0) > 0 && (
                  <span className="mt-1 inline-block rounded-full bg-primary-100 px-2 py-0.5 text-xs text-primary-700">
                    {stats?.pendingListings}
                  </span>
                )}
              </a>
              <a href="/reports?status=PENDING" className="rounded-lg border border-gray-200 p-4 text-center hover:bg-gray-50">
                <AlertTriangle className="mx-auto h-6 w-6 text-red-600" />
                <p className="mt-2 text-sm font-medium text-gray-700">{t('common.admin.dashboard.quickActions.viewReports')}</p>
                {(stats?.pendingReports || 0) > 0 && (
                  <span className="mt-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
                    {stats?.pendingReports}
                  </span>
                )}
              </a>
              <a href="/categories" className="rounded-lg border border-gray-200 p-4 text-center hover:bg-gray-50">
                <TrendingUp className="mx-auto h-6 w-6 text-green-600" />
                <p className="mt-2 text-sm font-medium text-gray-700">{t('common.admin.dashboard.quickActions.categories')}</p>
              </a>
            </div>
          </div>

          {/* Platform Summary */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900">{t('common.admin.dashboard.summary.title')}</h2>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-sm text-gray-600">{t('common.admin.dashboard.summary.newUsersToday')}</span>
                <span className="text-sm font-semibold text-gray-900">{stats?.newUsersToday || 0}</span>
              </div>
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-sm text-gray-600">{t('common.admin.dashboard.summary.newUsersMonth')}</span>
                <span className="text-sm font-semibold text-gray-900">{stats?.newUsersThisMonth || 0}</span>
              </div>
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-sm text-gray-600">{t('common.admin.dashboard.summary.activeListings')}</span>
                <span className="text-sm font-semibold text-gray-900">{stats?.activeListings || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">{t('common.admin.dashboard.summary.verificationRate')}</span>
                <span className="text-sm font-semibold text-gray-900">
                  {stats?.totalBusinesses ? Math.round((stats.verifiedBusinesses / stats.totalBusinesses) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
