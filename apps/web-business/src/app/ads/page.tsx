'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { BannerOrder } from '@/components/ads/BannerOrder';
import { JobHighlightOrder } from '@/components/ads/JobHighlightOrder';
import { PaymentHistory } from '@/components/payments/PaymentHistory';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { useAds } from '@/lib/usePlan';
import { formatDate, formatPrice } from '@/lib/utils';
import { BANNER_PLACEMENTS } from '@/types';

function PriceList({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
      {rows.map(([label, price]) => (
        <li key={label} className="flex justify-between gap-3 px-4 py-2.5">
          <span className="text-gray-600">{label}</span>
          <strong className="text-gray-900">{price}</strong>
        </li>
      ))}
    </ul>
  );
}

function AdsContent() {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.ads.${key}`, options) as string;
  const router = useRouter();
  const business = useCurrentBusiness()!;
  const { data: ads, isError, refetch } = useAds();
  const [ordering, setOrdering] = useState(false);
  const off = ads?.enabled === false;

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
  if (!ads?.enabled) return <LoadingSpinner size="lg" className="py-20" />;

  return (
    <div className="max-w-4xl space-y-6 text-sm">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{tr('pageTitle')}</h1>
        <p className="mt-1 text-gray-500">{tr('pageSubtitle')}</p>
      </div>

      {ads.banners && (
        <section className="card space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{tr('bannersTitle')}</h2>
            <p className="text-gray-600">{tr('bannersText')}</p>
          </div>
          {ads.banners.prices && <PriceList rows={BANNER_PLACEMENTS.map((p) => [tr(`placement.${p}`), tr('perWeek', { price: formatPrice(ads.banners!.prices![p]) })])} />}
          {ads.onlinePayment && ads.banners.prices && <button className="btn-primary" onClick={() => setOrdering(true)}>{tr('orderTitle')}</button>}
          <h3 className="font-medium text-gray-900">{tr('myBanners')}</h3>
          {ads.banners.items.length ? (
            <ul className="divide-y divide-gray-100">
              {ads.banners.items.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.image} alt="" className="aspect-[3/1] w-36 rounded-md bg-gray-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900">{b.title}</p>
                    <p className="text-gray-500">{tr(`placement.${b.placement}`)} · {formatDate(b.startDate)} – {formatDate(b.endDate)}</p>
                    {b.review !== 'APPROVED' && (
                      <p className={b.review === 'REJECTED' ? 'text-red-700' : 'text-accent-800'}>
                        {tr(`review.${b.review}`)}{b.rejectReason && `: ${b.rejectReason}`}
                      </p>
                    )}
                  </div>
                  <dl className="flex gap-6 text-center">
                    {([['views', b.impressions], ['clicks', b.clicks]] as const).map(([key, value]) => (
                      <div key={key}>
                        <dd className="text-lg font-bold text-gray-900">{value}</dd>
                        <dt className="text-xs text-gray-500">{tr(key)}</dt>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">{tr('noBanners')}</p>
          )}
        </section>
      )}

      {ads.highlights && (
        <section className="card space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{tr('jobsTitle')}</h2>
            <p className="text-gray-600">{tr('jobsText')}</p>
          </div>
          {ads.highlights.prices && <PriceList rows={ads.highlights.prices.job.map((p) => [tr('days', { count: p.days }), formatPrice(p.price)])} />}
          {ads.onlinePayment && ads.highlights.prices && <JobHighlightOrder businessId={business.id} prices={ads.highlights.prices.job} />}
          {ads.highlights.jobs.length ? (
            <ul className="space-y-1">
              {ads.highlights.jobs.map((j) => (
                <li key={j.id}>
                  <span className="font-medium text-gray-900">{j.title}</span> <span className="text-gray-500">· {tr('until', { date: formatDate(j.featuredUntil) })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">{tr('noJobs')}</p>
          )}
        </section>
      )}

      <PaymentHistory businessId={business.id} types={['BANNER', 'HIGHLIGHT']} />
      {ordering && ads.banners?.prices && <BannerOrder businessId={business.id} prices={ads.banners.prices} onClose={() => setOrdering(false)} />}

      {!ads.onlinePayment && (ads.banners?.prices || ads.highlights?.prices) && <p className="text-gray-600">
        {ads.contactEmail ? (
          <>
            {tr('contact')}{' '}
            <a className="font-medium text-primary-700 underline" href={`mailto:${ads.contactEmail}?subject=${encodeURIComponent(tr('businessSubject', { name: business.name }))}`}>
              {ads.contactEmail}
            </a>
          </>
        ) : (
          tr('noContact')
        )}
      </p>}
    </div>
  );
}

export default function AdsPage() {
  return (
    <BusinessLayout>
      <AdsContent />
    </BusinessLayout>
  );
}
