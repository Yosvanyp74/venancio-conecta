'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { PaymentHistory } from '@/components/payments/PaymentHistory';
import { PlanPayment, RenewalCard } from '@/components/payments/PlanPayment';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { usePlan } from '@/lib/usePlan';
import { cn, formatDate, formatPrice } from '@/lib/utils';
import type { PlanConfig } from '@/types';

function Usage({ label, used, max }: { label: string; used: number; max: number | null }) {
  const { t } = useTranslation();
  const over = max !== null && used > max;
  return (
    <div>
      <div className="flex justify-between gap-3">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="text-gray-600">
          {max === null ? t('marketplace.merchant.plan.usageUnlimited', { used }) : t('marketplace.merchant.plan.usageOf', { used, max })}
        </span>
      </div>
      {max !== null && (
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
          <div className={cn('h-full rounded-full', used >= max ? 'bg-accent-500' : 'bg-primary-600')} style={{ width: `${max ? Math.min(100, (used / max) * 100) : 100}%` }} />
        </div>
      )}
      {over && <p className="mt-1 text-xs text-accent-900">{t('marketplace.merchant.plan.over')}</p>}
    </div>
  );
}

function PlanContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const business = useCurrentBusiness()!;
  const { data: plan, isLoading, isError, refetch } = usePlan();
  const [buying, setBuying] = useState<PlanConfig | null>(null);
  const off = plan?.enabled === false;

  useEffect(() => {
    if (off) router.replace('/dashboard');
  }, [off, router]);

  if (isError) {
    return (
      <div className="card text-center text-sm text-gray-600">
        {t('marketplace.merchant.errors.load')}{' '}
        <button className="underline" onClick={() => refetch()}>{t('web.common.retry')}</button>
      </div>
    );
  }
  if (isLoading || !plan?.enabled) return <LoadingSpinner size="lg" className="py-20" />;

  const renewing = plan.subscription?.status === 'ACTIVE' || plan.subscription?.status === 'PAUSED';
  // Un plan de cortesía sin fecha de fin no se paga.
  const canPay = plan.onlinePayment && !renewing && (plan.plan === 'FREE' || !!plan.expiresAt);
  const features = (p: PlanConfig): [string, boolean][] => [
    [p.maxProducts === null ? t('marketplace.merchant.plan.productsUnlimited') : t('marketplace.merchant.plan.productsUpTo', { count: p.maxProducts }), true],
    [p.maxCoupons === null ? t('marketplace.merchant.plan.couponsUnlimited') : t('marketplace.merchant.plan.couponsUpTo', { count: p.maxCoupons }), true],
    [t(`marketplace.merchant.plan.${p.onlineOrders ? 'withOrders' : 'withoutOrders'}`), p.onlineOrders],
  ];

  return (
    <div className="max-w-5xl space-y-6 text-sm">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('marketplace.merchant.plan.title')}: {t(`marketplace.merchant.plan.names.${plan.plan}`)}
        </h1>
        {plan.expiresAt && <p className="mt-1 text-gray-600">{t(plan.subscription?.status === 'ACTIVE' ? 'marketplace.payments.plan.paidUntil' : 'marketplace.merchant.plan.until', { date: formatDate(plan.expiresAt) })}</p>}
      </div>
      {plan.test && <p className="rounded-lg bg-accent-50 p-3 text-accent-900">{t('marketplace.merchant.plan.test')}</p>}
      {plan.graceUntil && <p className="rounded-lg bg-primary-50 p-3 text-primary-900">{t('marketplace.merchant.plan.grace', { date: formatDate(plan.graceUntil) })}</p>}

      {plan.subscription && <RenewalCard businessId={business.id} subscription={plan.subscription} />}

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('marketplace.merchant.plan.usage')}</h2>
        <Usage label={t('marketplace.merchant.plan.products')} used={plan.usage.products} max={plan.limits.maxProducts} />
        <Usage label={t('marketplace.merchant.plan.coupons')} used={plan.usage.coupons} max={plan.limits.maxCoupons} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">{t('marketplace.merchant.plan.compare')}</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plan.plans.map((p) => (
            <div key={p.plan} className={cn('card space-y-3', p.plan === plan.plan && 'ring-2 ring-primary-600')}>
              <div>
                <p className="font-semibold text-gray-900">{t(`marketplace.merchant.plan.names.${p.plan}`)}</p>
                {p.plan === plan.plan && <p className="text-xs font-medium text-primary-700">{t('marketplace.merchant.plan.current')}</p>}
              </div>
              <p className="text-lg font-bold text-gray-900">
                {p.price > 0 ? t('marketplace.merchant.plan.perMonth', { price: formatPrice(p.price) }) : t('marketplace.merchant.plan.free')}
              </p>
              <ul className="space-y-1 text-gray-600">
                {features(p).map(([text, included]) => (
                  <li key={text} className="flex items-start gap-2">
                    {included ? <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-600" /> : <Minus className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />}
                    {text}
                  </li>
                ))}
              </ul>
              {canPay && p.available && p.price > 0 && (
                <button className="btn-primary w-full" onClick={() => setBuying(p)}>
                  {t(`marketplace.payments.plan.${p.plan === plan.plan ? 'extend' : 'choose'}`)}
                </button>
              )}
            </div>
          ))}
        </div>
        {!plan.onlinePayment && plan.contactEmail && (
          <p className="mt-4 text-gray-600">
            {t('marketplace.merchant.plan.contact')}{' '}
            <a
              className="font-medium text-primary-700 underline"
              href={`mailto:${plan.contactEmail}?subject=${encodeURIComponent(t('marketplace.merchant.plan.contactSubject', { name: business.name }))}`}
            >
              {plan.contactEmail}
            </a>
          </p>
        )}
      </section>
      <PaymentHistory businessId={business.id} types={['PLAN']} />
      {buying && <PlanPayment businessId={business.id} current={plan} plan={buying} onClose={() => setBuying(null)} />}
    </div>
  );
}

export default function PlanPage() {
  return (
    <BusinessLayout>
      <PlanContent />
    </BusinessLayout>
  );
}
