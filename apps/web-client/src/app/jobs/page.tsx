'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, Briefcase, Plus } from 'lucide-react';
import { jobsApi } from '@/lib/api/jobs';
import { AdBanner } from '@/components/ads/AdBanner';
import { JobCard } from '@/components/jobs/JobCard';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { JOB_TYPES } from '@/lib/utils/constants';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import type { Job } from '@/types';

export default function JobsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const page = Number(searchParams.get('page')) || 1;
  const search = searchParams.get('q') || '';
  const type = searchParams.get('type') || '';

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const params: Record<string, any> = { page, limit: 12 };
      if (search) params.search = search;
      if (type) params.type = type;
      const res = await jobsApi.getAll(params);
      setJobs(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setJobs([]);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [page, search, type]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const updateParam = (key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) p.set(key, value); else p.delete(key);
    p.delete('page');
    router.push(`/jobs?${p.toString()}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('web.jobs.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('web.jobs.subtitle')}</p>
        </div>
        <Link href="/profile/day-jobs/new" className="btn-primary">
          <Plus className="mr-1 h-4 w-4" /> {t('web.dayJobs.publish')}
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            defaultValue={search}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParam('q', (e.target as HTMLInputElement).value);
            }}
            className="input-field pl-10"
            placeholder={t('web.jobs.searchPlaceholder')}
          />
        </div>
        <select
          value={type}
          onChange={(e) => updateParam('type', e.target.value)}
          className="input-field sm:w-48"
          aria-label={t('web.jobs.filterByType')}
          title={t('web.jobs.filterByType')}
        >
          <option value="">{t('web.jobs.allTypes')}</option>
          {JOB_TYPES.map((jt) => (
            <option key={jt.value} value={jt.value}>{t(`web.enums.jobType.${jt.value}`)}</option>
          ))}
        </select>
      </div>

      <AdBanner placement="JOBS" className="mt-8" />

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : loadFailed ? (
        <div className="mt-8">
          <ErrorMessage onRetry={fetchJobs} />
        </div>
      ) : jobs.length > 0 ? (
        <>
          <div className="mt-8 space-y-4">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-8">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', String(p));
                  router.push(`/jobs?${params.toString()}`);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={<Briefcase className="h-8 w-8 text-gray-400" />}
          title={t('web.jobs.emptyTitle')}
          description={t('web.jobs.emptyDescription')}
        />
      )}
    </div>
  );
}
