'use client';

import Link from 'next/link';
import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AdBanner } from '@/components/ads/AdBanner';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeSection } from '@/components/home/HomeSection';
import { OffersBlock } from '@/components/home/OffersBlock';
import { PlaceTile } from '@/components/home/PlaceTile';
import { TodayBlock } from '@/components/home/TodayBlock';
import { JobCard } from '@/components/jobs/JobCard';
import { ListingCard } from '@/components/listings/ListingCard';
import { businessesApi } from '@/lib/api/businesses';
import { couponsApi } from '@/lib/api/coupons';
import { eventsApi } from '@/lib/api/events';
import { jobsApi } from '@/lib/api/jobs';
import { listingsApi } from '@/lib/api/listings';
import { productsApi } from '@/lib/api/marketplace';
import { categoriesApi } from '@/lib/api/search';
import { settingsApi } from '@/lib/api/settings';
import { rootCategories } from '@/types';
import type { Category, Coupon } from '@/types';
import { brand } from '../../../../packages/brand/tokens';

const FOOD = 'RESTAURANT';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  // Solo negocios aprobados: la lista pública también trae los que están en revisión.
  const verified = { status: 'VERIFIED' };
  const [settings, listings, businesses, food, open, events, offers, coupons, jobs, categories] = useQueries({
    queries: [
      { queryKey: ['home', 'settings'], queryFn: settingsApi.getPublic },
      { queryKey: ['home', 'listings'], queryFn: () => listingsApi.getAll({ limit: 8 }) },
      { queryKey: ['home', 'businesses'], queryFn: () => businessesApi.getAll({ ...verified, limit: 12 }) },
      { queryKey: ['home', 'food'], queryFn: () => businessesApi.getAll({ ...verified, type: FOOD, limit: 5 }) },
      { queryKey: ['home', 'open'], queryFn: () => businessesApi.getAll({ ...verified, openNow: 'true', limit: 3 }) },
      { queryKey: ['home', 'events'], queryFn: () => eventsApi.getAll({ limit: 3, upcoming: true }) },
      { queryKey: ['home', 'offers'], queryFn: () => productsApi.onSale(5) },
      { queryKey: ['home', 'coupons'], queryFn: (): Promise<{ data: Coupon[] }> => couponsApi.getAll({ active: 'true', limit: 3 }) },
      { queryKey: ['home', 'jobs'], queryFn: () => jobsApi.getAll({ limit: 4 }) },
      { queryKey: ['home', 'categories', i18n.language], queryFn: (): Promise<Category[]> => categoriesApi.getAll({ lang: i18n.language }) },
    ],
  });

  const cityName = settings.data?.cityName || brand.defaultCity;
  // Sin los ajustes la portada funciona igual: usa la ciudad por defecto.
  const failed = [listings, businesses, food, open, events, offers, coupons, jobs, categories].filter((q) => q.isError);
  const foodPlaces = food.data?.data ?? [];
  const shops = (businesses.data?.data ?? []).filter((b) => b.businessType !== FOOD).slice(0, 4);
  const jobList = jobs.data?.data ?? [];
  const listingList = listings.data?.data ?? [];
  const roots = rootCategories(categories.data ?? []);

  return (
    <div className="pb-16">
      <HomeHero cityName={cityName} />

      {failed.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <ErrorMessage onRetry={() => failed.forEach((q) => q.refetch())} />
        </div>
      )}

      <TodayBlock cityName={cityName} open={open.data?.data ?? []} events={events.data?.data ?? []} />

      <AdBanner placement="HOME" className="px-4 pt-10" />

      <OffersBlock products={offers.data?.data ?? []} coupons={coupons.data?.data ?? []} />

      {foodPlaces.length > 0 && (
        <HomeSection title={t('common.home.eatTitle')}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
            {foodPlaces.map((b, i) => <PlaceTile key={b.id} business={b} large={i === 0 && foodPlaces.length >= 5} />)}
          </div>
        </HomeSection>
      )}

      <HomeSection
        title={t('common.home.categoriesTitle')}
        hint={t('common.home.listingsHint')}
        more={listingList.length ? { href: '/listings', label: t('common.home.seeAllBusinesses') } : undefined}
      >
        {roots.length > 0 && (
          <ul className="mb-6 flex flex-wrap gap-2">
            {roots.map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 transition-colors hover:border-primary-600 hover:text-primary-700">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {listings.isPending ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-gray-200" />)}
          </div>
        ) : listingList.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {listingList.map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        ) : !listings.isError && (
          <div className="rounded-xl bg-white p-8">
            <p className="text-gray-700">{t('common.home.noListings')}</p>
            <Link href="/listings/create" className="btn-primary mt-4 min-h-11">{t('common.home.publish')}</Link>
          </div>
        )}
      </HomeSection>

      {shops.length > 0 && (
        <HomeSection title={t('common.home.businessesTitle')} more={{ href: '/businesses', label: t('common.home.seeAllBusinesses') }}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
            {shops.map((b) => <PlaceTile key={b.id} business={b} />)}
          </div>
        </HomeSection>
      )}

      {jobList.length > 0 && (
        <HomeSection title={t('common.home.jobsTitle')} more={{ href: '/jobs', label: t('common.home.seeAll') }}>
          <div className="grid gap-4 lg:grid-cols-2">
            {jobList.map((j) => <JobCard key={j.id} job={j} />)}
          </div>
        </HomeSection>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-primary-800 px-6 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-2xl">
            <h2 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">{t('common.home.ctaTitle', { city: cityName })}</h2>
            <p className="mt-2 text-lg text-primary-100">{t('common.home.ctaSubtitle')}</p>
          </div>
          <div className="mt-6 flex flex-shrink-0 flex-col gap-3 sm:flex-row lg:mt-0">
            <Link href="/businesses/create" className="btn-accent min-h-12 px-6 text-base font-semibold">{t('common.home.ctaPrimary')}</Link>
            <Link href="/listings/create" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-primary-300 px-6 text-base font-medium transition-colors hover:bg-primary-700">{t('common.home.ctaSecondary')}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
