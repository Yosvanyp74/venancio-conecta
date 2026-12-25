'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatDate, formatPrice } from '@/lib/utils/format';
import type { Listing, PaginatedResponse } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function ListingsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusTabs = [
    { label: t('common.admin.listings.tabs.all'), value: '' },
    { label: t('common.admin.listings.tabs.pending'), value: 'PENDING_APPROVAL' },
    { label: t('common.admin.listings.tabs.active'), value: 'ACTIVE' },
    { label: t('common.admin.listings.tabs.rejected'), value: 'REJECTED' },
  ];


  const page = Number(searchParams.get('page') || '1');
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [actionLoadingId, setActionLoadingId] = useState<string>('');

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (key !== 'page') {
        params.delete('page');
      }
      router.push(`/listings?${params.toString()}`);
    },
    [searchParams, router],
  );

  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      try {
        const res: PaginatedResponse<Listing> = await adminApi.getListings({
          page,
          limit: 20,
          search: search || undefined,
          status: status || undefined,
        });
        setListings(res.data);
        setTotal(res.meta.total);
        setTotalPages(res.meta.totalPages);
      } catch (error) {
        notifyError('load', error);
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, [page, search, status]);

  const handleApprove = async (id: string) => {
    setActionLoadingId(id);
    try {
      await adminApi.approveListing(id);
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status: 'ACTIVE' } : l)),
      );
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoadingId('');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt(t('common.admin.listings.rejectPrompt'))?.trim();
    if (!reason) return;
    setActionLoadingId(id);
    try {
      await adminApi.rejectListing(id, reason);
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status: 'REJECTED' } : l)),
      );
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoadingId('');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.listings.title')}</h1>
          <span className="text-sm text-gray-500">{t('common.admin.listings.total', { total })}</span>
        </div>

        {/* Status Tabs */}
        <div className="flex space-x-1 border-b border-gray-200">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => updateParam('status', tab.value)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                status === tab.value
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t('common.admin.listings.searchPlaceholder')}
            defaultValue={search}
            onChange={(e) => {
              const value = e.target.value;
              if (value.length === 0 || value.length >= 2) {
                updateParam('search', value);
              }
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Table */}
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.listing')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.user')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.price')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.status')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.views')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.created')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.admin.listings.table.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {listings.map((listing) => (
                    <tr key={listing.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 flex-shrink-0">
                            {listing.images && listing.images.length > 0 ? (
                              <img
                                className="h-10 w-10 rounded-lg object-cover"
                                src={listing.images[0].url}
                                alt={listing.title}
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-lg bg-gray-200 flex items-center justify-center">
                                <span className="text-gray-500 text-sm font-medium">
                                  {listing.title.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {listing.title}
                            </div>
                            <div className="text-sm text-gray-500">
                              {listing.category?.name || t('common.status.notAvailable')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {listing.user
                          ? `${listing.user.firstName} ${listing.user.lastName}`
                          : t('common.status.notAvailable')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPrice(listing.price)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={listing.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {listing.views}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(listing.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {listing.status === 'PENDING_APPROVAL' && (
                            <>
                              <button
                                onClick={() => handleApprove(listing.id)}
                                disabled={actionLoadingId === listing.id}
                                className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                title={t('common.admin.listings.approve')}
                              >
                                <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                {t('common.admin.listings.approve')}
                              </button>
                              <button
                                onClick={() => handleReject(listing.id)}
                                disabled={actionLoadingId === listing.id}
                                className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                title={t('common.admin.listings.reject')}
                              >
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                                {t('common.admin.listings.reject')}
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => router.push(`/listings/${listing.id}`)}
                            className="text-primary-600 hover:text-primary-800 transition-colors"
                            title={t('common.admin.listings.viewDetail')}
                          >
                            <Eye className="h-5 w-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {listings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                        {t('common.admin.listings.empty')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-3 border-t border-gray-200 bg-gray-50">
                <span className="text-sm text-gray-700">
                  {t('common.admin.pagination.pageOf', { page, totalPages, total })}
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => updateParam('page', String(page - 1))}
                    disabled={page <= 1}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    {t('common.admin.pagination.previous')}
                  </button>
                  <button
                    onClick={() => updateParam('page', String(page + 1))}
                    disabled={page >= totalPages}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t('common.admin.pagination.next')}
                    <ChevronRight className="h-4 w-4 ml-1" />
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
