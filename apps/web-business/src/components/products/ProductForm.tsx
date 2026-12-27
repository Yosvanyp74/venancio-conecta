'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageUploader } from '@/components/common/ImageUploader';
import type { ProductInput } from '@/lib/api/merchant';
import { toNumber } from '@/lib/utils';
import type { Product, ProductKind, ProductUnit } from '@/types';

const UNITS: ProductUnit[] = ['UN', 'KG', 'G', 'L', 'ML', 'PCT', 'CX'];

type ProductFormInput = Omit<ProductInput, 'kind'> & { kind: ProductKind | '' };

export function productToInput(product?: Product | null): ProductFormInput {
  return {
    kind: product?.kind ?? '',
    name: product?.name ?? '',
    description: product?.description ?? '',
    section: product?.section ?? '',
    sku: product?.sku ?? '',
    price: product ? toNumber(product.price) : 0,
    compareAtPrice: product?.compareAtPrice ? toNumber(product.compareAtPrice) : null,
    unit: product?.unit ?? 'UN',
    stock: product?.stock ?? 0,
    trackStock: product?.trackStock ?? true,
    images: product?.images ?? [],
    isActive: product?.isActive ?? true,
    isFeatured: product?.isFeatured ?? false,
  };
}

interface ProductFormProps {
  initial: ProductFormInput;
  sections: string[];
  formId: string;
  onSubmit: (data: ProductInput) => void;
}

export function ProductForm({ initial, sections, formId, onSubmit }: ProductFormProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ProductFormInput>(initial);
  const [error, setError] = useState('');
  const set = <K extends keyof ProductFormInput>(key: K, value: ProductFormInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.kind) { setError(t('marketplace.merchant.products.kindRequired')); return; }
    if (form.compareAtPrice && form.compareAtPrice <= form.price) {
      setError(t('marketplace.merchant.products.compareAtError'));
      return;
    }
    setError('');
    onSubmit({
      ...form,
      kind: form.kind,
      description: form.description?.trim() || undefined,
      section: form.section?.trim() || undefined,
      sku: form.sku?.trim() || undefined,
      compareAtPrice: form.compareAtPrice || undefined,
    });
  };

  return (
    <form id={formId} onSubmit={submit} className="space-y-4 text-sm">
      {error && <p className="rounded-lg bg-danger/10 p-2 text-danger">{error}</p>}
      <div>
        <label className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.products.photos')}</label>
        <ImageUploader value={form.images} onChange={(images) => set('images', images)} />
      </div>
      <div>
        <label className="mb-1 block font-medium text-gray-700" htmlFor="p-name">
          {t('marketplace.merchant.products.name')}
        </label>
        <input id="p-name" className="input-field" required minLength={2} maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} />
      </div>
      <div>
        <label className="mb-1 block font-medium text-gray-700" htmlFor="p-kind">{t('marketplace.merchant.products.kind')}</label>
        <select id="p-kind" className="input-field" required value={form.kind} onChange={e=>set('kind',e.target.value as ProductKind)} aria-describedby="p-kind-hint">
          <option value="" disabled>{t('marketplace.merchant.products.kindRequired')}</option>
          {(['FOOD','GOODS','SERVICE'] as const).map(kind=><option key={kind} value={kind}>{t(`marketplace.productKind.${kind}`)}</option>)}
        </select>
        <p id="p-kind-hint" className="mt-1 text-xs text-gray-500">{t('marketplace.merchant.products.kindHint')}</p>
      </div>
      <div>
        <label className="mb-1 block font-medium text-gray-700" htmlFor="p-desc">
          {t('marketplace.merchant.products.description')}
        </label>
        <textarea id="p-desc" className="input-field" rows={3} maxLength={2000} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block font-medium text-gray-700" htmlFor="p-section">
            {t('marketplace.merchant.products.section')}
          </label>
          <input id="p-section" list="sections" className="input-field" maxLength={60} value={form.section ?? ''} onChange={(e) => set('section', e.target.value)} placeholder={t('marketplace.merchant.products.sectionPlaceholder')} />
          <datalist id="sections">
            {sections.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700" htmlFor="p-sku">SKU</label>
          <input id="p-sku" className="input-field" maxLength={60} value={form.sku ?? ''} onChange={(e) => set('sku', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700" htmlFor="p-price">
            {t('marketplace.merchant.products.price')}
          </label>
          <input id="p-price" type="number" min={0} step="0.01" required className="input-field" value={form.price} onChange={(e) => set('price', Number(e.target.value))} />
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700" htmlFor="p-compare">
            {t('marketplace.merchant.products.compareAt')}
          </label>
          <input id="p-compare" type="number" min={0} step="0.01" className="input-field" value={form.compareAtPrice ?? ''} onChange={(e) => set('compareAtPrice', e.target.value ? Number(e.target.value) : null)} />
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700" htmlFor="p-unit">
            {t('marketplace.merchant.products.unit')}
          </label>
          <select id="p-unit" className="input-field" value={form.unit} onChange={(e) => set('unit', e.target.value as ProductUnit)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {t(`marketplace.unit.${u}`)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block font-medium text-gray-700" htmlFor="p-stock">
            {t('marketplace.merchant.products.stock')}
          </label>
          <input id="p-stock" type="number" min={0} step={1} className="input-field" disabled={!form.trackStock} value={form.stock} onChange={(e) => set('stock', Math.max(0, Math.trunc(Number(e.target.value))))} />
        </div>
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.trackStock} onChange={(e) => set('trackStock', e.target.checked)} />
          {t('marketplace.merchant.products.trackStock')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          {t('marketplace.merchant.products.active')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
          {t('marketplace.merchant.products.featured')}
        </label>
      </div>
    </form>
  );
}
