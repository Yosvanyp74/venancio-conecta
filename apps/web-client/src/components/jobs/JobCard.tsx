'use client';
import Link from 'next/link';
import { Briefcase, MapPin, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SafeImage } from '@/components/common/SafeImage';
import { formatRelativeDate, formatDayRange, formatSalary } from '@/lib/utils/format';
import type { Job } from '@/types';

export function JobCard({ job }: { job: Job }) {
  const { t } = useTranslation();
  const salary = formatSalary(job, t);
  return <Link href={'/jobs/' + job.id} className="interactive-card group block h-full p-4">
    <div className="flex items-start gap-3"><div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-primary-50">{job.business?.logo ? <SafeImage src={job.business.logo} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center"><Briefcase className="h-5 w-5 text-primary-600" /></span>}</div><div className="min-w-0 flex-1"><h3 className="line-clamp-2 text-sm font-bold text-gray-900 group-hover:text-primary-700">{job.title}</h3><p className="mt-1 truncate text-xs text-gray-600">{job.business?.name || [job.user?.firstName, job.user?.lastName].filter(Boolean).join(' ')}</p></div><ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" /></div>
    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><span className="rounded-lg bg-primary-50 px-2 py-1 font-medium text-primary-800">{t(`web.enums.jobType.${job.type}`)}</span>{job.isRemote && <span className="rounded-lg bg-gray-100 px-2 py-1 text-gray-700">{t('common.jobs.remote')}</span>}{job.isFeatured && <span className="rounded-lg bg-accent-100 px-2 py-1 text-accent-900">{t('marketplace.ads.featured')}</span>}{job.startDate && job.endDate && <span className="text-gray-600">{formatDayRange(job.startDate, job.endDate)}</span>}</div>
    {job.location && <p className="mt-2 flex items-center gap-1 text-xs text-gray-600"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{job.location}</span></p>}
    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-gray-100 pt-3">{salary && <p className="text-sm font-bold text-primary-800">{salary}</p>}<span className="text-[11px] text-gray-500">{formatRelativeDate(job.createdAt)}</span></div>
  </Link>;
}
