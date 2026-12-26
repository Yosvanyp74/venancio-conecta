'use client';

import Link from 'next/link';
import { Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SafeImage } from '@/components/common/SafeImage';
import { formatPrice, formatShortDate, toNumber } from '@/lib/utils/format';
import type { Coupon, ProductHit } from '@/types';
import { HomeSection } from './HomeSection';

/** `wide`: con una o dos ofertas, la foto va al lado para no dejar la fila vacía. */
function OfferCard({ product, wide }: { product: ProductHit; wide: boolean }) {
  const { t } = useTranslation();
  const [price, before] = [toNumber(product.price), toNumber(product.compareAtPrice)];
  const percent = Math.floor((1 - price / before) * 100);
  return (
    <Link href={`/businesses/${product.business.slug}`} className={`group ${wide ? 'flex items-center gap-4 rounded-xl bg-white p-3' : 'block'}`}>
      <div className={`aspect-square overflow-hidden rounded-xl bg-gray-100 ${wide ? 'w-28 flex-shrink-0' : ''}`}>
        {product.images[0] ? (
          <SafeImage src={product.images[0]} alt="" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105" />
        ) : (
          <span className="flex h-full items-center justify-center"><Package className="h-10 w-10 text-gray-400" strokeWidth={1.5} aria-hidden="true" /></span>
        )}
      </div>
      <div className="min-w-0">
      <p className={`flex flex-wrap items-baseline gap-x-2 ${wide ? '' : 'mt-3'}`}>
        <span className="text-xl font-bold text-gray-900">{formatPrice(price)}</span>
        <s className="text-sm text-gray-500">{formatPrice(before)}</s>
      </p>
      {percent >= 1 && <p className="text-sm font-semibold text-accent-800">{t('common.home.discount', { percent })}</p>}
      <p className="mt-1 line-clamp-2 text-gray-900 group-hover:text-primary-700">{product.name}</p>
      <p className="truncate text-sm text-gray-600">{product.business.name}</p>
      </div>
    </Link>
  );
}

function CouponTicket({ coupon }: { coupon: Coupon }) {
  const { t } = useTranslation();
  const value = toNumber(coupon.discountValue);
  const label =
    coupon.type === 'PERCENTAGE' ? `${value}%`
      : coupon.type === 'FREE_SHIPPING' ? t('web.coupons.freeShipping')
        : coupon.type === 'BUY_X_GET_Y' ? t('web.coupons.promo')
          : formatPrice(value);
  return (
    <Link href="/coupons" className="flex min-h-24 overflow-hidden rounded-xl bg-accent-100 transition-colors hover:bg-accent-200">
      <span className="flex w-28 flex-shrink-0 items-center justify-center border-r-2 border-dashed border-accent-500 px-2 text-center text-xl font-extrabold leading-tight text-accent-900">{label}</span>
      <span className="min-w-0 self-center px-4 py-3">
        <span className="line-clamp-2 font-semibold text-gray-900">{coupon.title}</span>
        <span className="block truncate text-sm text-accent-900">
          {[coupon.business?.name, t('common.home.couponUntil', { date: formatShortDate(coupon.endDate) })].filter(Boolean).join(' · ')}
        </span>
      </span>
    </Link>
  );
}

/** Productos rebajados y cupones vigentes. No sale si no hay ninguno. */
export function OffersBlock({ products, coupons }: { products: ProductHit[]; coupons: Coupon[] }) {
  const { t } = useTranslation();
  if (!products.length && !coupons.length) return null;
  const few = products.length < 3;
  return (
    <HomeSection title={t('common.home.offersTitle')} more={coupons.length ? { href: '/coupons', label: t('common.home.seeCoupons') } : undefined}>
      {!few && (
        <div className="mb-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {products.map((p) => <OfferCard key={p.id} product={p} wide={false} />)}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {few && products.map((p) => <OfferCard key={p.id} product={p} wide />)}
        {coupons.map((c) => <CouponTicket key={c.id} coupon={c} />)}
      </div>
    </HomeSection>
  );
}
