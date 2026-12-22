'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { dayJobsApi } from '@/lib/api/jobs';
import { notifyReason } from '@/lib/notify';
import type { DayJobRequest, Job } from '@/types';

const dayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function DayJobForm({ job }: { job?: Job }) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const today = dayKey(new Date());
  const tomorrow = dayKey(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const saved = { start: job?.startDate ? dayKey(parseISO(job.startDate)) : '', end: job?.endDate ? dayKey(parseISO(job.endDate)) : '' };
  // Al volver a publicar uno que ya pasó se proponen fechas nuevas.
  const keepsDates = !!saved.start && saved.end >= today;
  const [form, setForm] = useState({
    title: job?.title ?? '',
    description: job?.description ?? '',
    startDate: keepsDates ? saved.start : tomorrow,
    endDate: keepsDates ? saved.end : tomorrow,
    positions: String(job?.positions ?? 1),
    toAgree: !!job && !job.salaryMin,
    pay: job?.salaryMin ? String(Number(job.salaryMin)) : '',
    location: job?.location ?? '',
    includesMeals: job?.includesMeals ?? false,
    includesTransport: job?.includesTransport ?? false,
  });
  const set = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }));

  const save = useMutation({
    mutationFn: (data: DayJobRequest) => (job ? dayJobsApi.update(job.id, data) : dayJobsApi.create(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayJobs'] });
      router.push('/profile/day-jobs');
    },
    onError: notifyReason,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    save.mutate({
      title: form.title.trim(),
      description: form.description.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      positions: Number(form.positions),
      dailyPay: form.toAgree ? null : Number(form.pay),
      location: form.location.trim(),
      includesMeals: form.includesMeals,
      includesTransport: form.includesTransport,
    });
  };

  const label = 'mb-1 block text-sm font-medium text-gray-700';
  return (
    <form onSubmit={submit} className="mt-6 grid gap-4 rounded-xl bg-white p-6 shadow-sm sm:grid-cols-2">
      <label className="sm:col-span-2">
        <span className={label}>{t('mobile.dayJobs.title')}</span>
        <input className="input-field" required minLength={3} maxLength={120} placeholder={t('mobile.dayJobs.titlePlaceholder')} value={form.title} onChange={(e) => set({ title: e.target.value })} />
      </label>
      <label className="sm:col-span-2">
        <span className={label}>{t('mobile.dayJobs.description')}</span>
        <textarea className="input-field" required minLength={10} maxLength={4000} rows={4} placeholder={t('mobile.dayJobs.descriptionPlaceholder')} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </label>
      <label>
        <span className={label}>{t('mobile.dayJobs.firstDay')}</span>
        <input
          className="input-field"
          type="date"
          required
          min={keepsDates && saved.start < today ? saved.start : today}
          value={form.startDate}
          onChange={(e) => set({ startDate: e.target.value, ...(form.endDate < e.target.value ? { endDate: e.target.value } : {}) })}
        />
      </label>
      <label>
        <span className={label}>{t('mobile.dayJobs.lastDay')}</span>
        <input className="input-field" type="date" required min={form.startDate > today ? form.startDate : today} value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
      </label>
      <label>
        <span className={label}>{t('mobile.dayJobs.positions')}</span>
        <input className="input-field" type="number" required min={1} max={200} value={form.positions} onChange={(e) => set({ positions: e.target.value })} />
      </label>
      <div>
        <label>
          <span className={label}>{t('mobile.dayJobs.pay')}</span>
          <input
            className="input-field disabled:bg-gray-100"
            type="number"
            min={1}
            max={99999}
            step="0.01"
            required={!form.toAgree}
            disabled={form.toAgree}
            value={form.toAgree ? '' : form.pay}
            onChange={(e) => set({ pay: e.target.value })}
          />
        </label>
        <label className="mt-2 flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={form.toAgree} onChange={(e) => set({ toAgree: e.target.checked })} />
          {t('mobile.dayJobs.payToAgree')}
        </label>
      </div>
      <label className="sm:col-span-2">
        <span className={label}>{t('mobile.dayJobs.location')}</span>
        <input className="input-field" required maxLength={120} placeholder={t('mobile.dayJobs.locationPlaceholder')} value={form.location} onChange={(e) => set({ location: e.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={form.includesMeals} onChange={(e) => set({ includesMeals: e.target.checked })} />
        {t('mobile.dayJobs.meals')}
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={form.includesTransport} onChange={(e) => set({ includesTransport: e.target.checked })} />
        {t('mobile.dayJobs.transport')}
      </label>
      <p className="text-sm text-gray-500 sm:col-span-2">{t('mobile.dayJobs.formNotice')}</p>
      <div className="flex justify-end gap-3 sm:col-span-2">
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          {t('common.actions.cancel')}
        </button>
        <button type="submit" className="btn-primary" disabled={save.isPending}>
          {t(job ? 'common.actions.save' : 'common.actions.publish')}
        </button>
      </div>
    </form>
  );
}
