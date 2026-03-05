'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { listingsApi } from '@/lib/api/listings';
import { categoriesApi } from '@/lib/api/search';
import { ListingCard } from '@/components/listings/ListingCard';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import type { Listing, Category } from '@/types';
import { LISTING_TYPES, CONDITIONS } from '@/lib/utils/constants';

export default function ListingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const page = Number(searchParams.get('page')) || 1;
  const categoryId = searchParams.get('category') || '';
  const type = searchParams.get('type') || '';
  const condition = searchParams.get('condition') || '';
  const search = searchParams.get('q') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, limit: 20 };
      if (categoryId) params.categoryId = categoryId;
      if (type) params.type = type;
      if (condition) params.condition = condition;
      if (search) params.search = search;
      if (minPrice) params.minPrice = Number(minPrice);
      if (maxPrice) params.maxPrice = Number(maxPrice);

      const res = await listingsApi.getAll(params);
      setListings(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [page, categoryId, type, condition, search, minPrice, maxPrice]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    categoriesApi.getAll().then((res) => setCategories(res || [])).catch(() => {});
  }, []);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.push(`/listings?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push('/listings');
  };

  const hasActiveFilters = categoryId || type || condition || minPrice || maxPrice;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('common.listings.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Encuentra lo que necesitas en tu comunidad
          </p>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="btn-secondary flex items-center gap-2 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filtros
        </button>
      </div>

      <div className="mt-6 flex gap-8">
        {/* Sidebar Filters */}
        <aside className={`${showFilters ? 'block' : 'hidden'} w-full lg:block lg:w-64 lg:flex-shrink-0`}>
          <div className="space-y-6 rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Filtros</h3>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-xs text-primary-600 hover:text-primary-700">
                  Limpiar todo
                </button>
              )}
            </div>

            {/* Search */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  defaultValue={search}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') updateFilter('q', (e.target as HTMLInputElement).value);
                  }}
                  className="input-field pl-10"
                  placeholder="Buscar..."
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{t('common.listings.categoryLabel')}</label>
              <select
                value={categoryId}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="input-field"
                aria-label="Filtrar por categoría"
                title="Filtrar por categoría"
              >
                <option value="">Todas</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Tipo</label>
              <select
                value={type}
                onChange={(e) => updateFilter('type', e.target.value)}
                className="input-field"
                aria-label="Filtrar por tipo"
                title="Filtrar por tipo"
              >
                <option value="">Todos</option>
                {LISTING_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {/* Condition */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Condición</label>
              <select
                value={condition}
                onChange={(e) => updateFilter('condition', e.target.value)}
                className="input-field"
                aria-label="Filtrar por condición"
                title="Filtrar por condición"
              >
                <option value="">Todas</option>
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Precio</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  defaultValue={minPrice}
                  onBlur={(e) => updateFilter('minPrice', e.target.value)}
                  className="input-field"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={maxPrice}
                  onBlur={(e) => updateFilter('maxPrice', e.target.value)}
                  className="input-field"
                  placeholder="Max"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Listings Grid */}
        <div className="flex-1">
          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="mb-4 flex flex-wrap gap-2">
              {categoryId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  Categoría
                  <button
                    onClick={() => updateFilter('category', '')}
                    aria-label="Quitar filtro de categoría"
                    title="Quitar filtro de categoría"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {type && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {LISTING_TYPES.find((t) => t.value === type)?.label || type}
                  <button
                    onClick={() => updateFilter('type', '')}
                    aria-label="Quitar filtro de tipo"
                    title="Quitar filtro de tipo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {condition && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {CONDITIONS.find((c) => c.value === condition)?.label || condition}
                  <button
                    onClick={() => updateFilter('condition', '')}
                    aria-label="Quitar filtro de condición"
                    title="Quitar filtro de condición"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner size="lg" />
            </div>
          ) : listings.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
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
                      router.push(`/listings?${params.toString()}`);
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title="No se encontraron publicaciones"
              description="Intenta ajustar tus filtros o busca algo diferente"
              actionLabel="Limpiar filtros"
              onAction={clearFilters}
            />
          )}
        </div>
      </div>
    </div>
  );
}
