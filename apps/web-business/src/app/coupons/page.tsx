'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Ticket, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { couponsApi } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { notifyError, notifySuccess } from '@/lib/notify';
import { cn, formatDate, formatPrice, toNumber } from '@/lib/utils';
import type { Coupon, CouponType } from '@/types';

const TYPES: CouponType[] = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING', 'BUY_X_GET_Y'];
const STATUSES = ['ACTIVE', 'DISABLED', 'EXPIRED'] as const;
const today = () => new Date().toISOString().slice(0, 10);
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

function discountLabel(c: Coupon, t: (k: string) => string) {
  if (c.type === 'PERCENTAGE') return `${toNumber(c.discountValue)}%`;
  if (c.type === 'FIXED_AMOUNT') return formatPrice(c.discountValue);
  return t(`marketplace.couponType.${c.type}`);
}

function CouponsContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('ACTIVE');
  const [open, setOpen] = useState(false);
  const empty = { title: '', code: '', type: 'PERCENTAGE' as CouponType, discountValue: 10, minPurchase: '', maxDiscount: '', maxUsage: '', maxUsagePerUser: 1, startDate: today(), endDate: inDays(30), terms: '' };
  const [form, setForm] = useState(empty);

  const key = ['coupons', business.id, status];
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: key, queryFn: () => couponsApi.list(business.id, status) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['coupons', business.id] });

  const create = useMutation({
    mutationFn: () =>
      couponsApi.create({
        businessId: business.id,
        title: form.title,
        code: form.code.trim().toUpperCase(),
        type: form.type,
        discountValue: form.type === 'FREE_SHIPPING' || form.type === 'BUY_X_GET_Y' ? 0 : Number(form.discountValue),
        minPurchase: form.minPurchase ? Number(form.minPurchase) : undefined,
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
        maxUsage: form.maxUsage ? Number(form.maxUsage) : undefined,
        maxUsagePerUser: Number(form.maxUsagePerUser) || 1,
        startDate: new Date(`${form.startDate}T00:00:00`).toISOString(),
        endDate: new Date(`${form.endDate}T23:59:59`).toISOString(),
        terms: form.terms || undefined,
      }),
    onSuccess: () => {
      notifySuccess(t('marketplace.merchant.coupons.created'));
      setOpen(false);
      setForm(empty);
      invalidate();
    },
    onError: (error) => notifyError('action', error),
  });
  const toggle = useMutation({
    mutationFn: (c: Coupon) => couponsApi.update(c.id, { status: c.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }),
    onSuccess: invalidate,
    onError: (error) => notifyError('action', error),
  });
  const remove = useMutation({
    mutationFn: (id: string) => couponsApi.remove(id),
    onSuccess: invalidate,
    onError: (error) => notifyError('action', error),
  });

  const set = (k: keyof typeof empty, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.nav.coupons')}</h1>
          <p className="text-sm text-gray-500">{t('marketplace.merchant.coupons.subtitle')}</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Plus className="mr-1 h-4 w-4" /> {t('marketplace.merchant.coupons.new')}
        </button>
      </div>

      <div className="flex gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={cn('rounded-full px-3 py-1 text-xs font-medium', status === s ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 shadow-sm')}
          >
            {t(`marketplace.couponStatus.${s}`)}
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
        <EmptyState icon={<Ticket className="h-8 w-8" />} title={t('marketplace.merchant.coupons.empty')} description={t('marketplace.merchant.coupons.emptyHint')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data!.data.map((c) => (
            <div key={c.id} className="card space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{c.title}</p>
                  <span className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs">{c.code}</span>
                </div>
                <span className="text-lg font-bold text-primary-700">{discountLabel(c, t)}</span>
              </div>
              <p className="text-xs text-gray-500">
                {formatDate(c.startDate)} – {formatDate(c.endDate)}
              </p>
              <p className="text-xs text-gray-500">
                {t('marketplace.merchant.coupons.usage', { used: c.currentUsage, max: c.maxUsage ?? '∞' })}
                {c.minPurchase ? ` · ${t('marketplace.merchant.coupons.minPurchase')}: ${formatPrice(c.minPurchase)}` : ''}
              </p>
              <div className="flex gap-2 pt-2">
                {(c.status === 'ACTIVE' || c.status === 'DISABLED') && (
                  <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => toggle.mutate(c)}>
                    {c.status === 'ACTIVE' ? t('marketplace.merchant.coupons.disable') : t('marketplace.merchant.coupons.enable')}
                  </button>
                )}
                <button
                  className="rounded p-1.5 text-gray-500 hover:bg-red-50 hover:text-danger"
                  onClick={() => window.confirm(t('marketplace.merchant.coupons.confirmDelete')) && remove.mutate(c.id)}
                  aria-label={t('common.actions.delete')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={t('marketplace.merchant.coupons.new')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>
              {t('common.actions.cancel')}
            </button>
            <button className="btn-primary" type="submit" form="coupon-form" disabled={create.isPending}>
              {t('common.actions.create')}
            </button>
          </>
        }
      >
        <form
          id="coupon-form"
          className="grid gap-4 text-sm sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <label className="sm:col-span-2">
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.title')}</span>
            <input className="input-field" required value={form.title} onChange={(e) => set('title', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.code')}</span>
            <input className="input-field font-mono uppercase" required minLength={3} maxLength={30} value={form.code} onChange={(e) => set('code', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.type')}</span>
            <select className="input-field" value={form.type} onChange={(e) => set('type', e.target.value)}>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`marketplace.couponType.${type}`)}
                </option>
              ))}
            </select>
          </label>
          {(form.type === 'PERCENTAGE' || form.type === 'FIXED_AMOUNT') && (
            <label>
              <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.value')}</span>
              <input className="input-field" type="number" min={0.01} step="0.01" max={form.type === 'PERCENTAGE' ? 100 : undefined} required value={form.discountValue} onChange={(e) => set('discountValue', e.target.value)} />
            </label>
          )}
          {form.type === 'PERCENTAGE' && (
            <label>
              <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.maxDiscount')}</span>
              <input className="input-field" type="number" min={0} step="0.01" value={form.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} />
            </label>
          )}
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.minPurchase')}</span>
            <input className="input-field" type="number" min={0} step="0.01" value={form.minPurchase} onChange={(e) => set('minPurchase', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.maxUsage')}</span>
            <input className="input-field" type="number" min={1} step={1} value={form.maxUsage} onChange={(e) => set('maxUsage', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.maxUsagePerUser')}</span>
            <input className="input-field" type="number" min={1} step={1} value={form.maxUsagePerUser} onChange={(e) => set('maxUsagePerUser', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.start')}</span>
            <input className="input-field" type="date" required value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </label>
          <label>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.end')}</span>
            <input className="input-field" type="date" required min={form.startDate} value={form.endDate} onChange={(e) => set('endDate', e.target.value)} />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.coupons.terms')}</span>
            <textarea className="input-field" rows={2} value={form.terms} onChange={(e) => set('terms', e.target.value)} />
          </label>
          <p className="text-xs text-gray-500 sm:col-span-2">{t('marketplace.merchant.coupons.ordersHint')}</p>
        </form>
      </Modal>
    </div>
  );
}

export default function CouponsPage() {
  return (
    <BusinessLayout>
      <CouponsContent />
    </BusinessLayout>
  );
}
