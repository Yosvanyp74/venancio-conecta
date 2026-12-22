'use client';

import { useTranslation } from 'react-i18next';
import { BackTitle } from '@/components/common/BackTitle';
import { DayJobForm } from '@/components/jobs/DayJobForm';
import { useRequireLogin } from '@/lib/useRequireLogin';

export default function NewDayJobPage() {
  const { t } = useTranslation();
  const user = useRequireLogin();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <BackTitle title={t('mobile.dayJobs.new')} href="/profile/day-jobs" />
      {user && <DayJobForm />}
    </div>
  );
}
