'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Clock, Search } from 'lucide-react';
import { businessesApi } from '@/lib/api/businesses';
import { categoriesApi } from '@/lib/api/search';
import { BusinessCard } from '@/components/businesses/BusinessCard';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { groupedCategories } from '@/types';
import type { Business, Category } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function BusinessesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const { t } = useTranslation();

  const page = Number(searchParams.get('page')) || 1;
  const categoryId = searchParams.get('category') || '';
  const search = searchParams.get('q') || '';
  const openNow = searchParams.get('open') === '1';

  const fetchBusinesses = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const params: Record<string, any> = { page, limit: 12 };
      if (categoryId) params.categoryId = categoryId;
      if (search) params.search = search;
      if (openNow) params.openNow = 'true';
      const res = await businessesApi.getAll(params);
      setBusinesses(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setBusinesses([]);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [page, categoryId, search, openNow]);

  useEffect(() => { fetchBusinesses(); }, [fetchBusinesses]);

  useEffect(() => {
    categoriesApi.getAll().then((res) => setCategories(res || [])).catch((e) => notifyError('load', e));
  }, []);

  const updateParam = (key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) p.set(key, value); else p.delete(key);
    p.delete('page');
    router.push(`/businesses?${p.toString()}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('navigation.businesses')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('common.businesses.subtitle')}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            defaultValue={search}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParam('q', (e.target as HTMLInputElement).value);
            }}
            className="input-field pl-10"
            placeholder={t('common.businesses.searchPlaceholder')}
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => updateParam('category', e.target.value)}
          className="input-field sm:w-48"
          aria-label={t('common.listings.categoryLabel')}
          title={t('common.listings.categoryLabel')}
        >
          <option value="">{t('common.businesses.allCategories')}</option>
          {groupedCategories(categories).map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.parentId ? `\u00a0\u00a0\u00a0${cat.name}` : cat.name}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => updateParam('open', openNow ? '' : '1')}
          aria-pressed={openNow}
          className={openNow ? 'btn-primary' : 'btn-secondary'}
        >
          <Clock className="mr-1.5 h-4 w-4" aria-hidden="true" /> {t('common.openStatus.openNow')}
        </button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : loadFailed ? (
        <ErrorMessage onRetry={fetchBusinesses} />
      ) : businesses.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-8">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', String(p));
                  router.push(`/businesses?${params.toString()}`);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title={t('common.businesses.noResultsTitle')}
          description={openNow ? t('common.openStatus.noneOpen') : t('common.businesses.noResultsDescription')}
        />
      )}
    </div>
  );
}
