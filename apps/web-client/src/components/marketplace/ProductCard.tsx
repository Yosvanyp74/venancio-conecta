'use client';

import Link from 'next/link';
import { Package, Store } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPrice, toNumber } from '@/lib/utils';
import type { ProductHit } from '@/types';

/** Producto del catálogo de un negocio; lleva a la página del negocio, donde se compra. */
export function ProductCard({ product }: { product: ProductHit }) {
  const { t } = useTranslation();
  const soldOut = product.trackStock && product.stock <= 0;
  return (
    <Link href={`/businesses/${product.business.slug}`} className="flex gap-3 rounded-xl bg-white p-3 shadow-sm transition hover:shadow-md">
      <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
        ) : (
          <Package className="h-8 w-8 text-gray-300" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-medium text-gray-900">{product.name}</p>
        <p className="mt-1 font-semibold text-gray-900">
          {formatPrice(toNumber(product.price))}
          <span className="text-xs font-normal text-gray-500"> / {t(`marketplace.unit.${product.unit}`)}</span>
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
          <Store className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate">{product.business.name}</span>
        </p>
        {soldOut && <p className="mt-1 text-xs font-medium text-red-600">{t('marketplace.catalog.soldOut')}</p>}
      </div>
    </Link>
  );
}
