'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '@/lib/api/admin';
import { useAdminStore } from '@/lib/store/adminStore';
import { notifyReason, notifySuccess } from '@/lib/notify';
import { formatDate } from '@/lib/utils/format';
import { SubscriptionPlan, type Business } from '@/types';

/** Plan de un negocio: lo asigna la administración como cortesía o tras un pago por fuera. Solo ADMIN. */
export function PlanCard({ business, onChange }: { business: Business; onChange: (plan: Pick<Business, 'plan' | 'planExpiresAt'>) => void }) {
  const { t } = useTranslation();
  const isAdmin = useAdminStore((s) => s.user?.role === 'ADMIN');
  const [plan, setPlan] = useState<SubscriptionPlan>(business.plan ?? 'FREE');
  const [lastDay, setLastDay] = useState('');
  const { data: settings } = useQuery({ queryKey: ['admin', 'monetization'], queryFn: adminApi.getMonetization, enabled: isAdmin });

  const assign = useMutation({
    mutationFn: () => adminApi.assignPlan(business.id, plan, plan === 'FREE' ? undefined : lastDay),
    onSuccess: (saved) => {
      onChange(saved);
      setLastDay('');
      notifySuccess(t('web.admin.monetization.assign.saved'));
    },
    onError: notifyReason,
  });

  if (!isAdmin) return null;
  const expired = !!business.planExpiresAt && new Date(business.planExpiresAt) <= new Date();
  const until = !business.planExpiresAt
    ? t('web.admin.monetization.assign.noExpiry')
    : t(`web.admin.monetization.assign.${expired ? 'expired' : 'until'}`, { date: formatDate(business.planExpiresAt) });

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h2 className="text-lg font-semibold text-gray-900">{t('web.admin.monetization.assign.title')}</h2>
      <p className="mt-1 text-sm text-gray-700">
        {t('web.admin.monetization.assign.current')}: <strong>{t(`marketplace.merchant.plan.names.${business.plan ?? 'FREE'}`)}</strong>
        {business.plan && business.plan !== 'FREE' && ` · ${until}`}
      </p>
      {settings?.features.plans === 'off' && (
        <p className="mt-3 rounded-lg bg-accent-50 p-3 text-sm text-accent-900">{t('web.admin.monetization.assign.offHint')}</p>
      )}
      <form
        className="mt-4 flex flex-wrap items-end gap-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          assign.mutate();
        }}
      >
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('web.admin.monetization.assign.plan')}</span>
          <select className="input-field" value={plan} onChange={(e) => setPlan(e.target.value as SubscriptionPlan)}>
            {Object.values(SubscriptionPlan).map((p) => (
              <option key={p} value={p}>{t(`marketplace.merchant.plan.names.${p}`)}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('web.admin.monetization.assign.lastDay')}</span>
          <input type="date" className="input-field" value={plan === 'FREE' ? '' : lastDay} disabled={plan === 'FREE'} onChange={(e) => setLastDay(e.target.value)} />
        </label>
        <button className="btn-primary" disabled={assign.isPending}>{t('web.admin.monetization.assign.submit')}</button>
      </form>
      <p className="mt-3 text-xs text-gray-500">{t('web.admin.monetization.assign.hint')}</p>
    </div>
  );
}
