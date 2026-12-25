'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  User as UserIcon,
  Tag,
  MapPin,
  Eye,
  Heart,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { HighlightCard } from '@/components/ads/HighlightCard';
import { adminApi } from '@/lib/api/admin';
import { formatDate, formatPrice } from '@/lib/utils/format';
import type { Listing } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function ListingDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchListing = async () => {
      setLoading(true);
      try {
        const data = await adminApi.getListing(id);
        setListing(data);
      } catch (error) {
        notifyError('load', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchListing();
    }
  }, [id]);

  const handleApprove = async () => {
    if (!listing) return;
    setActionLoading(true);
    try {
      await adminApi.approveListing(listing.id);
      setListing((prev) => (prev ? { ...prev, status: 'ACTIVE' } : prev));
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!listing) return;
    const reason = prompt(t('common.admin.listingDetail.rejectPrompt'))?.trim();
    if (!reason) return;
    setActionLoading(true);
    try {
      await adminApi.rejectListing(listing.id, reason);
      setListing((prev) => (prev ? { ...prev, status: 'REJECTED', rejectionReason: reason } : prev));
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

  if (!listing) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-gray-500">{t('common.admin.listingDetail.notFound')}</p>
          <button
            onClick={() => router.push('/listings')}
            className="mt-4 text-primary-600 hover:text-primary-800"
          >
            {t('common.admin.listingDetail.back')}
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
          onClick={() => router.push('/listings')}
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          {t('common.admin.listingDetail.back')}
        </button>

        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>
                <StatusBadge status={listing.status} />
              </div>
              <p className="text-lg font-semibold text-primary-600 mt-1">
                {formatPrice(listing.price)}
              </p>
              {/* En una reenviada también: es lo que se le pidió corregir. */}
              {listing.rejectionReason && (
                <p className="mt-2 whitespace-pre-line text-sm text-gray-700">
                  <span className="font-medium">{t('common.admin.listingDetail.rejectionReason')}:</span> {listing.rejectionReason}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Image Gallery */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.listingDetail.images')}</h2>
          {listing.images && listing.images.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {listing.images
                .sort((a, b) => a.order - b.order)
                .map((image) => (
                  <img
                    key={image.id}
                    src={image.url}
                    alt={listing.title}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                ))}
            </div>
          ) : (
            <div className="h-48 bg-gray-100 rounded-lg flex items-center justify-center">
              <p className="text-gray-400 text-sm">{t('common.admin.listingDetail.noImages')}</p>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.listingDetail.details')}</h2>

          {listing.description && (
            <div className="mb-6">
              <p className="text-sm font-medium text-gray-500 mb-1">{t('common.admin.listingDetail.description')}</p>
              <p className="text-sm text-gray-900 whitespace-pre-wrap">{listing.description}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start space-x-3">
              <Tag className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.type')}</p>
                <p className="text-sm text-gray-900">{t(`mobile.enums.listingType.${listing.type}`, { defaultValue: listing.type })}</p>
              </div>
            </div>

            {listing.condition && (
              <div className="flex items-start space-x-3">
                <Tag className="h-5 w-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.condition')}</p>
                  <p className="text-sm text-gray-900">{t(`mobile.enums.condition.${listing.condition.toLowerCase()}`, { defaultValue: listing.condition })}</p>
                </div>
              </div>
            )}

            <div className="flex items-start space-x-3">
              <Tag className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.category')}</p>
                <p className="text-sm text-gray-900">{listing.category?.name || t('common.status.notAvailable')}</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.location')}</p>
                <p className="text-sm text-gray-900">{listing.location || t('common.status.notAvailable')}</p>
                {listing.city && <p className="text-sm text-gray-500">{listing.city}</p>}
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Eye className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.views')}</p>
                <p className="text-sm text-gray-900">{listing.views}</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Heart className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.favorites')}</p>
                <p className="text-sm text-gray-900">{listing.favoritesCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Seller Info */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.listingDetail.seller')}</h2>
          <div className="flex items-center space-x-3">
            <UserIcon className="h-5 w-5 text-gray-400" />
            <p className="text-sm text-gray-900">
              {listing.user
                ? `${listing.user.firstName} ${listing.user.lastName}`
                : t('common.status.notAvailable')}
            </p>
          </div>
        </div>

        {/* Actions */}
        {listing.status === 'PENDING_APPROVAL' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.listingDetail.actions')}</h2>
            <div className="flex space-x-3">
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                {actionLoading ? t('common.admin.listingDetail.processing') : t('common.admin.listingDetail.approve')}
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <XCircle className="h-4 w-4 mr-2" />
                {actionLoading ? t('common.admin.listingDetail.processing') : t('common.admin.listingDetail.reject')}
              </button>
            </div>
          </div>
        )}

        {listing.status === 'ACTIVE' && <HighlightCard listingId={listing.id} />}

        {/* Timestamps */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('common.admin.listingDetail.dates')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.created')}</p>
              <p className="text-sm text-gray-900">{formatDate(listing.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t('common.admin.listingDetail.updated')}</p>
              <p className="text-sm text-gray-900">{formatDate(listing.updatedAt)}</p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
