'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Mail, Phone, Calendar, Shield, Ban, CheckCircle } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatDate, formatDateTime } from '@/lib/utils/format';
import type { User } from '@/types';
import { useTranslation } from 'react-i18next';

export default function UserDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        const data = await adminApi.getUser(id);
        setUser(data);
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  const handleSuspend = async () => {
    if (!user) return;
    setActionLoading(true);
    try {
      await adminApi.suspendUser(user.id, t('common.admin.userDetail.suspendReason'));
      setUser({ ...user, isActive: false });
    } catch (error) {
      console.error('Error suspending user:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!user) return;
    setActionLoading(true);
    try {
      await adminApi.activateUser(user.id);
      setUser({ ...user, isActive: true });
    } catch (error) {
      console.error('Error activating user:', error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <LoadingSpinner size="lg" className="py-20" />
      </AdminLayout>
    );
  }

  if (!user) {
    return (
      <AdminLayout>
        <div className="py-20 text-center text-gray-500">{t('common.admin.userDetail.notFound')}</div>
      </AdminLayout>
    );
  }

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Back button */}
        <button
          onClick={() => router.push('/users')}
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.admin.userDetail.back')}
        </button>

        {/* User card */}
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <div className="flex items-center gap-6">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={`${user.firstName} ${user.lastName}`}
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-2xl font-bold text-primary-700">
                {initials}
              </div>
            )}
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">
                {user.firstName} {user.lastName}
              </h1>
              <p className="mt-1 text-sm text-gray-500">{user.email}</p>
              <div className="mt-2 flex items-center gap-3">
                <StatusBadge status={user.role} />
                <StatusBadge status={user.isActive ? 'ACTIVE' : 'SUSPENDED'} />
              </div>
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <Mail className="h-5 w-5" />
              <span className="text-sm font-medium">{t('common.admin.userDetail.email')}</span>
            </div>
            <p className="mt-2 text-sm text-gray-900">{user.email}</p>
          </div>

          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <Phone className="h-5 w-5" />
              <span className="text-sm font-medium">{t('common.admin.userDetail.phone')}</span>
            </div>
            <p className="mt-2 text-sm text-gray-900">{user.phone || t('common.notAvailable')}</p>
          </div>

          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <Shield className="h-5 w-5" />
              <span className="text-sm font-medium">{t('common.admin.userDetail.role')}</span>
            </div>
            <p className="mt-2 text-sm text-gray-900">{user.role.replace(/_/g, ' ')}</p>
          </div>

          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <Mail className="h-5 w-5" />
              <span className="text-sm font-medium">{t('common.admin.userDetail.emailVerified')}</span>
            </div>
            <p className="mt-2 text-sm text-gray-900">
              {user.isEmailVerified ? t('common.admin.userDetail.emailVerifiedYes') : t('common.admin.userDetail.emailVerifiedNo')}
            </p>
          </div>

          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <Calendar className="h-5 w-5" />
              <span className="text-sm font-medium">{t('common.admin.userDetail.created')}</span>
            </div>
            <p className="mt-2 text-sm text-gray-900">{formatDate(user.createdAt)}</p>
          </div>

          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <Calendar className="h-5 w-5" />
              <span className="text-sm font-medium">{t('common.admin.userDetail.updated')}</span>
            </div>
            <p className="mt-2 text-sm text-gray-900">{formatDateTime(user.updatedAt)}</p>
          </div>
        </div>

        {/* Stats row */}
        {user._count && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-lg bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-gray-500">{t('common.admin.userDetail.stats.listings')}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{user._count.listings}</p>
            </div>
            <div className="rounded-lg bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-gray-500">{t('common.admin.userDetail.stats.reviews')}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{user._count.reviews}</p>
            </div>
            <div className="rounded-lg bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-gray-500">{t('common.admin.userDetail.stats.messages')}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{user._count.sentMessages}</p>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-4">
          {user.isActive ? (
            <button
              onClick={handleSuspend}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              <Ban className="h-4 w-4" />
              {actionLoading ? t('common.admin.userDetail.processing') : t('common.admin.userDetail.suspend')}
            </button>
          ) : (
            <button
              onClick={handleActivate}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
            >
              <CheckCircle className="h-4 w-4" />
              {actionLoading ? t('common.admin.userDetail.processing') : t('common.admin.userDetail.activate')}
            </button>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
