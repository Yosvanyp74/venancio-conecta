'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, ChevronLeft, ChevronRight, Eye, Ban, CheckCircle } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatDate } from '@/lib/utils/format';
import type { User, PaginatedResponse } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function UsersPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  const page = Number(searchParams.get('page') || '1');
  const search = searchParams.get('search') || '';
  const role = searchParams.get('role') || '';
  const status = searchParams.get('status') || '';

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (key !== 'page') {
        params.set('page', '1');
      }
      router.push(`/users?${params.toString()}`);
    },
    [searchParams, router],
  );

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const params: Record<string, unknown> = { page, limit: 20 };
        if (search) params.search = search;
        if (role) params.role = role;
        if (status) params.status = status;

        const res: PaginatedResponse<User> = await adminApi.getUsers(params);
        setUsers(res.data);
        setTotalPages(res.meta.totalPages);
        setTotal(res.meta.total);
      } catch (error) {
        notifyError('load', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [page, search, role, status]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.users.title')}</h1>
            <p className="mt-1 text-sm text-gray-500">{t('common.admin.users.total', { total })}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 rounded-lg bg-white p-4 shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={t('common.admin.users.searchPlaceholder')}
              defaultValue={search}
              onChange={(e) => updateParam('search', e.target.value)}
              className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>

          <select
            value={role}
            onChange={(e) => updateParam('role', e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            aria-label={t('common.admin.users.roleFilter')}
            title={t('common.admin.users.roleFilter')}
          >
            <option value="">{t('common.admin.users.roleAll')}</option>
            <option value="USER">{t('common.admin.users.roleUser')}</option>
            <option value="ADMIN">{t('common.admin.users.roleAdmin')}</option>
            <option value="MODERATOR">{t('common.admin.users.roleModerator')}</option>
            <option value="BUSINESS">{t('common.admin.users.roleBusinessOwner')}</option>
          </select>

          <select
            value={status}
            onChange={(e) => updateParam('status', e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            aria-label={t('common.admin.users.statusFilter')}
            title={t('common.admin.users.statusFilter')}
          >
            <option value="">{t('common.admin.users.statusAll')}</option>
            <option value="ACTIVE">{t('common.admin.users.statusActive')}</option>
            <option value="SUSPENDED">{t('common.admin.users.statusSuspended')}</option>
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : (
          <div className="overflow-hidden rounded-lg bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.users.table.name')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.users.table.phone')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.users.table.role')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.users.table.status')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.users.table.created')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.users.table.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {user.phone || t('common.status.notAvailable')}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <StatusBadge status={user.role} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <button
                          onClick={() => router.push(`/users/${user.id}`)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-primary-600 hover:bg-primary-50"
                        >
                          <Eye className="h-4 w-4" />
                          {t('common.admin.users.view')}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-500">
                        {t('common.admin.users.empty')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-3">
                <button
                  onClick={() => updateParam('page', String(page - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t('common.admin.pagination.previous')}
                </button>
                <span className="text-sm text-gray-600">
                  {t('common.admin.pagination.pageOf', { page, totalPages, total })}
                </span>
                <button
                  onClick={() => updateParam('page', String(page + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t('common.admin.pagination.next')}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
