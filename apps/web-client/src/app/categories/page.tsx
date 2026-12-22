'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { categoriesApi } from '@/lib/api/search';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { CategoryIcon } from '@/components/categories/CategoryIcon';
import { rootCategories } from '@/types';
import type { Category } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    categoriesApi
      .getAll({ lang: i18n.language })
      .then((res) => setCategories(res || []))
      .catch((e) => notifyError('load', e))
      .finally(() => setLoading(false));
  }, [i18n.language]);

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900">{t('common.categories.title')}</h1>
      <p className="mt-1 text-sm text-gray-500">{t('common.categories.subtitle')}</p>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {rootCategories(categories).map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md hover:-translate-y-0.5"
          >
            <CategoryIcon iconName={cat.icon} slug={cat.slug} className="h-14 w-14" />
            <span className="text-center text-sm font-medium text-gray-700">
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
