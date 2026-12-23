'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, User, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BackTitle } from '@/components/common/BackTitle';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { SafeImage } from '@/components/common/SafeImage';
import { dayJobsApi } from '@/lib/api/jobs';
import { notifyReason } from '@/lib/notify';
import { useRequireLogin } from '@/lib/useRequireLogin';
import { formatRelativeDate } from '@/lib/utils/format';

/** Personas interesadas en un trabajo por días: se habla por el chat y se acepta o no. */
export default function DayJobApplicantsPage() {
  const { t } = useTranslation();
  const id = useParams().id as string;
  const user = useRequireLogin();
  const queryClient = useQueryClient();
  const mine = useQuery({ queryKey: ['dayJobs', 'mine', user?.id], queryFn: dayJobsApi.mine, enabled: !!user });
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['dayJobs', 'applicants', id, user?.id],
    queryFn: () => dayJobsApi.applicants(id),
    enabled: !!user,
  });
  const answer = useMutation({
    mutationFn: ({ applicationId, status }: { applicationId: string; status: 'ACCEPTED' | 'REJECTED' }) => dayJobsApi.answer(applicationId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dayJobs'] }),
    onError: notifyReason,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <BackTitle title={mine.data?.find((j) => j.id === id)?.title ?? t('mobile.dayJobs.seeInterested')} href="/profile/day-jobs" />
      {isError ? (
        <div className="mt-6"><ErrorMessage onRetry={refetch} /></div>
      ) : isPending ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : data.data.length === 0 ? (
        <EmptyState icon={<Users className="h-8 w-8 text-gray-400" />} title={t('mobile.dayJobs.noInterested')} description={t('web.dayJobs.noInterestedHint')} />
      ) : (
        <ul className="mt-6 space-y-3">
          {data.data.map((a) => (
            <li key={a.id} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                {a.user.avatar ? (
                  <SafeImage src={a.user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100">
                    <User className="h-5 w-5 text-primary-600" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <Link href={`/users/${a.user.id}`} className="font-medium text-gray-900 hover:text-primary-600">{a.user.firstName} {a.user.lastName}</Link>
                  <p className="text-xs text-gray-500">{formatRelativeDate(a.createdAt)}</p>
                </div>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {t(`marketplace.applicationStatus.${a.status}`, { defaultValue: a.status })}
                </span>
              </div>
              {a.coverLetter && <p className="mt-3 whitespace-pre-line text-sm text-gray-700">{a.coverLetter}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/messages/${a.user.id}`} className="btn-secondary px-3 py-1.5 text-xs">
                  <MessageCircle className="mr-1 h-3.5 w-3.5" /> {t('mobile.dayJobs.chat')}
                </Link>
                {(['ACCEPTED', 'REJECTED'] as const).map((status) => (
                  <button
                    key={status}
                    className={`${status === 'ACCEPTED' ? 'btn-primary' : 'btn-secondary'} px-3 py-1.5 text-xs`}
                    disabled={a.status === status || answer.isPending}
                    onClick={() => answer.mutate({ applicationId: a.id, status })}
                  >
                    {t(status === 'ACCEPTED' ? 'mobile.dayJobs.accept' : 'mobile.dayJobs.reject')}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
