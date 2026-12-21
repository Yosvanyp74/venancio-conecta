'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import apiClient from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { ArrowLeft, Save, FolderTree, Building2, List } from 'lucide-react';
import type { Category } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

interface CategoryDetail extends Omit<Category, '_count' | 'parent' | 'children'> {
  parent?: Category | null;
  children?: Category[];
  createdAt?: string;
  _count?: {
    businesses?: number;
    listings?: number;
    children?: number;
  };
}

export default function CategoryDetailPage() {
  const { t, i18n } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [category, setCategory] = useState<CategoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState({
    nameEs: '',
    namePt: '',
    slug: '',
    description: '',
    icon: '',
    parentId: '',
  });

  const fetchCategory = async () => {
    try {
      setLoading(true);
      const { data } = await apiClient.get<CategoryDetail>(`/categories/${id}`, {
        params: { lang: i18n.language },
      });
      setCategory(data);
      setFormData({
        nameEs: data.nameEs || data.name,
        namePt: data.namePt || data.name,
        slug: data.slug || '',
        description: data.description || '',
        icon: data.icon || '',
        parentId: data.parentId || '',
      });
    } catch (error) {
      notifyError('load', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await adminApi.getCategories({ lang: i18n.language });
      setCategories(data);
    } catch (error) {
      notifyError('load', error);
    }
  };

  useEffect(() => {
    fetchCategory();
    fetchCategories();
  }, [id, i18n.language]);

  const generateSlug = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  };

  const handleNameEsChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      nameEs: value,
      slug: generateSlug(value),
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        ...formData,
        parentId: formData.parentId || undefined,
      };
      await adminApi.updateCategory(id, payload);
      await fetchCategory();
      setIsEditing(false);
    } catch (error) {
      notifyError('action', error);
    } finally {
      setSaving(false);
    }
  };

  const availableParents = categories.filter((c) => c.id !== id);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner />
        </div>
      </AdminLayout>
    );
  }

  if (!category) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-gray-500">{t('common.admin.categoryDetail.notFound')}</p>
          <button
            onClick={() => router.push('/categories')}
            className="mt-4 text-sm text-primary-600 hover:underline"
          >
            {t('common.admin.categoryDetail.back')}
          </button>
        </div>
      </AdminLayout>
    );
  }

  const businessCount = category._count?.businesses ?? 0;
  const listingCount = category._count?.listings ?? 0;
  const subcategories = category.children ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/categories')}
              className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              aria-label={t('common.admin.categoryDetail.back')}
              title={t('common.admin.categoryDetail.back')}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {category.icon && (
                  <span className="mr-2 inline-flex align-middle text-primary-700"><CategoryIcon icon={category.icon} /></span>
                )}
                {category.name}
              </h1>
              <p className="mt-0.5 text-sm text-gray-500">{category.slug}</p>
            </div>
          </div>
          <button
            onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 disabled:opacity-50"
          >
            {isEditing ? (
              <>
                <Save className="h-4 w-4" />
                {saving ? t('common.admin.categoryDetail.saving') : t('common.admin.categoryDetail.save')}
              </>
            ) : (
              t('common.admin.categoryDetail.edit')
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2">
            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">
                {t('common.admin.categoryDetail.details')}
              </h2>

              {isEditing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSave();
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label htmlFor="category-name" className="mb-1 block text-sm font-medium text-gray-700">
                      {t('common.admin.categories.modal.nameLabel')} (ES)
                    </label>
                    <input
                      id="category-name"
                      type="text"
                      value={formData.nameEs}
                      onChange={(e) => handleNameEsChange(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      required
                      title={t('common.admin.categories.modal.nameLabel')}
                      placeholder={t('common.admin.categories.modal.namePlaceholder')}
                    />
                  </div>

                  <div>
                    <label htmlFor="category-name-pt" className="mb-1 block text-sm font-medium text-gray-700">
                      {t('common.admin.categories.modal.nameLabel')} (PT)
                    </label>
                    <input
                      id="category-name-pt"
                      type="text"
                      value={formData.namePt}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, namePt: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      required
                      title={t('common.admin.categories.modal.nameLabel')}
                      placeholder={t('common.admin.categories.modal.namePlaceholder')}
                    />
                  </div>

                  <div>
                    <label htmlFor="category-slug" className="mb-1 block text-sm font-medium text-gray-700">
                      {t('common.admin.categories.modal.slugLabel')}
                    </label>
                    <input
                      id="category-slug"
                      type="text"
                      value={formData.slug}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, slug: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      title={t('common.admin.categories.modal.slugLabel')}
                      placeholder={t('common.admin.categories.modal.slugPlaceholder')}
                    />
                  </div>

                  <div>
                    <label htmlFor="category-description" className="mb-1 block text-sm font-medium text-gray-700">
                      {t('common.admin.categories.modal.descriptionLabel')}
                    </label>
                    <textarea
                      id="category-description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      rows={4}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      title={t('common.admin.categories.modal.descriptionLabel')}
                      placeholder={t('common.admin.categories.modal.descriptionPlaceholder')}
                    />
                  </div>

                  <div>
                    <label htmlFor="category-icon" className="mb-1 block text-sm font-medium text-gray-700">
                      {t('common.admin.categories.modal.iconLabel')}
                    </label>
                    <input
                      id="category-icon"
                      type="text"
                      value={formData.icon}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, icon: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      placeholder="🏠"
                      title={t('common.admin.categories.modal.iconLabel')}
                    />
                  </div>

                  <div>
                    <label htmlFor="category-parent" className="mb-1 block text-sm font-medium text-gray-700">
                      {t('common.admin.categories.modal.parentLabel')}
                    </label>
                    <select
                      id="category-parent"
                      value={formData.parentId}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          parentId: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      title={t('common.admin.categories.modal.parentLabel')}
                    >
                      <option value="">{t('common.admin.categories.modal.parentNone')}</option>
                      {availableParents.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.icon ? `${cat.icon} ` : ''}
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setFormData({
                          nameEs: category.nameEs || category.name,
                          namePt: category.namePt || category.name,
                          slug: category.slug || '',
                          description: category.description || '',
                          icon: category.icon || '',
                          parentId: category.parentId || '',
                        });
                      }}
                      className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      {t('common.admin.categories.modal.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                    >
                      {saving ? t('common.admin.categoryDetail.saving') : t('common.admin.categoryDetail.saveChanges')}
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">{t('common.admin.categoryDetail.name')}</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {category.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">{t('common.admin.categoryDetail.slug')}</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {category.slug}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">{t('common.admin.categoryDetail.description')}</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {category.description || t('common.status.notAvailable')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">{t('common.admin.categoryDetail.icon')}</dt>
                    <dd className="mt-1 text-2xl">{category.icon || t('common.status.notAvailable')}</dd>
                  </div>
                  {category.parent && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">{t('common.admin.categoryDetail.parent')}</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {category.parent.icon && (
                          <span className="mr-1">{category.parent.icon}</span>
                        )}
                        {category.parent.name}
                      </dd>
                    </div>
                  )}
                  {category.createdAt && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">{t('common.admin.categoryDetail.createdAt')}</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {formatDate(category.createdAt)}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Related items counts */}
            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-gray-900">
                {t('common.admin.categoryDetail.related')}
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Building2 className="h-4 w-4" />
                    {t('common.admin.categoryDetail.businesses')}
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {businessCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <List className="h-4 w-4" />
                    {t('common.admin.categoryDetail.listings')}
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {listingCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FolderTree className="h-4 w-4" />
                    {t('common.admin.categoryDetail.subcategories')}
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {subcategories.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Subcategories list */}
            {subcategories.length > 0 && (
              <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-sm font-semibold text-gray-900">
                  {t('common.admin.categoryDetail.subcategoriesTitle')}
                </h3>
                <ul className="space-y-2">
                  {subcategories.map((sub) => (
                    <li key={sub.id}>
                      <a
                        href={`/categories/${sub.id}`}
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        <span>{sub.icon || '📁'}</span>
                        <span>{sub.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
