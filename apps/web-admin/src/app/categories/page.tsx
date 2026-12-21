'use client';

import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { formatDate } from '@/lib/utils/format';
import { Plus, Pencil, Trash2, X, FolderTree } from 'lucide-react';
import type { Category } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

interface CategoryFormData {
  nameEs: string;
  namePt: string;
  slug: string;
  description: string;
  icon: string;
  parentId: string;
}

const emptyFormData: CategoryFormData = {
  nameEs: '',
  namePt: '',
  slug: '',
  description: '',
  icon: '',
  parentId: '',
};

function CategoryModal({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  saving,
  categories,
  isEditing,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  formData: CategoryFormData;
  setFormData: React.Dispatch<React.SetStateAction<CategoryFormData>>;
  saving: boolean;
  categories: Category[];
  isEditing: boolean;
}) {
  const { t, i18n } = useTranslation();
  if (!isOpen) return null;

  const handleNameEsChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      nameEs: value,
      slug: generateSlug(value),
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? t('common.admin.categories.modal.editTitle') : t('common.admin.categories.modal.createTitle')}
          </h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label={t('common.admin.categories.modal.close')}
            title={t('common.admin.categories.modal.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('common.admin.categories.modal.nameLabel')} (ES)
            </label>
            <input
              type="text"
              value={formData.nameEs}
              onChange={(e) => handleNameEsChange(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder={t('common.admin.categories.modal.namePlaceholder')}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('common.admin.categories.modal.nameLabel')} (PT)
            </label>
            <input
              type="text"
              value={formData.namePt}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, namePt: e.target.value }))
              }
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder={t('common.admin.categories.modal.namePlaceholder')}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('common.admin.categories.modal.slugLabel')}
            </label>
            <input
              type="text"
              value={formData.slug}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, slug: e.target.value }))
              }
              className="w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder={t('common.admin.categories.modal.slugPlaceholder')}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('common.admin.categories.modal.descriptionLabel')}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              rows={3}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder={t('common.admin.categories.modal.descriptionPlaceholder')}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {t('common.admin.categories.modal.iconLabel')}
            </label>
            <input
              type="text"
              value={formData.icon}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, icon: e.target.value }))
              }
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="🏠"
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
                setFormData((prev) => ({ ...prev, parentId: e.target.value }))
              }
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              title={t('common.admin.categories.modal.parentLabel')}
            >
              <option value="">{t('common.admin.categories.modal.parentNone')}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon && !/[a-z]/i.test(cat.icon) ? `${cat.icon} ` : ''}
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              disabled={saving}
            >
              {t('common.admin.categories.modal.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {saving
                ? t('common.admin.categories.modal.saving')
                : isEditing
                  ? t('common.admin.categories.modal.update')
                  : t('common.admin.categories.modal.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const { t, i18n } = useTranslation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>(emptyFormData);
  const [savingForm, setSavingForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getCategories({ lang: i18n.language });
      setCategories(data);
    } catch (error) {
      notifyError('load', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [i18n.language]);

  const openCreateModal = () => {
    setFormData(emptyFormData);
    setEditingCategory(null);
    setShowCreateModal(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      nameEs: category.nameEs || category.name,
      namePt: category.namePt || category.name,
      slug: category.slug || '',
      description: category.description || '',
      icon: category.icon || '',
      parentId: category.parentId || '',
    });
    setShowCreateModal(true);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingCategory(null);
    setFormData(emptyFormData);
  };

  const handleSubmit = async () => {
    try {
      setSavingForm(true);
      const payload = {
        ...formData,
        parentId: formData.parentId || undefined,
      };

      if (editingCategory) {
        await adminApi.updateCategory(editingCategory.id, payload);
      } else {
        await adminApi.createCategory(payload);
      }

      closeModal();
      await fetchCategories();
    } catch (error) {
      notifyError('action', error);
    } finally {
      setSavingForm(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(t('common.admin.categories.deleteConfirm', { name }))) {
      return;
    }

    try {
      setDeletingId(id);
      await adminApi.deleteCategory(id);
      await fetchCategories();
    } catch (error) {
      notifyError('action', error);
    } finally {
      setDeletingId(null);
    }
  };

  const getSubcategoryCount = (categoryId: string) => {
    return categories.filter((c) => c.parentId === categoryId).length;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Categorías</h1>
            <p className="mt-1 text-sm text-gray-500">
              {t('common.admin.categories.subtitle')}
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            {t('common.admin.categories.create')}
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 py-16">
            <FolderTree className="mb-3 h-12 w-12 text-gray-400" />
            <p className="text-sm font-medium text-gray-900">
              {t('common.admin.categories.emptyTitle')}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {t('common.admin.categories.emptySubtitle')}
            </p>
            <button
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
            >
              <Plus className="h-4 w-4" />
              {t('common.admin.categories.create')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((category) => {
              const subcategoryCount = getSubcategoryCount(category.id);
              const isDeleting = deletingId === category.id;

              return (
                <div
                  key={category.id}
                  className={`group relative rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
                    isDeleting ? 'opacity-50' : ''
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between">
                    <span className="text-3xl text-primary-700" role="img" aria-label={category.name}>
                      <CategoryIcon icon={category.icon} className="h-8 w-8" />
                    </span>
                    <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        onClick={() => openEditModal(category)}
                        className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-primary-600"
                        title={t('common.admin.categories.edit')}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(category.id, category.name)}
                        disabled={isDeleting}
                        className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        title={t('common.admin.categories.delete')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <a
                    href={`/categories/${category.id}`}
                    className="block hover:underline"
                  >
                    <h3 className="font-semibold text-gray-900">
                      {category.name}
                    </h3>
                  </a>

                  <p className="mt-0.5 text-xs text-gray-400">{category.slug}</p>

                  {category.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                      {category.description}
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-3 border-t border-gray-100 pt-3">
                    {subcategoryCount > 0 && (
                      <span className="text-xs text-gray-500">
                        {subcategoryCount} {subcategoryCount === 1
                          ? t('common.admin.categories.subcategorySingular')
                          : t('common.admin.categories.subcategoryPlural')}
                      </span>
                    )}
                    <span className="text-xs text-gray-400">
                      {t('common.admin.categories.listingsCount', { count: category._count?.listings || 0 })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <CategoryModal
        isOpen={showCreateModal}
        onClose={closeModal}
        onSubmit={handleSubmit}
        formData={formData}
        setFormData={setFormData}
        saving={savingForm}
        categories={categories}
        isEditing={!!editingCategory}
      />
    </AdminLayout>
  );
}
