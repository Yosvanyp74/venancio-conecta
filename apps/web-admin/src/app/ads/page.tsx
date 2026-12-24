'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BannerForm } from '@/components/ads/BannerForm';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { notifyReason, notifySuccess } from '@/lib/notify';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils/format';
import type { AdminBanner, FeatureState } from '@/types';

function bannerStatus(b: AdminBanner) {
  if (b.review === 'PENDING') return 'toReview';
  if (b.review === 'REJECTED') return 'rejected';
  if (new Date(b.endDate) <= new Date()) return 'ended';
  if (!b.isActive) return 'paused';
  return new Date(b.startDate) > new Date() ? 'scheduled' : 'active';
}

export default function AdsPage() {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`web.admin.ads.${key}`, options) as string;
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ banner?: AdminBanner } | null>(null);

  const settings = useQuery({ queryKey: ['admin', 'monetization'], queryFn: adminApi.getMonetization });
  const highlights = useQuery({ queryKey: ['admin', 'highlights', 'all'], queryFn: () => adminApi.getHighlights() });
  const banners = useQuery({ queryKey: ['admin', 'banners'], queryFn: adminApi.getBanners });
  const queries = [settings, highlights, banners];

  const removeHighlight = useMutation({
    mutationFn: adminApi.deleteHighlight,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'highlights'] }),
    onError: notifyReason,
  });
  const removeBanner = useMutation({
    mutationFn: adminApi.deleteBanner,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] }),
    onError: notifyReason,
  });

  const review = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => adminApi.reviewBanner(id, reason ? 'REJECTED' : 'APPROVED', reason),
    onSuccess: (_, { reason }) => {
      notifySuccess(tr(reason ? 'rejectedDone' : 'approved'));
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
    },
    onError: notifyReason,
  });
  const reject = (id: string) => {
    const reason = window.prompt(tr('rejectReason'))?.trim();
    if (reason) review.mutate({ id, reason });
  };

  const stateNote = (state?: FeatureState) =>
    (state === 'off' || state === 'test') && <p className="mx-4 mt-4 rounded-lg bg-accent-50 p-3 text-accent-900">{tr(state === 'off' ? 'offHint' : 'testHint')}</p>;

  return (
    <AdminLayout>
      <div className="space-y-6 text-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('navigation.adminNav.ads')}</h1>
          <p className="mt-1 text-gray-500">{tr('subtitle')}</p>
        </div>

        {queries.some((q) => q.isError) ? (
          <div className="card text-center text-gray-600">
            {t('web.admin.errors.load')}{' '}
            <button className="underline" onClick={() => queries.forEach((q) => q.refetch())}>{t('web.common.retry')}</button>
          </div>
        ) : !highlights.data || !banners.data ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : (
          <>
            <section className="rounded-lg bg-white shadow">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
                <h2 className="font-semibold text-gray-900">{tr('banners')}</h2>
                <button className="btn-primary" onClick={() => setEditing({})}><Plus className="mr-1 h-4 w-4" /> {tr('newBanner')}</button>
              </div>
              {stateNote(settings.data?.features.banners)}
              {banners.data.length ? (
                <ul className="divide-y divide-gray-100">
                  {[...banners.data].sort((a, b) => Number(b.review === 'PENDING') - Number(a.review === 'PENDING')).map((b) => {
                    const status = bannerStatus(b);
                    return (
                      <li key={b.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={b.image} alt="" className="aspect-[3/1] w-36 rounded-md bg-gray-100 object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900">
                            {b.title}{' '}
                            <span className={cn('ml-1 rounded-full px-2 py-0.5 text-xs font-medium', status === 'active' ? 'bg-primary-100 text-primary-800' : status === 'toReview' ? 'bg-accent-100 text-accent-900' : 'bg-gray-100 text-gray-600')}>
                              {status === 'toReview' || status === 'rejected' ? tr(status) : tr(`status.${status}`)}
                            </span>
                          </p>
                          <p className="text-gray-500">
                            {[t(`marketplace.ads.placement.${b.placement}`), b.business?.name, `${formatDate(b.startDate)} – ${formatDate(b.endDate)}`].filter(Boolean).join(' · ')}
                          </p>
                          {status === 'toReview' ? (
                            <>
                              <p className="text-gray-500">{tr('weeks', { count: b.weeks ?? 1 })}</p>
                              {b.link && <a className="break-all text-primary-700 underline" href={b.link} target="_blank" rel="noopener noreferrer">{b.link}</a>}
                            </>
                          ) : status === 'rejected' ? (
                            <p className="text-gray-500">{b.rejectReason}</p>
                          ) : (
                            <p className="text-gray-500">{tr('results', { views: b.impressions, clicks: b.clicks })}</p>
                          )}
                        </div>
                        {status === 'toReview' && (
                          <>
                            <a className="text-primary-700 underline" href={b.image} target="_blank" rel="noopener noreferrer">{tr('image')}</a>
                            <button className="btn-primary" disabled={review.isPending} onClick={() => review.mutate({ id: b.id })}>{tr('approve')}</button>
                            <button className="btn-secondary" disabled={review.isPending} onClick={() => reject(b.id)}>{tr('reject')}</button>
                          </>
                        )}
                        {status !== 'toReview' && (
                          <>
                        <button className="rounded p-1.5 text-gray-500 hover:bg-gray-100" onClick={() => setEditing({ banner: b })} aria-label={t('common.actions.edit')}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className="rounded p-1.5 text-red-600 hover:bg-red-50"
                          onClick={() => window.confirm(tr('deleteBanner', { name: b.title })) && removeBanner.mutate(b.id)}
                          aria-label={t('common.actions.delete')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-4 py-8 text-center text-gray-500">{tr('noBanners')}</p>
              )}
            </section>

            <section className="rounded-lg bg-white shadow">
              <h2 className="border-b border-gray-200 px-4 py-3 font-semibold text-gray-900">{tr('highlights')}</h2>
              {stateNote(settings.data?.features.highlights)}
              {highlights.data.length ? (
                <ul className="divide-y divide-gray-100">
                  {highlights.data.map((h) => {
                    const target = (h.listing ?? h.job)!;
                    const date = formatDate(h.endsAt);
                    return (
                      <li key={h.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <Link href={`/${h.listing ? 'listings' : 'jobs'}/${target.id}`} className="font-medium text-gray-900 hover:underline">{target.title}</Link>
                          <p className="text-gray-500">
                            {t(`web.admin.monetization.${h.listing ? 'listing' : 'job'}`)} ·{' '}
                            {new Date(h.startsAt) > new Date() ? tr('scheduled', { from: formatDate(h.startsAt), date }) : tr('until', { date })}
                          </p>
                        </div>
                        <button
                          className="rounded p-1.5 text-red-600 hover:bg-red-50"
                          onClick={() => window.confirm(tr('removeHighlight', { name: target.title })) && removeHighlight.mutate(h.id)}
                          aria-label={t('common.actions.delete')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-4 py-8 text-center text-gray-500">{tr('noHighlights')}</p>
              )}
            </section>
          </>
        )}

        {editing && (
          <BannerForm
            banner={editing.banner}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
            }}
          />
        )}
      </div>
    </AdminLayout>
  );
}
