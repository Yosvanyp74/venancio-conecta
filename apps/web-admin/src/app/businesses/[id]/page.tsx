'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Star,
  CheckCircle,
  XCircle,
  Globe,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { PlanCard } from '@/components/businesses/PlanCard';
import { adminApi } from '@/lib/api/admin';
import { formatDate } from '@/lib/utils/format';
import type { Business } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function BusinessDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchBusiness = async () => {
      setLoading(true);
      try {
        const data = await adminApi.getBusiness(id);
        setBusiness(data);
      } catch (error) {
        notifyError('load', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchBusiness();
    }
  }, [id]);

  const handleVerify = async () => {
    if (!business) return;
    setActionLoading(true);
    try {
      await adminApi.verifyBusiness(business.id);
      setBusiness((prev) => (prev ? { ...prev, status: 'VERIFIED', isVerified: true } : prev));
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!business) return;
    const reason = prompt(t('common.admin.businessDetail.rejectPrompt'))?.trim();
    if (!reason) return;
    setActionLoading(true);
    try {
      await adminApi.rejectBusiness(business.id, reason);
      setBusiness((prev) => (prev ? { ...prev, status: 'REJECTED' } : prev));
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <LoadingSpinner />
      </AdminLayout>
    );
  }

  if (!business) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-gray-500">{t('common.admin.businessDetail.notFound')}</p>
          <button
            onClick={() => router.push('/businesses')}
            className="mt-4 text-primary-600 hover:text-primary-800"
          >
            {t('common.admin.businessDetail.back')}
          </button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Back Button */}
        <button
          onClick={() => router.push('/businesses')}
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          {t('common.admin.businessDetail.back')}
        </button>

        {/* Business Header Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              {business.logo ? (
                <img
                  src={business.logo}
                  alt={business.name}
                  className="h-16 w-16 rounded-lg object-cover"
                />
              ) : (
                <div className="h-16 w-16 rounded-lg bg-gray-200 flex items-center justify-center">
                  <Building2 className="h-8 w-8 text-gray-400" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-bold text-gray-900 truncate">{business.name}</h1>
                {business.verifiedAt && (
                  <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">/{business.slug}</p>
              <div className="flex items-center space-x-3 mt-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  {t(`mobile.enums.businessType.${business.businessType}`, { defaultValue: business.businessType })}
                </span>
                <StatusBadge status={business.status} />
              </div>
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.businessDetail.info')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start space-x-3">
              <Building2 className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.businessDetail.owner')}</p>
                <p className="text-sm text-gray-900">{business.owner ? `${business.owner.firstName} ${business.owner.lastName}` : t('common.status.notAvailable')}</p>
                <p className="text-sm text-gray-500">{business.owner?.email || t('common.status.notAvailable')}</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Mail className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.businessDetail.email')}</p>
                <p className="text-sm text-gray-900">{business.email || t('common.status.notAvailable')}</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Phone className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.businessDetail.phone')}</p>
                <p className="text-sm text-gray-900">{business.phone || t('common.status.notAvailable')}</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Globe className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.businessDetail.website')}</p>
                {business.website ? (
                  <a
                    href={business.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary-600 hover:text-primary-800"
                  >
                    {business.website}
                  </a>
                ) : (
                  <p className="text-sm text-gray-900">{t('common.status.notAvailable')}</p>
                )}
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.businessDetail.address')}</p>
                <p className="text-sm text-gray-900">{business.address || t('common.status.notAvailable')}</p>
                {business.city && <p className="text-sm text-gray-500">{business.city}</p>}
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.businessDetail.created')}</p>
                <p className="text-sm text-gray-900">{formatDate(business.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg shadow p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Star className="h-5 w-5 text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {business.averageRating?.toFixed(1) || t('common.status.notAvailable')}
            </p>
            <p className="text-xs text-gray-500">{t('common.admin.businessDetail.rating')}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{business.totalReviews ?? 0}</p>
            <p className="text-xs text-gray-500">{t('common.admin.businessDetail.reviews')}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{business.totalFollowers ?? 0}</p>
            <p className="text-xs text-gray-500">{t('common.admin.businessDetail.followers')}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{business._count?.listings ?? 0}</p>
            <p className="text-xs text-gray-500">{t('common.admin.businessDetail.listings')}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{business._count?.events ?? 0}</p>
            <p className="text-xs text-gray-500">{t('common.admin.businessDetail.events')}</p>
          </div>
        </div>

        <PlanCard business={business} onChange={(plan) => setBusiness((prev) => (prev ? { ...prev, ...plan } : prev))} />

        {/* Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.businessDetail.actions')}</h2>
          <div className="flex space-x-3">
            {business.status !== 'VERIFIED' && (
              <button
                onClick={handleVerify}
                disabled={actionLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                {actionLoading ? t('common.admin.businessDetail.processing') : t('common.admin.businessDetail.verify')}
              </button>
            )}
            <button
              onClick={handleReject}
              disabled={actionLoading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircle className="h-4 w-4 mr-2" />
              {actionLoading ? t('common.admin.businessDetail.processing') : t('common.admin.businessDetail.reject')}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
