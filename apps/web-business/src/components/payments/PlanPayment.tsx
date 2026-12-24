'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/common/Modal';
import { paymentsApi } from '@/lib/api/merchant';
import { notifyError, notifySuccess } from '@/lib/notify';
import { useBusinessStore } from '@/lib/store/businessStore';
import { usePay } from '@/lib/usePay';
import { formatDate, formatPrice } from '@/lib/utils';
import type { BusinessPlan, PlanConfig } from '@/types';

type ActivePlan = Extract<BusinessPlan, { enabled: true }>;

/** Contratar un plan: un mes suelto (Pix o tarjeta) o con renovación automática en la tarjeta. */
export function PlanPayment({ businessId, current, plan, onClose }: { businessId: string; current: ActivePlan; plan: PlanConfig; onClose: () => void }) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.payments.plan.${key}`, options) as string;
  const { pay, busy } = usePay();
  const [auto, setAuto] = useState(false);
  const [email, setEmail] = useState(useBusinessStore((s) => s.user?.email) ?? '');
  const extends_ = plan.plan === current.plan && !!current.expiresAt;
  const replaces = plan.plan !== current.plan && current.plan !== 'FREE';

  return (
    <Modal open title={`${t(`marketplace.merchant.plan.names.${plan.plan}`)} · ${t('marketplace.merchant.plan.perMonth', { price: formatPrice(plan.price) })}`} onClose={onClose}>
      <form
        className="space-y-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          pay(() => (auto ? paymentsApi.subscribe(businessId, plan.plan, email.trim()) : paymentsApi.plan(businessId, plan.plan)));
        }}
      >
        {[false, true].map((value) => (
          <label key={String(value)} className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3">
            <input type="radio" name="auto" className="mt-1" checked={auto === value} onChange={() => setAuto(value)} />
            <span>
              <span className="block font-medium text-gray-900">{tr(value ? 'auto' : 'once')}</span>
              <span className="text-gray-600">{tr(value ? 'autoHint' : 'onceHint')}</span>
            </span>
          </label>
        ))}
        {auto && (
          <label className="block">
            <span className="mb-1 block font-medium text-gray-700">{tr('email')}</span>
            <input type="email" required maxLength={160} className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} />
            <span className="mt-1 block text-xs text-gray-500">{tr('emailHint')}</span>
          </label>
        )}
        {extends_ && <p className="text-gray-700">{tr('extends', { date: formatDate(current.expiresAt!) })}</p>}
        {replaces && <p className="rounded-lg bg-accent-50 p-3 text-accent-900">{tr('replaces', { name: t(`marketplace.merchant.plan.names.${current.plan}`) })}</p>}
        <button className="btn-primary w-full" disabled={busy}>{t(busy ? 'marketplace.payments.opening' : auto ? 'marketplace.payments.pay' : 'marketplace.payments.continue')}</button>
      </form>
    </Modal>
  );
}

/** Estado de la renovación automática y cómo cancelarla. */
export function RenewalCard({ businessId, subscription }: { businessId: string; subscription: NonNullable<ActivePlan['subscription']> }) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.payments.plan.${key}`, options) as string;
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => paymentsApi.cancelSubscription(businessId),
    onSuccess: () => {
      notifySuccess(tr('cancelled'));
      queryClient.invalidateQueries({ queryKey: ['plan', businessId] });
    },
    onError: (error) => notifyError('action', error),
  });
  const pending = subscription.status === 'PENDING';
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">{tr('renewal')}</h2>
        <p className="text-gray-600">
          {tr(`renewalStatus.${subscription.status}`, {
            name: t(`marketplace.merchant.plan.names.${subscription.plan}`),
            price: formatPrice(subscription.price),
          })}
          {subscription.nextBillingDate && ` ${tr('next', { date: formatDate(subscription.nextBillingDate) })}`}
        </p>
      </div>
      <div className="flex gap-2">
        {pending && subscription.checkoutUrl && <a className="btn-primary" href={subscription.checkoutUrl}>{t('marketplace.payments.continue')}</a>}
        <button className="btn-secondary" disabled={cancel.isPending} onClick={() => (pending || window.confirm(tr('confirmCancel'))) && cancel.mutate()}>
          {tr('cancel')}
        </button>
      </div>
    </section>
  );
}
