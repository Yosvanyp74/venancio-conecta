'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Briefcase, Calendar, Cross, Search, ShoppingBag, Store, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cityPhoto } from '@/lib/cityPhoto';

const SECTIONS = [
  { icon: ShoppingBag, key: 'buySell', href: '/listings' },
  { icon: Store, key: 'businesses', href: '/businesses' },
  { icon: Briefcase, key: 'jobs', href: '/jobs' },
  { icon: Calendar, key: 'events', href: '/events' },
  { icon: Tag, key: 'coupons', href: '/coupons' },
  { icon: Cross, key: 'utilities', href: '/utilities' },
];

export function HomeHero({ cityName }: { cityName: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <section className="bg-primary-800 text-white">
      <div className={cityPhoto ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,40%)]' : ''}>
        {cityPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cityPhoto}
            alt={t('common.home.photoAlt', { city: cityName })}
            width={763}
            height={1040}
            className="h-56 w-full object-cover object-[50%_22%] sm:h-[26rem] sm:object-[50%_35%] lg:order-2 lg:h-full lg:max-h-[36rem] lg:object-[50%_60%]"
          />
        )}
        {/* El margen izquierdo sigue al del resto de la página (80rem centrados) */}
        <div className={`px-4 py-10 sm:px-6 sm:py-14 lg:flex lg:min-h-[34rem] lg:items-center lg:py-16 lg:pr-16 ${cityPhoto ? 'lg:pl-[max(2rem,calc(100%/1.2-38rem))]' : 'lg:pl-[max(2rem,calc(50%-38rem))]'}`}>
          <div className="w-full max-w-2xl">
            <h1 className="text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
              {/* El nombre de la ciudad no se parte entre dos líneas */}
              {t('common.home.heroTitle', { city: cityName.replace(/ /g, '\u00a0') })}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-primary-100">{t('common.home.heroSubtitle')}</p>
            <form onSubmit={search} role="search" className="mt-8 flex items-center gap-2 rounded-xl bg-white p-1.5 focus-within:ring-4 focus-within:ring-accent-400">
              <Search className="ml-2 h-5 w-5 flex-shrink-0 sm:ml-3 text-gray-500" aria-hidden="true" />
              <input
                type="search"
                aria-label={t('common.home.heroSearchPlaceholder')}
                placeholder={t('common.home.heroSearchPlaceholder')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-3 text-base text-gray-900 placeholder:text-gray-500 focus:outline-none"
              />
              <button type="submit" className="btn-accent min-h-12 px-4 text-base font-semibold sm:px-6">
                {t('common.home.heroSearchButton')}
              </button>
            </form>
          </div>
        </div>
      </div>

      <nav className="border-b border-gray-200 bg-white text-gray-800">
        <ul className="mx-auto grid max-w-7xl grid-cols-3 px-2 sm:px-4 md:grid-cols-6 lg:px-6">
          {SECTIONS.map(({ icon: Icon, key, href }) => (
            <li key={key}>
              <Link
                href={href}
                className="flex h-full min-h-[4.5rem] flex-col items-center gap-1.5 rounded-lg px-2 py-3 text-center text-sm font-medium transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
              >
                <Icon className="h-6 w-6 text-primary-600" strokeWidth={1.75} aria-hidden="true" />
                {t(`common.home.quickAccess.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
