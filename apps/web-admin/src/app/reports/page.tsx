'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, CheckCircle, XCircle, AlertTriangle, Trash2 } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatDate } from '@/lib/utils/format';
import type { Report, PaginatedResponse } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError, notifyMessage } from '@/lib/notify';

type StatusFilter = 'all' | 'PENDING' | 'RESOLVED' | 'DISMISSED';

export default function ReportsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusTabs: { label: string; value: StatusFilter }[] = [
    { label: t('common.admin.reports.tabs.all'), value: 'all' },
    { label: t('common.admin.reports.tabs.pending'), value: 'PENDING' },
    { label: t('common.admin.reports.tabs.resolved'), value: 'RESOLVED' },
    { label: t('common.admin.reports.tabs.dismissed'), value: 'DISMISSED' },
  ];


  const page = Number(searchParams.get('page') || '1');
  const statusFilter = (searchParams.get('status') as StatusFilter) || 'all';

  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== 'all') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (key !== 'page') {
        params.set('page', '1');
      }
      router.push(`/reports?${params.toString()}`);
    },
    [searchParams, router],
  );

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, limit: 10 };
      if (statusFilter !== 'all') params.status = statusFilter;

      const res: PaginatedResponse<Report> = await adminApi.getReports(params);
      setReports(res.data);
      setTotalPages(res.meta.totalPages);
      setTotal(res.meta.total);
    } catch (error) {
      notifyError('load', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleResolve = async (id: string) => {
    const resolution = window.prompt(t('common.admin.reports.resolvePrompt'));
    if (!resolution) return;
    if (resolution.trim().length < 10) {
      notifyMessage(t('web.admin.reports.resolutionTooShort'));
      return;
    }

    setActionLoadingId(id);
    try {
      await adminApi.resolveReport(id, { resolution: resolution.trim() });
      await fetchReports();
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDismiss = async (id: string) => {
    const reason = window.prompt(t('common.admin.reports.dismissPrompt'));
    if (!reason) return;

    setActionLoadingId(id);
    try {
      await adminApi.dismissReport(id);
      await fetchReports();
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoadingId(null);
    }
  };

  // La denuncia se borra con el empleo: por eso se avisa antes.
  const handleDeleteJob = async (report: Report) => {
    if (!report.job || !window.confirm(t('common.admin.reports.deleteJobConfirm', { title: report.job.title }))) return;
    setActionLoadingId(report.id);
    try {
      await adminApi.deleteJob(report.job.id);
      await fetchReports();
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Las demás denuncias del mismo anuncio quedan resueltas a la vez.
  const handleDeleteListing = async (report: Report) => {
    if (!report.listing || !window.confirm(t('common.admin.reports.deleteListingConfirm', { title: report.listing.title }))) return;
    setActionLoadingId(report.id);
    try {
      await adminApi.deleteListing(report.listing.id);
      await fetchReports();
    } catch (error) {
      notifyError('action', error);
    } finally {
      setActionLoadingId(null);
    }
  };

  const truncate = (text: string, max: number) =>
    text.length > max ? `${text.slice(0, max)}…` : text;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.reports.title')}</h1>
            <p className="mt-1 text-sm text-gray-500">{t('common.admin.reports.total', { total })}</p>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => updateParam('status', tab.value)}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                statusFilter === tab.value
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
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
                      {t('common.admin.reports.table.reportedBy')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.reports.table.reason')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.reports.table.content')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.reports.table.target')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.reports.table.status')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.reports.table.date')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t('common.admin.reports.table.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {report.reporter
                            ? `${report.reporter.firstName} ${report.reporter.lastName}`
                            : t('common.admin.reports.unknownReporter')}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="inline-flex items-center rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-800">
                          {t(`mobile.report.types.${report.type}`, { defaultValue: report.reason })}
                        </span>
                      </td>
                      <td className="max-w-xs px-6 py-4 text-sm text-gray-500">
                        {report.description ? truncate(report.description, 60) : t('common.status.notAvailable')}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {report.job && <span className="text-gray-900">{truncate(report.job.title, 40)}</span>}
                        {report.listing && (
                          <Link href={`/listings/${report.listing.id}`} className="font-medium text-primary-700 hover:underline">
                            {truncate(report.listing.title, 40)}
                          </Link>
                        )}
                        {report.listing?.deletedAt && <span className="ml-1">({t('common.admin.reports.listingDeleted')})</span>}
                        <span className="ml-1 text-gray-400">
                          #{(report.listingId ?? report.userId ?? report.businessId ?? report.reviewId ?? report.messageId ?? report.jobId ?? report.id).slice(0, 8)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <StatusBadge status={report.status} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {formatDate(report.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        {report.status === 'PENDING' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleResolve(report.id)}
                              disabled={actionLoadingId === report.id}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-green-600 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <CheckCircle className="h-4 w-4" />
                              {t('common.admin.reports.resolve')}
                            </button>
                            <button
                              onClick={() => handleDismiss(report.id)}
                              disabled={actionLoadingId === report.id}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <XCircle className="h-4 w-4" />
                              {t('common.admin.reports.dismiss')}
                            </button>
                            {report.listing && !report.listing.deletedAt && (
                              <button
                                onClick={() => handleDeleteListing(report)}
                                disabled={actionLoadingId === report.id}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 className="h-4 w-4" />
                                {t('common.admin.reports.deleteListing')}
                              </button>
                            )}
                            {report.job && (
                              <button
                                onClick={() => handleDeleteJob(report)}
                                disabled={actionLoadingId === report.id}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 className="h-4 w-4" />
                                {t('common.admin.reports.deleteJob')}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">
                            {report.resolution || t('common.admin.reports.noDetails')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {reports.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                        {t('common.admin.reports.empty')}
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
