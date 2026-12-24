'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { HighlightCard } from '@/components/ads/HighlightCard';
import apiClient from '@/lib/api/client';
import { useAdminStore } from '@/lib/store/adminStore';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { notifyError } from '@/lib/notify';
import type { Job } from '@/types';

export default function JobDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const id = useParams().id as string;
  const isAdmin = useAdminStore((s) => s.user?.role === 'ADMIN');
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    apiClient
      .get<Job>(`/jobs/${id}`)
      .then((res) => setJob(res.data))
      .catch((error) => notifyError('load', error))
      .finally(() => setLoading(false));
  }, [id]);

  const remove = async () => {
    if (!confirm(t('common.admin.jobs.detail.deleteConfirm'))) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/jobs/${id}`);
      router.push('/jobs');
    } catch (error) {
      notifyError('action', error);
      setDeleting(false);
    }
  };

  const none = t('common.status.notAvailable');
  const lists = job && ([
    ['requirements', job.requirements],
    ['responsibilities', job.responsibilities],
    ['benefits', job.benefits],
  ] as const).filter(([, items]) => items?.length);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <button onClick={() => router.push('/jobs')} className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft className="mr-1 h-4 w-4" />
          {t('common.admin.jobs.detail.back')}
        </button>

        {loading ? (
          <LoadingSpinner />
        ) : !job ? (
          <p className="py-12 text-center text-gray-500">{t('common.admin.jobs.detail.notFound')}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg bg-white p-6 shadow">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
                  <StatusBadge status={job.status} />
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {job.business?.name ?? (job.user ? `${job.user.firstName} ${job.user.lastName}` : none)}
                </p>
              </div>
              {isAdmin && (
                <button onClick={remove} disabled={deleting} className="btn-danger inline-flex items-center">
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t('common.actions.delete')}
                </button>
              )}
            </div>

            <dl className="grid gap-6 rounded-lg bg-white p-6 text-sm shadow md:grid-cols-3">
              {(
                [
                  [t('common.admin.jobs.table.type'), t(`web.enums.jobType.${job.type}`, { defaultValue: job.type })],
                  [t('common.admin.jobs.table.location'), job.isRemote ? t('web.common.remote') : job.location || none],
                  [
                    t(job.type === 'DAILY' ? 'common.admin.jobs.detail.dailyPay' : 'common.admin.jobs.table.salary'),
                    [job.salaryMin, job.salaryMax].filter((v) => v != null).map((v) => formatPrice(Number(v))).join(' – ') || none,
                  ],
                  [t('common.admin.jobs.detail.positions'), job.positions ?? 1],
                  [t('common.admin.jobs.detail.applications'), job._count?.applications ?? 0],
                  [t('common.admin.jobs.table.created'), formatDate(job.createdAt)],
                  ...(job.startDate && job.endDate
                    ? [[t('common.admin.jobs.detail.days'), `${formatDate(job.startDate)} – ${formatDate(job.endDate)}`]]
                    : []),
                ] as [string, string | number][]
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="font-medium text-gray-500">{label}</dt>
                  <dd className="text-gray-900">{value}</dd>
                </div>
              ))}
            </dl>

            {job.status === 'ACTIVE' && <HighlightCard jobId={job.id} />}

            <div className="space-y-6 rounded-lg bg-white p-6 text-sm shadow">
              <div>
                <h2 className="mb-1 font-medium text-gray-500">{t('common.admin.listingDetail.description')}</h2>
                <p className="whitespace-pre-wrap text-gray-900">{job.description}</p>
              </div>
              {lists!.map(([key, items]) => (
                <div key={key}>
                  <h2 className="mb-1 font-medium text-gray-500">{t(`common.admin.jobs.detail.${key}`)}</h2>
                  <ul className="list-disc pl-5 text-gray-900">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
