'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { jobsApi, paymentsApi } from '@/lib/api/merchant';
import { usePay } from '@/lib/usePay';
import { formatPrice } from '@/lib/utils';
import type { HighlightPrice } from '@/types';

/** Elegir un empleo publicado y pagar por destacarlo. */
export function JobHighlightOrder({ businessId, prices }: { businessId: string; prices: HighlightPrice[] }) {
  const { t } = useTranslation();
  const { pay, busy } = usePay();
  const offers = prices.filter((p) => p.price > 0);
  const { data: jobs, isError, refetch } = useQuery({ queryKey: ['jobs', businessId, 'ACTIVE'], queryFn: () => jobsApi.list(businessId, 'ACTIVE') });
  const [jobId, setJobId] = useState('');
  const [days, setDays] = useState(offers[0]?.days);

  if (isError) {
    return (
      <p className="text-gray-600">
        {t('marketplace.merchant.errors.load')} <button className="underline" onClick={() => refetch()}>{t('web.common.retry')}</button>
      </p>
    );
  }
  if (!jobs || !offers.length) return null;
  if (!jobs.data.length) return <p className="text-gray-500">{t('marketplace.ads.noActiveJobs')}</p>;
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        pay(() => paymentsApi.highlight(jobId, days));
      }}
    >
      <label className="min-w-0 flex-1">
        <span className="mb-1 block font-medium text-gray-700">{t('marketplace.ads.chooseJob')}</span>
        <select className="input-field" required value={jobId} onChange={(e) => setJobId(e.target.value)}>
          <option value="" />
          {jobs.data.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
      </label>
      <label>
        <span className="mb-1 block font-medium text-gray-700">{t('marketplace.ads.duration')}</span>
        <select className="input-field" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {offers.map((p) => <option key={p.days} value={p.days}>{t('marketplace.ads.days', { count: p.days })} · {formatPrice(p.price)}</option>)}
        </select>
      </label>
      <button className="btn-primary" disabled={busy}>{t(busy ? 'marketplace.payments.opening' : 'marketplace.payments.continue')}</button>
    </form>
  );
}
