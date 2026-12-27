'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search as SearchIcon, TrendingUp, Clock, X } from 'lucide-react';
import { searchApi } from '@/lib/api/search';
import { ListingCard } from '@/components/listings/ListingCard';
import { BusinessCard } from '@/components/businesses/BusinessCard';
import { EventCard } from '@/components/events/EventCard';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { JobCard } from '@/components/jobs/JobCard';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import type { Listing, Business, Event, Job, ProductHit } from '@/types';
import { notifyError } from '@/lib/notify';

interface SearchResults {
  products?: ProductHit[];
  listings?: Listing[];
  businesses?: Business[];
  events?: Event[];
  jobs?: Job[];
}

export default function SearchPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const entity = searchParams.get('entity') || '';

  const [results, setResults] = useState<SearchResults>({});
  const [trending, setTrending] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [searchInput, setSearchInput] = useState(query);

  const fetchResults = useCallback(async () => {
    if (!query) return;
    setLoading(true);
    setLoadFailed(false);
    try {
      const params: Record<string, string | number> = { q: query };
      if (entity) params.entity = entity;
      const data = await searchApi.global(params);
      // Map from API SearchResults to local format
      setResults({
        products: data.results?.products?.data,
        listings: data.results?.listings?.data,
        businesses: data.results?.businesses?.data,
        events: data.results?.events?.data,
        jobs: data.results?.jobs?.data,
      });
    } catch {
      setResults({});
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [query, entity]);

  // La búsqueda también llega desde la cabecera, la portada o el botón «atrás».
  useEffect(() => setSearchInput(query), [query]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  useEffect(() => {
    searchApi.trending().then(setTrending).catch((e) => notifyError('load', e));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchInput.trim())}`);
    }
  };

  const setEntity = (e: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (e) p.set('entity', e); else p.delete('entity');
    router.push(`/search?${p.toString()}`, { scroll: false });
  };

  const totalResults =
    (results.products?.length || 0) +
    (results.listings?.length || 0) +
    (results.businesses?.length || 0) +
    (results.events?.length || 0) +
    (results.jobs?.length || 0);

  const entityTabs = [
    { key: '', label: t('web.search.all') },
    { key: 'products', label: t('web.search.products') },
    { key: 'listings', label: t('web.search.listings') },
    { key: 'businesses', label: t('web.search.businesses') },
    { key: 'events', label: t('web.search.events') },
    { key: 'jobs', label: t('web.search.jobs') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="mx-auto max-w-2xl">
        <div className="relative">
          <SearchIcon className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-12 pr-4 text-lg focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
            placeholder={t('web.search.placeholder')}
          />
        </div>
      </form>

      {/* No query — show trending */}
      {!query && (
        <div className="mx-auto mt-12 max-w-2xl">
          {trending.length > 0 && (
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                <TrendingUp className="h-5 w-5 text-accent-500" />
                {t('web.search.trending')}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {trending.map((term) => (
                  <button
                    key={term}
                    onClick={() => {
                      setSearchInput(term);
                      router.push(`/search?q=${encodeURIComponent(term)}`);
                    }}
                    className="rounded-full bg-gray-100 px-4 py-2 text-sm text-gray-700 hover:bg-gray-200"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {query && (
        <>
          {/* Entity tabs */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
            {entityTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setEntity(tab.key)}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  entity === tab.key
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner size="lg" />
            </div>
          ) : loadFailed ? (
            <ErrorMessage onRetry={fetchResults} />
          ) : totalResults > 0 ? (
            <div className="mt-8 space-y-10">
              {/* Productos del catálogo de los negocios */}
              {results.products && results.products.length > 0 && (
                <div>
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    {t('web.search.products')} ({results.products.length})
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {results.products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              )}

              {/* Listings */}
              {results.listings && results.listings.length > 0 && (!entity || entity === 'listings') && (
                <div>
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    {t('web.search.listings')} ({results.listings.length})
                  </h2>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {results.listings.map((listing) => (
                      <ListingCard key={listing.id} listing={listing} />
                    ))}
                  </div>
                </div>
              )}

              {/* Businesses */}
              {results.businesses && results.businesses.length > 0 && (!entity || entity === 'businesses') && (
                <div>
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    {t('web.search.businesses')} ({results.businesses.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {results.businesses.map((biz) => (
                      <BusinessCard key={biz.id} business={biz} />
                    ))}
                  </div>
                </div>
              )}

              {/* Events */}
              {results.events && results.events.length > 0 && (!entity || entity === 'events') && (
                <div>
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    {t('web.search.events')} ({results.events.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {results.events.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                </div>
              )}

              {/* Jobs */}
              {results.jobs && results.jobs.length > 0 && (!entity || entity === 'jobs') && (
                <div>
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    {t('web.search.jobs')} ({results.jobs.length})
                  </h2>
                  <div className="space-y-4">
                    {results.jobs.map((job) => (
                      <JobCard key={job.id} job={job} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              icon={<SearchIcon className="h-8 w-8 text-gray-400" />}
              title={t('web.search.noResults', { query })}
              description={t('web.search.noResultsHint')}
            />
          )}
        </>
      )}
    </div>
  );
}
