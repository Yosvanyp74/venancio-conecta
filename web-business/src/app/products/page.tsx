'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Package, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { ProductForm, productToInput } from '@/components/products/ProductForm';
import { productsApi, type ProductInput } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { notifyError, notifySuccess } from '@/lib/notify';
import { cn, formatPrice } from '@/lib/utils';
import type { Product } from '@/types';

function ProductsContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);

  const key = ['products', business.id];
  const { data: products = [], isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: () => productsApi.list(business.id),
  });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: ['summary'] });
  };

  const save = useMutation({
    mutationFn: (data: ProductInput) =>
      editing && editing !== 'new' ? productsApi.update(editing.id, data) : productsApi.create(business.id, data),
    onSuccess: () => {
      notifySuccess(t('marketplace.merchant.products.saved'));
      setEditing(null);
      invalidate();
    },
    onError: (error) => notifyError('action', error),
  });
  const quickUpdate = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ProductInput> }) => productsApi.update(id, data),
    onSuccess: invalidate,
    onError: (error) => notifyError('action', error),
  });
  const stock = useMutation({
    mutationFn: ({ id, delta }: { id: string; delta: number }) => productsApi.adjustStock(id, delta),
    onSuccess: invalidate,
    onError: (error) => notifyError('action', error),
  });
  const remove = useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: () => {
      notifySuccess(t('marketplace.merchant.products.deleted'));
      invalidate();
    },
    onError: (error) => notifyError('action', error),
  });

  const sections = useMemo(
    () => Array.from(new Set(products.map((p) => p.section).filter(Boolean) as string[])).sort(),
    [products],
  );
  const filtered = products.filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.nav.products')}</h1>
          <p className="text-sm text-gray-500">{t('marketplace.merchant.products.subtitle', { count: products.length })}</p>
        </div>
        <button className="btn-primary" onClick={() => setEditing('new')}>
          <Plus className="mr-1 h-4 w-4" /> {t('marketplace.merchant.products.new')}
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('marketplace.merchant.products.search')}
          className="input-field pl-10"
        />
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" className="py-20" />
      ) : isError ? (
        <div className="card text-center text-sm text-gray-600">
          {t('marketplace.merchant.errors.load')}{' '}
          <button className="underline" onClick={() => refetch()}>
            {t('web.common.retry')}
          </button>
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package className="h-8 w-8" />}
          title={t('marketplace.merchant.products.empty')}
          description={t('marketplace.merchant.products.emptyHint')}
          action={
            <button className="btn-primary" onClick={() => setEditing('new')}>
              {t('marketplace.merchant.products.new')}
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-4 py-3">{t('marketplace.merchant.products.name')}</th>
                <th className="px-4 py-3">{t('marketplace.merchant.products.section')}</th>
                <th className="px-4 py-3 text-right">{t('marketplace.merchant.products.price')}</th>
                <th className="px-4 py-3 text-center">{t('marketplace.merchant.products.stock')}</th>
                <th className="px-4 py-3 text-center">{t('marketplace.merchant.products.active')}</th>
                <th className="px-4 py-3 text-right">{t('marketplace.merchant.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((product) => (
                <tr key={product.id} className={cn(!product.isActive && 'opacity-60')}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        {product.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Package className="m-2.5 h-5 w-5 text-gray-400" />
                        )}
                      </div>
                      <div>
                        <p className="flex items-center gap-1 font-medium text-gray-900">
                          {product.name}
                          {product.isFeatured && <Star className="h-3.5 w-3.5 fill-accent-400 text-accent-400" />}
                        </p>
                        {product.sku && <p className="text-xs text-gray-500">SKU {product.sku}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{product.section || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-medium">{formatPrice(product.price)}</span>
                    {product.compareAtPrice && (
                      <span className="ml-1 text-xs text-gray-400 line-through">{formatPrice(product.compareAtPrice)}</span>
                    )}
                    <span className="block text-xs text-gray-500">/ {t(`marketplace.unit.${product.unit}`)}</span>
                  </td>
                  <td className="px-4 py-3">
                    {product.trackStock ? (
                      <div className="flex items-center justify-center gap-1">
                        <button
                          className="rounded p-1 hover:bg-gray-100 disabled:opacity-30"
                          disabled={product.stock === 0 || stock.isPending}
                          onClick={() => stock.mutate({ id: product.id, delta: -1 })}
                          aria-label="-1"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className={cn('w-8 text-center font-medium', product.stock <= 3 && 'text-danger')}>{product.stock}</span>
                        <button
                          className="rounded p-1 hover:bg-gray-100"
                          disabled={stock.isPending}
                          onClick={() => stock.mutate({ id: product.id, delta: 1 })}
                          aria-label="+1"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-center text-xs text-gray-500">{t('marketplace.merchant.products.unlimited')}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={product.isActive}
                      onChange={(e) => quickUpdate.mutate({ id: product.id, data: { isActive: e.target.checked } })}
                      aria-label={t('marketplace.merchant.products.active')}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button className="rounded p-1.5 text-gray-500 hover:bg-gray-100" onClick={() => setEditing(product)} aria-label={t('common.actions.edit')}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="rounded p-1.5 text-gray-500 hover:bg-red-50 hover:text-danger"
                        onClick={() => window.confirm(t('marketplace.merchant.products.confirmDelete', { name: product.name })) && remove.mutate(product.id)}
                        aria-label={t('common.actions.delete')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== null}
        size="lg"
        title={editing === 'new' ? t('marketplace.merchant.products.new') : t('marketplace.merchant.products.edit')}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setEditing(null)}>
              {t('common.actions.cancel')}
            </button>
            <button className="btn-primary" type="submit" form="product-form" disabled={save.isPending}>
              {save.isPending ? t('common.status.saving') : t('common.actions.save')}
            </button>
          </>
        }
      >
        {editing !== null && (
          <ProductForm
            key={editing === 'new' ? 'new' : editing.id}
            formId="product-form"
            sections={sections}
            initial={productToInput(editing === 'new' ? null : editing)}
            onSubmit={(data) => save.mutate(data)}
          />
        )}
      </Modal>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <BusinessLayout>
      <ProductsContent />
    </BusinessLayout>
  );
}
