'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, MapPin, Clock, Briefcase, DollarSign, Building2, Globe,
  Share2, CheckCircle, MessageCircle, Flag,
} from 'lucide-react';
import { jobsApi } from '@/lib/api/jobs';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatRelativeDate, formatDayRange, formatSalary } from '@/lib/utils/format';
import { notifyError, notifyReason } from '@/lib/notify';
import { sharePage } from '@/lib/share';
import { useAuthStore } from '@/lib/store/authStore';
import { ReportDialog } from '@/components/common/ReportDialog';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import type { Job } from '@/types';

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  // Estado de mi respuesta; null = todavía ninguna
  const [applied, setApplied] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState('');
  const [applyLoading, setApplyLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reporting, setReporting] = useState(false);

  const fetchJob = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await jobsApi.getById(params.id as string);
      setJob(data);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  const userId = user?.id;
  useEffect(() => {
    setApplied(null);
    if (!userId) return;
    jobsApi
      .getMyApplication(params.id as string)
      .then((r) => setApplied(r.status))
      .catch((e) => notifyError('load', e));
  }, [params.id, userId]);

  const loginFirst = () => router.push(`/login?redirect=/jobs/${params.id}`);

  const handleApply = async () => {
    setApplyLoading(true);
    try {
      await jobsApi.apply(job!.id, { coverLetter: message.trim() || undefined });
      setApplied('PENDING');
      setWriting(false);
    } catch (e) {
      notifyReason(e);
    }
    setApplyLoading(false);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  if (loadFailed || !job) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorMessage onRetry={fetchJob} />
      </div>
    );
  }

  const isDaily = job.type === 'DAILY';
  const isOwn = !!userId && (job.business?.userId ?? job.userId) === userId;
  const isOpen = job.status === 'ACTIVE' && !(job.expiresAt && new Date(job.expiresAt) <= new Date());

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> {t('web.common.back')}
      </button>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              {job.business && (
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-primary-100 text-xl font-bold text-primary-600">
                  {job.business.name.charAt(0)}
                </div>
              )}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
                {job.business && (
                  <Link href={`/businesses/${job.business.slug ?? job.business.id}`} className="text-sm text-primary-600 hover:underline">
                    {job.business.name}
                  </Link>
                )}
                {!job.business && job.user && (
                  <Link href={`/users/${job.user.id}`} className="text-sm text-primary-600 hover:underline">
                    {job.user.firstName} {job.user.lastName}
                  </Link>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {job.type && (
                    <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                      {t(`web.enums.jobType.${job.type}`, { defaultValue: job.type })}
                    </span>
                  )}
                  {isDaily && (
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                      {t('mobile.dayJobs.people', { count: job.positions ?? 1 })}
                    </span>
                  )}
                  {job.includesMeals && (
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">{t('mobile.dayJobs.meals')}</span>
                  )}
                  {job.includesTransport && (
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">{t('mobile.dayJobs.transport')}</span>
                  )}
                  {job.isRemote && (
                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                      {t('web.common.remote')}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                  {job.startDate && job.endDate && (
                    <span>{formatDayRange(job.startDate, job.endDate)}</span>
                  )}
                  {job.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" /> {job.location}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" /> {formatRelativeDate(job.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t('web.jobDetail.description')}</h2>
            <div className="mt-3 whitespace-pre-line text-gray-600">{job.description}</div>
          </div>

          {/* Requirements, responsibilities and benefits */}
          {([
            ['web.jobDetail.requirements', job.requirements],
            ['web.jobDetail.responsibilities', job.responsibilities],
            ['web.jobDetail.benefits', job.benefits],
          ] as const).map(([titleKey, items]) =>
            items && items.length > 0 ? (
              <div key={titleKey} className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900">{t(titleKey)}</h2>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-600">
                  {items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Salary */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900">{t(isDaily ? 'mobile.dayJobs.pay' : 'web.jobDetail.salary')}</h3>
            <div className="mt-2 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-gray-400" />
              <span className="text-xl font-bold text-primary-600">
                {formatSalary(job, t) || t('web.jobDetail.negotiable')}
              </span>
            </div>
          </div>

          {/* Apply */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            {isOwn ? (
              isDaily && (
                <Link href={`/profile/day-jobs/${job.id}`} className="btn-primary w-full py-2.5">
                  {t('mobile.dayJobs.seeInterested')}
                </Link>
              )
            ) : applied ? (
              <div className="flex items-center justify-center gap-2 rounded-lg bg-green-50 py-3 text-sm font-medium text-green-700">
                <CheckCircle className="h-4 w-4" />
                {isDaily && applied === 'PENDING' ? t('web.dayJobs.interestSent') : t(`mobile.jobDetail.applied.${applied}`, { defaultValue: t('web.jobDetail.applied') })}
              </div>
            ) : !isOpen ? (
              <p className="rounded-lg bg-gray-100 py-3 text-center text-sm font-medium text-gray-600">{t('mobile.jobDetail.closed')}</p>
            ) : writing ? (
              <div>
                <label className="text-sm font-medium text-gray-700">
                  {t(isDaily ? 'mobile.dayJobs.message' : 'mobile.jobDetail.coverLetter')}
                  <textarea
                    className="input-field mt-1"
                    rows={4}
                    maxLength={2000}
                    placeholder={t(isDaily ? 'mobile.dayJobs.messagePlaceholder' : 'mobile.jobDetail.coverLetterPlaceholder')}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </label>
                {isDaily && <p className="mt-1 text-xs text-gray-500">{t('mobile.dayJobs.adultsOnly')}</p>}
                <button onClick={handleApply} disabled={applyLoading} className="btn-primary mt-3 w-full py-2.5">
                  {applyLoading ? t('web.jobDetail.sending') : t('common.actions.submit')}
                </button>
              </div>
            ) : (
              <button onClick={() => (user ? setWriting(true) : loginFirst())} className="btn-primary w-full py-2.5">
                {t(isDaily ? 'mobile.dayJobs.interestedAction' : 'web.jobDetail.apply')}
              </button>
            )}
            {isDaily && !isOwn && job.user && (
              <button onClick={() => (user ? router.push(`/messages/${job.user!.id}`) : loginFirst())} className="btn-secondary mt-3 w-full">
                <MessageCircle className="mr-2 h-4 w-4" /> {t('mobile.dayJobs.chat')}
              </button>
            )}
            <button onClick={() => sharePage(job.title)} className="btn-secondary mt-3 w-full flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" /> {t('web.common.share')}
            </button>
            {isDaily && !isOwn && <p className="mt-4 text-xs text-gray-500">{t('mobile.dayJobs.safety')}</p>}
          </div>

          {/* Company */}
          {job.business && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-500">{t('web.jobDetail.company')}</h3>
              <div className="mt-3">
                <Link
                  href={`/businesses/${job.business.slug ?? job.business.id}`}
                  className="flex items-center gap-3 hover:bg-gray-50 -m-2 p-2 rounded-lg transition"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-sm font-bold text-primary-600">
                    {job.business.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{job.business.name}</p>
                  </div>
                </Link>
              </div>
            </div>
          )}

          {!isOwn && (
            <button
              type="button"
              onClick={() => (user ? setReporting(true) : loginFirst())}
              className="flex w-full items-center justify-center gap-2 py-2 text-sm text-gray-500 hover:text-red-600"
            >
              <Flag className="h-4 w-4" /> {t('mobile.report.action')}
            </button>
          )}
        </div>
      </div>
      {reporting && <ReportDialog jobId={job.id} onClose={() => setReporting(false)} />}
    </div>
  );
}
