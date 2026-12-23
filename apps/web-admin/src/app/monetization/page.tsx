'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { notifyMessage, notifyReason, notifySuccess } from '@/lib/notify';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils/format';
import type { FeatureState, MonetizationSettings, PlanConfig } from '@/types';

const STATES: FeatureState[] = ['off', 'test', 'on'];
const COMPANY = ['legalName', 'cnpj', 'address', 'email'] as const;

export default function MonetizationPage() {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`web.admin.monetization.${key}`, options) as string;
  const queryClient = useQueryClient();
  const { data, isError, refetch } = useQuery({ queryKey: ['admin', 'monetization'], queryFn: adminApi.getMonetization });
  const [draft, setDraft] = useState<MonetizationSettings | null>(null);
  const [emails, setEmails] = useState('');

  useEffect(() => {
    if (!data) return;
    setDraft(data);
    setEmails(data.testEmails.join('\n'));
  }, [data]);

  const save = useMutation({
    mutationFn: ({ plansActivatedAt: _, ...settings }: MonetizationSettings) =>
      adminApi.saveMonetization({ ...settings, testEmails: [...new Set(emails.split(/[\s,;]+/).filter(Boolean).map((e) => e.toLowerCase()))] }),
    onSuccess: (saved) => {
      queryClient.setQueryData(['admin', 'monetization'], saved);
      notifySuccess(tr('saved'));
    },
    onError: notifyReason,
  });

  if (!data || !draft) {
    return (
      <AdminLayout>
        {isError ? (
          <div className="card text-center text-sm text-gray-600">
            {t('web.admin.errors.load')}{' '}
            <button className="underline" onClick={() => refetch()}>{t('web.common.retry')}</button>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center"><LoadingSpinner size="lg" /></div>
        )}
      </AdminLayout>
    );
  }

  const state = draft.features.plans;
  const setPlan = (id: PlanConfig['plan'], change: Partial<PlanConfig>) =>
    setDraft({ ...draft, plans: draft.plans.map((p) => (p.plan === id ? { ...p, ...change } : p)) });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const was = data.features.plans;
    if (state === 'on' && COMPANY.some((k) => !draft.company[k].trim())) return notifyMessage(tr('needsCompany'));
    if (state === 'on' && was !== 'on' && !window.confirm(tr('confirmOn'))) return;
    if (state !== 'on' && was === 'on' && !window.confirm(tr('confirmOff'))) return;
    save.mutate(draft);
  };

  const limitInput = (p: PlanConfig, key: 'maxProducts' | 'maxCoupons') => (
    <input
      type="number"
      min={0}
      className="input-field w-36"
      aria-label={`${t(`marketplace.merchant.plan.names.${p.plan}`)}: ${tr(key)}`}
      placeholder={tr('unlimited')}
      value={p[key] ?? ''}
      onChange={(e) => setPlan(p.plan, { [key]: e.target.value === '' ? null : Number(e.target.value) })}
    />
  );

  return (
    <AdminLayout>
      <form onSubmit={submit} className="space-y-6 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{tr('title')}</h1>
            <p className="mt-1 text-gray-500">{tr('subtitle')}</p>
          </div>
          <button className="btn-primary" disabled={save.isPending}>{tr('save')}</button>
        </div>

        <section className="card space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">{tr('switchesTitle')}</h2>
          <fieldset>
            <legend className="mb-2 font-medium text-gray-700">{tr('plansFeature')}</legend>
            <div className="inline-flex overflow-hidden rounded-lg border border-gray-300">
              {STATES.map((s) => (
                <label
                  key={s}
                  className={cn(
                    'cursor-pointer px-4 py-2 font-medium focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500',
                    state !== s ? 'bg-white text-gray-600 hover:bg-gray-50' : s === 'on' ? 'bg-primary-600 text-white' : s === 'test' ? 'bg-accent-400 text-gray-900' : 'bg-gray-700 text-white',
                  )}
                >
                  <input type="radio" name="plans" className="sr-only" checked={state === s} onChange={() => setDraft({ ...draft, features: { plans: s } })} />
                  {tr(`state.${s}`)}
                </label>
              ))}
            </div>
            <p className="mt-2 text-gray-600">{tr(`stateHint.${state}`)}</p>
            {state !== 'off' && <p className="mt-1 text-gray-600">{tr('manualHint')}</p>}
            {data.features.plans === 'on' && data.plansActivatedAt && (
              <p className="mt-1 text-xs text-gray-500">{tr('activeSince', { date: formatDate(data.plansActivatedAt) })}</p>
            )}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="mb-1 block font-medium text-gray-700">{tr('testEmails')}</span>
              <textarea className="input-field" rows={3} value={emails} onChange={(e) => setEmails(e.target.value)} />
              <span className="text-xs text-gray-500">{tr('testEmailsHint')}</span>
            </label>
            <label>
              <span className="mb-1 block font-medium text-gray-700">{tr('graceDays')}</span>
              <input
                type="number" min={0} max={365} required className="input-field w-28"
                value={draft.graceDays}
                onChange={(e) => setDraft({ ...draft, graceDays: Number(e.target.value) })}
              />
            </label>
          </div>
        </section>

        <section className="card space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{tr('plansTitle')}</h2>
            <p className="text-gray-500">{tr('plansHint')}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-xs text-gray-500">
                <tr>
                  {['plan', 'price', 'maxProducts', 'maxCoupons', 'onlineOrders', 'available'].map((k) => (
                    <th key={k} className="whitespace-nowrap py-2 pr-4 font-medium">{tr(k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {draft.plans.map((p) => {
                  const name = t(`marketplace.merchant.plan.names.${p.plan}`);
                  const free = p.plan === 'FREE';
                  return (
                    <tr key={p.plan} className="border-t border-gray-100">
                      <td className="py-2 pr-4 font-medium text-gray-900">{name}</td>
                      <td className="py-2 pr-4">
                        <input
                          type="number" min={0} step="0.01" required disabled={free} className="input-field w-28"
                          aria-label={`${name}: ${tr('price')}`}
                          value={p.price}
                          onChange={(e) => setPlan(p.plan, { price: Number(e.target.value) })}
                        />
                      </td>
                      <td className="py-2 pr-4">{limitInput(p, 'maxProducts')}</td>
                      <td className="py-2 pr-4">{limitInput(p, 'maxCoupons')}</td>
                      {(['onlineOrders', 'available'] as const).map((key) => (
                        <td key={key} className="py-2 pr-4">
                          <input
                            type="checkbox" className="h-4 w-4"
                            aria-label={`${name}: ${tr(key)}`}
                            disabled={free && key === 'available'}
                            checked={p[key]}
                            onChange={(e) => setPlan(p.plan, { [key]: e.target.checked })}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {draft.plans.some((p) => !p.onlineOrders) && (
            <p className="rounded-lg bg-accent-50 p-3 text-accent-900">{tr('ordersWarning')}</p>
          )}
        </section>

        <section className="card space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{tr('companyTitle')}</h2>
            <p className="text-gray-500">{tr('companyHint')}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {COMPANY.map((key) => (
              <label key={key}>
                <span className="mb-1 block font-medium text-gray-700">{tr(key)}</span>
                <input
                  className="input-field"
                  type={key === 'email' ? 'email' : 'text'}
                  maxLength={key === 'cnpj' ? 20 : 160}
                  value={draft.company[key]}
                  onChange={(e) => setDraft({ ...draft, company: { ...draft.company, [key]: e.target.value } })}
                />
              </label>
            ))}
          </div>
        </section>
      </form>
    </AdminLayout>
  );
}
