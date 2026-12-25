'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { categoriesApi } from '@/lib/api/search';
import { listingsApi } from '@/lib/api/listings';
import { ListingCard } from '@/components/listings/ListingCard';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { CategoryIcon } from '@/components/categories/CategoryIcon';
import { childCategories } from '@/types';
import type { Listing, Category } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function CategoryPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const slug = params.slug as string;

  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const { t, i18n } = useTranslation();

  const category = categories.find((c) => c.slug === slug);
  const categoryId = category?.id;
  // En una subcategoría se siguen viendo sus hermanas, para poder cambiar.
  const root = category?.parentId ? categories.find((c) => c.id === category.parentId) : category;
  const subcategories = childCategories(categories, root?.id);

  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    categoriesApi
      .getAll({ lang: i18n.language })
      .then((res) => {
        setCategories(res || []);
        // Dirección que no existe: sin anuncios que pedir, se muestra el aviso de vacío.
        if (!res?.some((c) => c.slug === slug)) setLoading(false);
      })
      .catch((e) => {
        notifyError('load', e);
        setLoading(false);
      });
  }, [slug, i18n.language]);

  const fetchListings = useCallback(async () => {
    if (!categoryId) return;
    setLoading(true);
    try {
      const res = await listingsApi.getAll({ categoryId, page, limit: 20 });
      setListings(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch (e) {
      notifyError('load', e);
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [categoryId, page]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> {t('common.actions.back')}
      </button>

      <div className="flex items-center gap-3">
        <CategoryIcon iconName={category?.icon} slug={category?.slug} className="h-12 w-12" />
        <h1 className="text-3xl font-bold text-gray-900">
          {category?.name || slug}
        </h1>
        {categoryId && (
          <Link href={`/listings?category=${categoryId}`} className="btn-secondary ml-auto flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            {t('common.fields.title')}
          </Link>
        )}
      </div>
      {category?.description && (
        <p className="mt-2 text-sm text-gray-500">{category.description}</p>
      )}

      {root && subcategories.length > 0 && (
        <nav className="mt-6 flex flex-wrap gap-2" aria-label={t('common.categories.title')}>
          {[root, ...subcategories].map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              aria-current={c.slug === slug ? 'page' : undefined}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                c.slug === slug ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 shadow-sm hover:bg-gray-100'
              }`}
            >
              {c.id === root.id ? t('common.categories.all') : c.name}
            </Link>
          ))}
        </nav>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : listings.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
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
                  router.push(`/categories/${slug}?${params.toString()}`);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title={t('common.categories.emptyTitle')}
          description={t('common.categories.emptyDescription')}
          actionLabel={t('common.categories.viewAllListings')}
          onAction={() => router.push('/listings')}
        />
      )}
    </div>
  );
}
