'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageUploader } from '@/components/common/ImageUploader';
import { Modal } from '@/components/common/Modal';
import { paymentsApi } from '@/lib/api/merchant';
import { useToastStore } from '@/lib/notify';
import { usePay } from '@/lib/usePay';
import { formatPrice } from '@/lib/utils';
import { BANNER_PLACEMENTS } from '@/types';
import type { BannerPlacement } from '@/types';

const WEEKS = [1, 2, 3, 4, 8, 12];
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

/** El comercio prepara su banner y lo paga. Sale cuando la administración lo aprueba. */
export function BannerOrder({ businessId, prices, onClose }: { businessId: string; prices: Record<BannerPlacement, number>; onClose: () => void }) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.ads.${key}`, options) as string;
  const { pay, busy } = usePay();
  const places = BANNER_PLACEMENTS.filter((p) => prices[p] > 0);
  const [form, setForm] = useState({ title: '', link: '', placement: places[0], firstDay: today(), weeks: 1 });
  const [images, setImages] = useState<string[]>([]);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  return (
    <Modal open title={tr('orderTitle')} onClose={onClose}>
      <form
        className="space-y-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!images[0]) return useToastStore.getState().show(tr('needsImage'));
          pay(() => paymentsApi.banner({ ...form, businessId, title: form.title.trim(), link: form.link.trim() || null, image: images[0] }));
        }}
      >
        <div>
          <span className="mb-1 block font-medium text-gray-700">{tr('image')}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {images[0] && <img src={images[0]} alt="" className="mb-2 aspect-[3/1] w-full rounded-lg object-cover" />}
          <ImageUploader value={images} onChange={setImages} max={1} folder="banners" />
          <span className="mt-1 block text-xs text-gray-500">{tr('imageHint')}</span>
        </div>
        <label className="block">
          <span className="mb-1 block font-medium text-gray-700">{tr('name')}</span>
          <input className="input-field" required minLength={2} maxLength={80} value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1 block font-medium text-gray-700">{tr('link')}</span>
          <input className="input-field" type="url" pattern="https://.*" maxLength={500} placeholder="https://" value={form.link} onChange={(e) => set({ link: e.target.value })} />
          <span className="mt-1 block text-xs text-gray-500">{tr('linkHint')}</span>
        </label>
        <label className="block">
          <span className="mb-1 block font-medium text-gray-700">{tr('where')}</span>
          <select className="input-field" value={form.placement} onChange={(e) => set({ placement: e.target.value as BannerPlacement })}>
            {places.map((p) => <option key={p} value={p}>{tr(`placement.${p}`)} · {tr('perWeek', { price: formatPrice(prices[p]) })}</option>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1 block font-medium text-gray-700">{tr('firstDay')}</span>
            <input type="date" required min={today()} className="input-field" value={form.firstDay} onChange={(e) => set({ firstDay: e.target.value })} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{tr('duration')}</span>
            <select className="input-field" value={form.weeks} onChange={(e) => set({ weeks: Number(e.target.value) })}>
              {WEEKS.map((w) => <option key={w} value={w}>{tr('weeks', { count: w })}</option>)}
            </select>
          </label>
        </div>
        <p className="rounded-lg bg-gray-50 p-3 text-gray-700">{tr('reviewHint')}</p>
        <button className="btn-primary w-full" disabled={busy || !form.placement}>
          {busy ? t('marketplace.payments.opening') : `${t('marketplace.payments.continue')} · ${formatPrice((prices[form.placement] ?? 0) * form.weeks)}`}
        </button>
        <p className="text-xs text-gray-500">{t('marketplace.payments.methods')}</p>
      </form>
    </Modal>
  );
}
