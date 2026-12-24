'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '@/lib/api/admin';
import apiClient from '@/lib/api/client';
import { notifyMessage, notifyReason, notifySuccess } from '@/lib/notify';
import { BANNER_PLACEMENTS } from '@/types';
import type { AdminBanner, BannerPlacement } from '@/types';

type City = { id: string; name: string; state: string; timezone?: string };

/** Día AAAA-MM-DD en la hora de la ciudad. */
const dayIn = (iso: string, timeZone = 'America/Sao_Paulo') => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(iso));

export function BannerForm({ banner, onClose, onSaved }: { banner?: AdminBanner; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const tr = (key: string) => t(`web.admin.ads.${key}`) as string;
  const cities = useQuery({ queryKey: ['admin', 'cities'], queryFn: async () => (await apiClient.get<City[]>('/cities/admin/all')).data });

  const cityId = banner?.targetCities[0] ?? '';
  const [form, setForm] = useState({
    title: banner?.title ?? '',
    image: banner?.image ?? '',
    placement: (banner?.placement ?? 'HOME') as BannerPlacement,
    link: banner?.link ?? '',
    cityId,
    firstDay: banner ? dayIn(banner.startDate) : dayIn(new Date().toISOString()),
    lastDay: banner ? dayIn(banner.endDate) : '',
    isActive: banner?.isActive ?? true,
  });
  const [business, setBusiness] = useState(banner?.business ?? null);
  const [search, setSearch] = useState('');
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  const found = useQuery({
    queryKey: ['admin', 'businesses', 'pick', search],
    queryFn: () => adminApi.getBusinesses({ search, limit: 6 }),
    enabled: search.trim().length >= 2,
  });

  const upload = useMutation({ mutationFn: adminApi.uploadBannerImage, onSuccess: (image) => set({ image }), onError: notifyReason });
  const save = useMutation({
    mutationFn: () =>
      adminApi.saveBanner({ ...form, title: form.title.trim(), link: form.link.trim() || null, cityId: form.cityId || null, businessId: business?.id ?? null }, banner?.id),
    onSuccess: () => {
      notifySuccess(tr('saved'));
      onSaved();
    },
    onError: notifyReason,
  });

  return (
    <div className="fixed inset-0 z-50 !mt-0 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={tr(banner ? 'editBanner' : 'newBanner')} className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold">{tr(banner ? 'editBanner' : 'newBanner')}</h2>
          <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label={t('common.actions.close')}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          className="max-h-[75vh] space-y-4 overflow-y-auto px-6 py-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.image) return notifyMessage(tr('needsImage'));
            save.mutate();
          }}
        >
          <label className="block">
            <span className="mb-1 block font-medium text-gray-700">{tr('image')}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {form.image && <img src={form.image} alt="" className="mb-2 aspect-[3/1] w-full rounded-lg object-cover" />}
            <input
              type="file" accept="image/*" disabled={upload.isPending}
              onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])}
            />
            <span className="mt-1 block text-xs text-gray-500">{upload.isPending ? tr('uploading') : tr('imageHint')}</span>
          </label>
          <label className="block">
            <span className="mb-1 block font-medium text-gray-700">{tr('title')}</span>
            <input className="input-field" required minLength={2} maxLength={80} value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <div>
            <span className="mb-1 block font-medium text-gray-700">{tr('business')}</span>
            {business ? (
              <p className="flex items-center justify-between rounded-lg border border-gray-300 px-3 py-2">
                {business.name}
                <button type="button" onClick={() => setBusiness(null)} aria-label={t('common.actions.delete')}><X className="h-4 w-4 text-gray-500" /></button>
              </p>
            ) : (
              <>
                <input className="input-field" placeholder={tr('businessSearch')} aria-label={tr('businessSearch')} value={search} onChange={(e) => setSearch(e.target.value)} />
                {found.data && search.trim().length >= 2 && (
                  <ul className="mt-1 divide-y divide-gray-100 rounded-lg border border-gray-200">
                    {found.data.data.map((b) => (
                      <li key={b.id}>
                        <button type="button" className="w-full px-3 py-2 text-left hover:bg-gray-50" onClick={() => setBusiness({ id: b.id, name: b.name })}>{b.name}</button>
                      </li>
                    ))}
                    {!found.data.data.length && <li className="px-3 py-2 text-gray-500">{tr('noBusiness')}</li>}
                  </ul>
                )}
              </>
            )}
          </div>
          <label className="block">
            <span className="mb-1 block font-medium text-gray-700">{tr('link')}</span>
            <input className="input-field" type="url" pattern="https://.*" maxLength={500} placeholder="https://" value={form.link} onChange={(e) => set({ link: e.target.value })} />
            <span className="mt-1 block text-xs text-gray-500">{tr('linkHint')}</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="mb-1 block font-medium text-gray-700">{tr('placement')}</span>
              <select className="input-field" value={form.placement} onChange={(e) => set({ placement: e.target.value as BannerPlacement })}>
                {BANNER_PLACEMENTS.map((p) => <option key={p} value={p}>{t(`marketplace.ads.placement.${p}`)}</option>)}
              </select>
            </label>
            <label>
              <span className="mb-1 block font-medium text-gray-700">{tr('city')}</span>
              <select className="input-field" value={form.cityId} onChange={(e) => set({ cityId: e.target.value })}>
                <option value="">{tr('allCities')}</option>
                {cities.data?.map((c) => <option key={c.id} value={c.id}>{c.name} / {c.state}</option>)}
              </select>
            </label>
            <label>
              <span className="mb-1 block font-medium text-gray-700">{tr('firstDay')}</span>
              <input type="date" required className="input-field" value={form.firstDay} onChange={(e) => set({ firstDay: e.target.value })} />
            </label>
            <label>
              <span className="mb-1 block font-medium text-gray-700">{tr('lastDay')}</span>
              <input type="date" required min={form.firstDay} className="input-field" value={form.lastDay} onChange={(e) => set({ lastDay: e.target.value })} />
            </label>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
            {tr('active')}
          </label>
          <div className="flex justify-end gap-2 border-t border-gray-200 pt-4">
            <button type="button" className="btn-secondary" onClick={onClose}>{t('common.actions.cancel')}</button>
            <button className="btn-primary" disabled={save.isPending || upload.isPending}>{t('common.actions.save')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
