'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BackTitle } from '@/components/common/BackTitle';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DayJobForm } from '@/components/jobs/DayJobForm';
import { dayJobsApi } from '@/lib/api/jobs';
import { useRequireLogin } from '@/lib/useRequireLogin';

export default function EditDayJobPage() {
  const { t } = useTranslation();
  const id = useParams().id as string;
  const user = useRequireLogin();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['dayJobs', 'mine', user?.id], queryFn: dayJobsApi.mine, enabled: !!user });
  const job = data?.find((j) => j.id === id);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <BackTitle title={t('mobile.dayJobs.edit')} href="/profile/day-jobs" />
      {job ? (
        <DayJobForm job={job} />
      ) : isPending ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : (
        <div className="mt-6"><ErrorMessage message={isError ? undefined : t('web.dayJobs.notFound')} onRetry={isError ? refetch : undefined} /></div>
      )}
    </div>
  );
}
