'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, MapPin, ShoppingBag, Briefcase, Calendar, Tag, Store, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { listingsApi } from '@/lib/api/listings';
import { businessesApi } from '@/lib/api/businesses';
import { eventsApi } from '@/lib/api/events';
import { categoriesApi } from '@/lib/api/search';
import { AdBanner } from '@/components/ads/AdBanner';
import { ListingCard } from '@/components/listings/ListingCard';
import { BusinessCard } from '@/components/businesses/BusinessCard';
import { EventCard } from '@/components/events/EventCard';
import { CategoryIcon } from '@/components/categories/CategoryIcon';
import { rootCategories } from '@/types';
import type { Listing, Business, Event, Category } from '@/types';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { settingsApi, type PublicSettings } from '@/lib/api/settings';
import { brand } from '../../../../packages/brand/tokens';
import { useTranslation } from 'react-i18next';

export default function HomePage() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [city, setCity] = useState<PublicSettings | null>(null);

  useEffect(() => {
    settingsApi
      .getPublic()
      .then(setCity)
      .catch(() =>
        setCity({
          platformName: brand.name,
          platformDescription: '',
          cityName: brand.defaultCity,
          cityState: brand.defaultState,
          citySlogan: '',
          contactEmail: '',
          supportPhone: '',
          maxImagesPerListing: 10,
        }),
      );
  }, []);

  useEffect(() => {
    async function fetchData() {
      try {
        const [listingsRes, businessesRes, eventsRes, categoriesRes] = await Promise.allSettled([
          listingsApi.getAll({ limit: 8 }),
          businessesApi.getAll({ limit: 6 }),
          eventsApi.getAll({ limit: 4, upcoming: true }),
          categoriesApi.getAll({ lang: i18n.language }),
        ]);

        setLoadFailed(
          [listingsRes, businessesRes, eventsRes, categoriesRes].some((r) => r.status === 'rejected'),
        );
        if (listingsRes.status === 'fulfilled') setListings(listingsRes.value.data || []);
        if (businessesRes.status === 'fulfilled') setBusinesses(businessesRes.value.data || []);
        if (eventsRes.status === 'fulfilled') setEvents(eventsRes.value.data || []);
        if (categoriesRes.status === 'fulfilled') setCategories(rootCategories(categoriesRes.value ?? []).slice(0, 8));
      } catch {
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [i18n.language]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const heroFeatures = [
    { icon: ShoppingBag, label: t('common.home.quickAccess.buySell'), href: '/listings' },
    { icon: Store, label: t('common.home.quickAccess.businesses'), href: '/businesses' },
    { icon: Briefcase, label: t('common.home.quickAccess.jobs'), href: '/jobs' },
    { icon: Calendar, label: t('common.home.quickAccess.events'), href: '/events' },
    { icon: Tag, label: t('common.home.quickAccess.coupons'), href: '/coupons' },
  ];

  return (
    <>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="text-center">
            {city?.cityName && (
              <div className="mb-6 flex flex-col items-center gap-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium backdrop-blur-sm">
                  <MapPin className="h-4 w-4 text-accent-300" aria-hidden="true" />
                  {city.cityState
                    ? t('web.home.heroCity', { city: city.cityName, state: city.cityState })
                    : city.cityName}
                </span>
                {city.citySlogan && (
                  <span className="text-xs font-semibold uppercase tracking-widest text-accent-300">
                    {city.citySlogan}
                  </span>
                )}
              </div>
            )}
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              {t('common.home.heroTitleStart')}
              <br />
              <span className="text-accent-400">{t('common.home.heroTitleHighlight')}</span>
            </h1>
            <p className="mt-4 text-lg text-primary-100 sm:text-xl">
              {city?.cityName
                ? t('web.home.heroSubtitleCity', { city: city.cityName })
                : t('common.home.heroSubtitle')}
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="mx-auto mt-8 max-w-2xl">
              <div className="flex items-center rounded-xl bg-white p-1.5 shadow-xl">
                <div className="flex flex-1 items-center px-3">
                  <Search className="h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder={t('common.home.heroSearchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-accent rounded-lg px-6 py-2.5">
                  {t('common.home.heroSearchButton')}
                </button>
              </div>
            </form>

            {/* Quick Access */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              {heroFeatures.map(({ icon: Icon, label, href }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/20"
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {loadFailed && !loading && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <ErrorMessage onRetry={() => window.location.reload()} />
        </div>
      )}

      <AdBanner placement="HOME" className="px-4 pt-8" />

      {/* Categories Section */}
      {categories.length > 0 && (
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <h2 className="section-title">{t('common.home.categoriesTitle')}</h2>
              <Link
                href="/categories"
                className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                {t('common.home.seeAll')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="flex flex-col items-center gap-2 rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <CategoryIcon iconName={cat.icon} slug={cat.slug} className="h-12 w-12" />
                  <span className="text-center text-sm font-medium text-gray-700">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Listings */}
      <section className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="section-title">{t('common.home.recentListings')}</h2>
            <Link
              href="/listings"
              className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              {t('common.home.seeAll')} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {loading ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-xl bg-gray-100" />
              ))}
            </div>
          ) : listings.length > 0 ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <p className="mt-6 text-center text-gray-500">{t('common.home.noListings')}</p>
          )}
        </div>
      </section>

      {/* Businesses */}
      {businesses.length > 0 && (
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <h2 className="section-title">{t('common.home.featuredBusinesses')}</h2>
              <Link
                href="/businesses"
                className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                {t('common.home.seeAllBusinesses')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {businesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Events */}
      {events.length > 0 && (
        <section className="bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <h2 className="section-title">{t('common.home.upcomingEvents')}</h2>
              <Link
                href="/events"
                className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                {t('common.home.seeAllBusinesses')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-accent-500 to-accent-600 py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            {t('common.home.ctaTitle')}
          </h2>
          <p className="mt-3 text-lg text-white/90">
            {t('common.home.ctaSubtitle')}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/businesses/create" className="btn-primary bg-white !text-accent-600 hover:bg-gray-50 px-8 py-3 text-base">
              {t('common.home.ctaPrimary')}
            </Link>
            <Link href="/listings/create" className="btn-secondary border-white text-white hover:bg-white/10 px-8 py-3 text-base">
              {t('common.home.ctaSecondary')}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
