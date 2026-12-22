'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Pencil, Plus, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { jobsApi } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { notifyError, notifySuccess } from '@/lib/notify';
import { cn, formatDate } from '@/lib/utils';
import type { Job, JobType } from '@/types';

const JOB_TYPES: JobType[] = ['FULL_TIME', 'PART_TIME', 'FREELANCE', 'CONTRACT', 'INTERNSHIP'];
const STATUSES = ['ACTIVE', 'FILLED', 'CLOSED'] as const;
const APPLICATION_ACTIONS = ['INTERVIEW', 'ACCEPTED', 'REJECTED'] as const;

function ApplicationsList({ job }: { job: Job }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['applications', job.id], queryFn: () => jobsApi.applications(job.id) });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => jobsApi.updateApplication(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['applications', job.id] }),
    onError: (error) => notifyError('action', error),
  });

  if (isLoading) return <LoadingSpinner className="py-8" />;
  if (isError) return <p className="text-sm text-gray-600">{t('marketplace.merchant.errors.load')}</p>;
  if (!data!.data.length) return <p className="text-sm text-gray-500">{t('marketplace.merchant.jobs.noApplications')}</p>;

  return (
    <ul className="divide-y divide-gray-100 text-sm">
      {data!.data.map((a) => (
        <li key={a.id} className="space-y-1 py-3">
          <div className="flex items-center justify-between">
            <p className="font-medium text-gray-900">
              {a.user.firstName} {a.user.lastName}
            </p>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs">{t(`marketplace.applicationStatus.${a.status}`, { defaultValue: a.status })}</span>
          </div>
          <p className="text-xs text-gray-500">
            {a.user.email} {a.user.phone ? `· ${a.user.phone}` : ''} · {formatDate(a.createdAt)}
          </p>
          {a.coverLetter && <p className="whitespace-pre-line text-gray-700">{a.coverLetter}</p>}
          {a.resumeUrl && (
            <a href={a.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 underline">
              {t('marketplace.merchant.jobs.resume')}
            </a>
          )}
          <div className="flex gap-2 pt-1">
            {APPLICATION_ACTIONS.map((status) => (
              <button
                key={status}
                disabled={a.status === status || update.isPending}
                onClick={() => update.mutate({ id: a.id, status })}
                className="btn-secondary px-2 py-1 text-xs"
              >
                {t(`marketplace.applicationStatus.${status}`)}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

function JobsContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('ACTIVE');
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<Job | null>(null);
  const empty = { title: '', description: '', type: 'FULL_TIME' as JobType, location: business.city, isRemote: false, salaryMin: '', salaryMax: '', positions: 1 };
  const [form, setForm] = useState(empty);
  // Empleo que se está editando; null = nuevo
  const [editing, setEditing] = useState<Job | null>(null);
  const openForm = (job: Job | null) => {
    setEditing(job);
    setForm(
      job
        ? {
            title: job.title,
            description: job.description,
            type: job.type,
            location: job.location,
            isRemote: job.isRemote,
            salaryMin: job.salaryMin == null ? '' : String(Number(job.salaryMin)),
            salaryMax: job.salaryMax == null ? '' : String(Number(job.salaryMax)),
            positions: job.positions ?? 1,
          }
        : empty,
    );
    setCreating(true);
  };
  const set = (k: keyof typeof empty, v: string | number | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['jobs', business.id, status], queryFn: () => jobsApi.list(business.id, status) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['jobs', business.id] });

  const save = useMutation({
    mutationFn: () => {
      const data = {
        title: form.title,
        description: form.description,
        type: form.type,
        location: form.location,
        isRemote: form.isRemote,
        positions: Number(form.positions) || 1,
      };
      // Al editar, un salario vacío se quita.
      const amount = (text: string) => (text ? Number(text) : editing ? null : undefined);
      const salary = { salaryMin: amount(form.salaryMin), salaryMax: amount(form.salaryMax) };
      return editing
        ? jobsApi.update(editing.id, { ...data, ...salary })
        : jobsApi.create({ businessId: business.id, ...data, ...salary });
    },
    onSuccess: () => {
      notifySuccess(t(editing ? 'marketplace.merchant.jobs.updated' : 'marketplace.merchant.jobs.created'));
      setCreating(false);
      invalidate();
    },
    onError: (error) => notifyError('action', error),
  });
  const changeStatus = useMutation({
    mutationFn: ({ id, status: next }: { id: string; status: string }) => jobsApi.update(id, { status: next }),
    onSuccess: invalidate,
    onError: (error) => notifyError('action', error),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.nav.jobs')}</h1>
          <p className="text-sm text-gray-500">{t('marketplace.merchant.jobs.subtitle')}</p>
        </div>
        <button className="btn-primary" onClick={() => openForm(null)}>
          <Plus className="mr-1 h-4 w-4" /> {t('marketplace.merchant.jobs.new')}
        </button>
      </div>

      <div className="flex gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn('rounded-full px-3 py-1 text-xs font-medium', status === s ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 shadow-sm')}>
            {t(`marketplace.jobStatus.${s}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" className="py-20" />
      ) : isError ? (
        <div className="card text-center text-sm text-gray-600">
          {t('marketplace.merchant.errors.load')}{' '}
          <button className="underline" onClick={() => refetch()}>
            {t('web.common.retry')}
          </button>
        </div>
      ) : data!.data.length === 0 ? (
        <EmptyState icon={<Briefcase className="h-8 w-8" />} title={t('marketplace.merchant.jobs.empty')} />
      ) : (
        <div className="space-y-3">
          {data!.data.map((job) => (
            <div key={job.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-900">{job.title}</p>
                <p className="text-xs text-gray-500">
                  {t(`mobile.enums.jobType.${job.type}`)} · {job.isRemote ? t('web.common.remote') : job.location} · {formatDate(job.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setViewing(job)}>
                  <Users className="mr-1 h-3.5 w-3.5" /> {t('marketplace.merchant.jobs.applications', { count: job.applicationsCount })}
                </button>
                <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => openForm(job)}>
                  <Pencil className="mr-1 h-3.5 w-3.5" /> {t('common.actions.edit')}
                </button>
                <select
                  value={job.status}
                  onChange={(e) => changeStatus.mutate({ id: job.id, status: e.target.value })}
                  className="rounded-lg border border-gray-300 px-2 py-1 text-xs"
                  aria-label={t('marketplace.order.status')}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {t(`marketplace.jobStatus.${s}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!viewing} title={viewing?.title ?? ''} onClose={() => setViewing(null)}>
        {viewing && <ApplicationsList job={viewing} />}
      </Modal>

      <Modal
        open={creating}
        title={t(editing ? 'marketplace.merchant.jobs.edit' : 'marketplace.merchant.jobs.new')}
        onClose={() => setCreating(false)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setCreating(false)}>
              {t('common.actions.cancel')}
            </button>
            <button className="btn-primary" type="submit" form="job-form" disabled={save.isPending}>
              {t(editing ? 'common.actions.save' : 'common.actions.publish')}
            </button>
          </>
        }
      >
        <form id="job-form" className="grid gap-4 text-sm sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <label className="sm:col-span-2">
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.title')}</span>
            <input className="input-field" required minLength={3} value={form.title} onChange={(e) => set('title', e.target.value)} />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.description')}</span>
            <textarea className="input-field" required minLength={20} rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.type')}</span>
            <select className="input-field" value={form.type} onChange={(e) => set('type', e.target.value)}>
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`mobile.enums.jobType.${type}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.location')}</span>
            <input className="input-field" required value={form.location} onChange={(e) => set('location', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.salaryMin')}</span>
            <input className="input-field" type="number" min={0} value={form.salaryMin} onChange={(e) => set('salaryMin', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.salaryMax')}</span>
            <input className="input-field" type="number" min={form.salaryMin || 0} value={form.salaryMax} onChange={(e) => set('salaryMax', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.jobs.positions')}</span>
            <input className="input-field" type="number" min={1} value={form.positions} onChange={(e) => set('positions', e.target.value)} />
          </label>
          <label className="flex items-center gap-2 self-end pb-2">
            <input type="checkbox" checked={form.isRemote} onChange={(e) => set('isRemote', e.target.checked)} />
            {t('web.common.remote')}
          </label>
        </form>
      </Modal>
    </div>
  );
}

export default function JobsPage() {
  return (
    <BusinessLayout>
      <JobsContent />
    </BusinessLayout>
  );
}
