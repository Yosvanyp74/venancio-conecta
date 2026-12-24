'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '@/lib/api/admin';
import { useAdminStore } from '@/lib/store/adminStore';
import { notifyReason, notifySuccess } from '@/lib/notify';
import { cn } from '@/lib/utils';
import { formatDate, formatPrice } from '@/lib/utils/format';

/** Destaca un anuncio o un empleo por unos días, de cortesía o tras un pago por fuera. Solo ADMIN. */
export function HighlightCard(target: { listingId: string } | { jobId: string }) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`web.admin.ads.${key}`, options) as string;
  const isAdmin = useAdminStore((s) => s.user?.role === 'ADMIN');
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<string | null>(null);

  const { data: settings } = useQuery({ queryKey: ['admin', 'monetization'], queryFn: adminApi.getMonetization, enabled: isAdmin });
  const { data: current } = useQuery({ queryKey: ['admin', 'highlights', target], queryFn: () => adminApi.getHighlights(target), enabled: isAdmin });
  const prices = settings?.highlightPrices['jobId' in target ? 'job' : 'listing'] ?? [];
  const days = chosen ?? String(prices[0]?.days ?? 7);
  const until = current?.[current.length - 1]?.endsAt;

  const create = useMutation({
    mutationFn: () => adminApi.createHighlight({ ...target, days: Number(days) }),
    onSuccess: () => {
      notifySuccess(tr('highlight.done'));
      queryClient.invalidateQueries({ queryKey: ['admin', 'highlights'] });
    },
    onError: notifyReason,
  });

  if (!isAdmin || !settings) return null;
  const state = settings.features.highlights;
  return (
    <div className="rounded-lg bg-white p-6 text-sm shadow">
      <h2 className="text-lg font-semibold text-gray-900">{tr('highlight.title')}</h2>
      {until && <p className="mt-1 font-medium text-primary-700">{tr('highlight.current', { date: formatDate(until) })}</p>}
      {(state === 'off' || state === 'test') && <p className="mt-3 rounded-lg bg-accent-50 p-3 text-accent-900">{tr(state === 'off' ? 'offHint' : 'testHint')}</p>}
      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        {prices.map((p) => (
          <button
            key={p.days}
            type="button"
            onClick={() => setChosen(String(p.days))}
            className={cn('rounded-lg border px-3 py-2', Number(days) === p.days ? 'border-primary-600 bg-primary-50 text-primary-800' : 'border-gray-300 text-gray-600')}
          >
            {t('marketplace.ads.days', { count: p.days })}{(state === 'on' || state === 'test') && ` · ${formatPrice(p.price)}`}
          </button>
        ))}
        <label>
          <span className="mb-1 block font-medium text-gray-700">{tr('highlight.days')}</span>
          <input type="number" min={1} max={365} required className="input-field w-24" value={days} onChange={(e) => setChosen(e.target.value)} />
        </label>
        <button className="btn-primary" disabled={create.isPending}>{tr(until ? 'highlight.extend' : 'highlight.submit')}</button>
      </form>
      <p className="mt-3 text-xs text-gray-500">{tr('highlight.hint')}</p>
    </div>
  );
}
