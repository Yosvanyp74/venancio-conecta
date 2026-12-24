'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { notifyReason, notifySuccess } from '@/lib/notify';
import { cn, formatDate, formatDateTime, formatPrice } from '@/lib/utils';
import type { AdminPayment } from '@/types';

const FILTERS = ['', 'COMPLETED', 'PENDING', 'REFUNDED', 'FAILED', 'PROBLEM'] as const;
const COLORS: Record<string, string> = {
  COMPLETED: 'bg-primary-100 text-primary-800',
  PENDING: 'bg-accent-100 text-accent-800',
};

export default function PaymentsPage() {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`web.admin.payments.${key}`, options) as string;
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<(typeof FILTERS)[number]>('');
  const [page, setPage] = useState(1);

  const payments = useQuery({ queryKey: ['admin', 'payments', status, page], queryFn: () => adminApi.getPayments({ status: status || undefined, page }) });
  const subscriptions = useQuery({ queryKey: ['admin', 'subscriptions'], queryFn: adminApi.getSubscriptions });

  const refund = useMutation({
    mutationFn: adminApi.refundPayment,
    onSuccess: () => {
      notifySuccess(tr('refunded'));
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    },
    onError: notifyReason,
  });
  const cancel = useMutation({
    mutationFn: adminApi.cancelSubscription,
    onSuccess: () => {
      notifySuccess(tr('cancelled'));
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
    },
    onError: notifyReason,
  });

  const payer = (p: AdminPayment) => p.business?.name ?? `${p.user.firstName} ${p.user.lastName}`;

  return (
    <AdminLayout>
      <div className="space-y-6 text-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tr('title')}</h1>
          <p className="mt-1 text-gray-500">{tr('subtitle')}</p>
        </div>

        {payments.isError || subscriptions.isError ? (
          <div className="card text-center text-gray-600">
            {t('web.admin.errors.load')}{' '}
            <button className="underline" onClick={() => [payments, subscriptions].forEach((q) => q.refetch())}>{t('web.common.retry')}</button>
          </div>
        ) : !payments.data || !subscriptions.data ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : (
          <>
            {subscriptions.data.length > 0 && (
              <section className="rounded-lg bg-white shadow">
                <h2 className="border-b border-gray-200 px-4 py-3 font-semibold text-gray-900">{tr('subscriptions')}</h2>
                <ul className="divide-y divide-gray-100">
                  {subscriptions.data.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <Link href={`/businesses/${s.business.id}`} className="font-medium text-gray-900 hover:underline">{s.business.name}</Link>
                        <p className="text-gray-500">
                          {[
                            t(`marketplace.merchant.plan.names.${s.plan}`),
                            t('marketplace.merchant.plan.perMonth', { price: formatPrice(s.price) }),
                            s.status === 'PAUSED' ? tr('paused') : s.nextBillingDate && tr('next', { date: formatDate(s.nextBillingDate) }),
                          ].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <button className="btn-secondary" disabled={cancel.isPending} onClick={() => window.confirm(tr('confirmCancel', { name: s.business.name })) && cancel.mutate(s.business.id)}>
                        {tr('cancelRenewal')}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-lg bg-white shadow">
              <div className="flex flex-wrap gap-2 border-b border-gray-200 px-4 py-3">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    aria-pressed={status === f}
                    className={cn('rounded-full px-3 py-1 font-medium', status === f ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}
                    onClick={() => {
                      setStatus(f);
                      setPage(1);
                    }}
                  >
                    {tr(`filter.${f || 'all'}`)}
                  </button>
                ))}
              </div>
              {payments.data.data.length ? (
                <ul className="divide-y divide-gray-100">
                  {payments.data.data.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">
                          {p.description}{' '}
                          <span className={cn('ml-1 rounded-full px-2 py-0.5 text-xs font-medium', COLORS[p.status] ?? 'bg-gray-100 text-gray-600')}>{tr(`filter.${p.status}`)}</span>
                        </p>
                        <p className="text-gray-500">
                          {[payer(p), formatDateTime(p.paidAt ?? p.createdAt), p.externalId && `Mercado Pago ${p.externalId}`].filter(Boolean).join(' · ')}
                        </p>
                        {p.problem && <p className="text-red-700">{tr('problem')}</p>}
                      </div>
                      <strong className="text-gray-900">{formatPrice(p.amount)}</strong>
                      {p.status === 'COMPLETED' && (
                        <button
                          className="btn-secondary"
                          disabled={refund.isPending}
                          onClick={() => window.confirm(tr('confirmRefund', { price: formatPrice(p.amount), name: payer(p) })) && refund.mutate(p.id)}
                        >
                          {tr('refund')}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-8 text-center text-gray-500">{tr('empty')}</p>
              )}
              {payments.data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
                  <button className="btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label={t('common.actions.back')}><ChevronLeft className="h-4 w-4" /></button>
                  {tr('page', { page, total: payments.data.totalPages })}
                  <button className="btn-secondary" disabled={page >= payments.data.totalPages} onClick={() => setPage(page + 1)} aria-label={t('common.actions.next')}><ChevronRight className="h-4 w-4" /></button>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
