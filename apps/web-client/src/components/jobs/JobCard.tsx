'use client';

import { SafeImage } from '@/components/common/SafeImage';
import Link from 'next/link';
import { MapPin, Clock, DollarSign, Briefcase } from 'lucide-react';
import { formatRelativeDate, formatDayRange, formatSalary } from '@/lib/utils/format';
import type { Job } from '@/types';
import { useTranslation } from 'react-i18next';

export function JobCard({ job }: { job: Job }) {
  const { t } = useTranslation();
  const salary = formatSalary(job, t);

  return (
    <Link href={`/jobs/${job.id}`} className="block">
      <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-lg transition-shadow">
        <div className="flex items-start gap-4">
          {/* Business Logo */}
          <div className="w-12 h-12 rounded-lg bg-gray-100 flex-shrink-0 overflow-hidden">
            {job.business?.logo ? (
              <SafeImage src={job.business.logo} alt={job.business.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-primary-100">
                <Briefcase className="h-5 w-5 text-primary-600" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 hover:text-primary-600 transition line-clamp-1">
              {job.title}
            </h3>
            {job.business && (
              <p className="text-sm text-gray-600 mt-0.5">{job.business.name}</p>
            )}
            {!job.business && job.user && (
              <p className="text-sm text-gray-600 mt-0.5">{job.user.firstName} {job.user.lastName}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
              {job.isFeatured && (
                <span className="rounded-md bg-accent-500 px-2 py-1 font-semibold text-white">{t('marketplace.ads.featured')}</span>
              )}
              <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-full font-medium">
                {t(`web.enums.jobType.${job.type}`, { defaultValue: job.type })}
              </span>
              {job.startDate && job.endDate && (
                <span>{formatDayRange(job.startDate, job.endDate)}</span>
              )}
              {job.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {job.location}
                </span>
              )}
              {job.isRemote && (
                <span className="px-2 py-1 bg-green-50 text-green-700 rounded-full">{t('common.jobs.remote')}</span>
              )}
              {salary && (
                <span className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3" /> {salary}
                </span>
              )}
            </div>
          </div>

          <span className="text-xs text-gray-400 whitespace-nowrap">
            {formatRelativeDate(job.createdAt)}
          </span>
        </div>
      </div>
    </Link>
  );
}
