'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { paymentsApi } from '@/lib/api/merchant';
import { formatDate, formatPrice } from '@/lib/utils';
import type { PaymentType } from '@/types';

/** Lo que el negocio ha pagado a la plataforma. Sin pagos no aparece nada. */
export function PaymentHistory({ businessId, types }: { businessId: string; types: PaymentType[] }) {
  const { t } = useTranslation();
  const { data, isError, refetch } = useQuery({ queryKey: ['payments', businessId], queryFn: () => paymentsApi.history(businessId) });
  if (isError) {
    return (
      <p className="text-gray-600">
        {t('marketplace.payments.loadError')} <button className="underline" onClick={() => refetch()}>{t('web.common.retry')}</button>
      </p>
    );
  }
  const payments = data?.filter((p) => types.includes(p.type)) ?? [];
  if (!payments.length) return null;
  return (
    <section className="card">
      <h2 className="text-lg font-semibold text-gray-900">{t('marketplace.payments.history')}</h2>
      <ul className="mt-2 divide-y divide-gray-100">
        {payments.map((p) => (
          <li key={p.id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
            <span className="text-gray-900">{p.description}</span>
            <span className="text-gray-600">
              {formatDate(p.paidAt ?? p.createdAt)} · {formatPrice(p.amount)}
              {p.status === 'REFUNDED' && ` · ${t('marketplace.payments.state.refunded')}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
