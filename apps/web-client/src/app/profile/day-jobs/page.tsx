'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BackTitle } from '@/components/common/BackTitle';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { dayJobsApi } from '@/lib/api/jobs';
import { notifyReason } from '@/lib/notify';
import { useRequireLogin } from '@/lib/useRequireLogin';
import { formatDayRange, formatPrice } from '@/lib/utils/format';
import type { Job } from '@/types';

const stateOf = (job: Job) =>
  job.expiresAt && new Date(job.expiresAt) <= new Date() ? 'expired' : job.status === 'ACTIVE' ? 'open' : job.status === 'FILLED' ? 'filled' : 'closed';

/** Trabajos por días que publiqué. */
export default function MyDayJobsPage() {
  const { t } = useTranslation();
  const user = useRequireLogin();
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['dayJobs', 'mine', user?.id], queryFn: dayJobsApi.mine, enabled: !!user });
  const toggle = useMutation({
    mutationFn: ({ id, open }: { id: string; open: boolean }) => dayJobsApi.setOpen(id, open),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dayJobs'] }),
    onError: notifyReason,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackTitle title={t('mobile.dayJobs.mine')} href="/profile" />
        <Link href="/profile/day-jobs/new" className="btn-primary">
          <Plus className="mr-1 h-4 w-4" /> {t('mobile.dayJobs.new')}
        </Link>
      </div>

      {isError ? (
        <div className="mt-6"><ErrorMessage onRetry={refetch} /></div>
      ) : isPending ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : data.length === 0 ? (
        <EmptyState icon={<CalendarDays className="h-8 w-8 text-gray-400" />} title={t('mobile.dayJobs.mineEmpty')} description={t('web.dayJobs.emptyHint')} />
      ) : (
        <ul className="mt-6 space-y-3">
          {data.map((job) => {
            const state = stateOf(job);
            return (
              <li key={job.id} className="rounded-xl bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/jobs/${job.id}`} className="font-semibold text-gray-900 hover:text-primary-600">
                    {job.title}
                  </Link>
                  <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${state === 'open' ? 'bg-primary-50 text-primary-700' : 'bg-gray-100 text-gray-600'}`}>
                    {t(`mobile.dayJobs.state.${state}`)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {job.startDate && job.endDate ? `${formatDayRange(job.startDate, job.endDate)} · ` : ''}
                  {t('mobile.dayJobs.people', { count: job.positions ?? 1 })} ·{' '}
                  {job.salaryMin ? t('mobile.dayJobs.perDay', { amount: formatPrice(job.salaryMin) }) : t('mobile.dayJobs.payToAgree')}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/profile/day-jobs/${job.id}`} className="btn-primary px-3 py-1.5 text-xs">
                    {t('mobile.dayJobs.interested', { count: job._count?.applications ?? 0 })}
                  </Link>
                  <Link href={`/profile/day-jobs/${job.id}/edit`} className="btn-secondary px-3 py-1.5 text-xs">
                    {t(state === 'expired' ? 'mobile.dayJobs.repeat' : 'common.actions.edit')}
                  </Link>
                  {state !== 'expired' && (
                    <button className="btn-secondary px-3 py-1.5 text-xs" disabled={toggle.isPending} onClick={() => toggle.mutate({ id: job.id, open: state !== 'open' })}>
                      {t(state === 'open' ? 'mobile.dayJobs.close' : 'mobile.dayJobs.reopen')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
