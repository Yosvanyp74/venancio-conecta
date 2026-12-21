'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Minus, Package, Plus, ShoppingCart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { productsApi } from '@/lib/api/marketplace';
import { cartCount, cartSubtotal, useCartStore } from '@/lib/store/cartStore';
import { notifySuccess } from '@/lib/notify';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatPrice, toNumber } from '@/lib/utils';
import type { Business, Product } from '@/types';

/** Catálogo de un negocio con pedidos online: secciones, añadir al carrito y barra de resumen. */
export function BusinessCatalog({ business }: { business: Business }) {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { business: cartBusiness, items, add, replaceWith, setQuantity } = useCartStore();

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setProducts((await productsApi.byBusiness(business.id)).data);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [business.id]);

  useEffect(() => {
    load();
  }, [load]);

  const sections = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of products) {
      const key = p.section || t('marketplace.catalog.otherSection');
      map.set(key, [...(map.get(key) ?? []), p]);
    }
    return Array.from(map.entries());
  }, [products, t]);

  const handleAdd = (product: Product) => {
    if (!add(business, product)) {
      if (window.confirm(t('marketplace.cart.replaceConfirm', { current: cartBusiness?.name, next: business.name }))) {
        replaceWith(business, product);
      } else return;
    }
    notifySuccess(t('marketplace.cart.added', { name: product.name }));
  };

  if (loading) return <LoadingSpinner />;
  if (failed) return <ErrorMessage onRetry={load} />;
  if (!products.length) {
    return (
      <div className="flex flex-col items-center py-12 text-center text-gray-500">
        <Package className="mb-2 h-8 w-8" />
        {t('marketplace.catalog.empty')}
      </div>
    );
  }

  const inThisCart = cartBusiness?.id === business.id ? items : [];
  const fee = toNumber(business.deliveryFee);
  const min = toNumber(business.minOrderValue);

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-wrap gap-2 text-xs">
        {business.hasPickup !== false && (
          <span className="rounded-full bg-primary-50 px-3 py-1 text-primary-700">{t('marketplace.orderType.PICKUP')}</span>
        )}
        {business.hasDelivery && (
          <span className="rounded-full bg-primary-50 px-3 py-1 text-primary-700">
            {t('marketplace.orderType.DELIVERY')} · {fee > 0 ? formatPrice(fee) : t('marketplace.catalog.freeDelivery')}
          </span>
        )}
        {min > 0 && (
          <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
            {t('marketplace.catalog.minOrder')}: {formatPrice(min)}
          </span>
        )}
        {business.preparationMinutes ? (
          <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
            {t('marketplace.catalog.prepTime', { minutes: business.preparationMinutes })}
          </span>
        ) : null}
      </div>

      {sections.map(([section, list]) => (
        <section key={section}>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">{section}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((product) => {
              const inCart = inThisCart.find((i) => i.productId === product.id);
              const soldOut = product.trackStock && product.stock <= 0;
              return (
                <div key={product.id} className="flex gap-3 rounded-xl bg-white p-3 shadow-sm">
                  <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {product.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Package className="m-8 h-8 w-8 text-gray-300" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="font-medium text-gray-900">{product.name}</p>
                    {product.description && <p className="line-clamp-2 text-xs text-gray-500">{product.description}</p>}
                    <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                      <div>
                        <span className="font-semibold text-gray-900">{formatPrice(toNumber(product.price))}</span>
                        {product.compareAtPrice && (
                          <span className="ml-1 text-xs text-gray-400 line-through">{formatPrice(toNumber(product.compareAtPrice))}</span>
                        )}
                        <span className="block text-xs text-gray-500">/ {t(`marketplace.unit.${product.unit}`)}</span>
                      </div>
                      {soldOut ? (
                        <span className="text-xs font-medium text-red-600">{t('marketplace.catalog.soldOut')}</span>
                      ) : inCart ? (
                        <div className="flex items-center gap-1">
                          <button className="rounded-full border border-gray-300 p-1" onClick={() => setQuantity(product.id, inCart.quantity - 1)} aria-label="-1">
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-medium">{inCart.quantity}</span>
                          <button
                            className="rounded-full border border-gray-300 p-1 disabled:opacity-30"
                            disabled={inCart.quantity >= inCart.maxQuantity}
                            onClick={() => setQuantity(product.id, inCart.quantity + 1)}
                            aria-label="+1"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => handleAdd(product)}>
                          <Plus className="mr-1 h-3.5 w-3.5" /> {t('marketplace.catalog.add')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {inThisCart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white p-3 shadow-lg">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4">
            <span className="text-sm text-gray-700">
              {t('marketplace.order.itemsCount', { count: cartCount(inThisCart) })} · <strong>{formatPrice(cartSubtotal(inThisCart))}</strong>
            </span>
            <Link href="/cart" className="btn-primary">
              <ShoppingCart className="mr-1 h-4 w-4" /> {t('marketplace.cart.viewCart')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
