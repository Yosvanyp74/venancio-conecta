'use client';
import Link from 'next/link';
import { Tag, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SafeImage } from '@/components/common/SafeImage';
import { formatDate, formatPrice } from '@/lib/utils/format';
import type { Coupon } from '@/types';

export function CouponCard({ coupon }: { coupon: Coupon }) {
  const { t } = useTranslation();
  const expired = coupon.endDate ? new Date(coupon.endDate) < new Date() : false;
  const value = Number(coupon.discountValue);
  const label = coupon.type === 'PERCENTAGE' ? t('web.coupons.off', { value: value + '%' }) : coupon.type === 'FREE_SHIPPING' ? t('web.coupons.freeShipping') : coupon.type === 'BUY_X_GET_Y' ? t('web.coupons.promo') : t('web.coupons.off', { value: formatPrice(value) });
  return <article className={'surface-card flex h-full flex-col ' + (expired ? 'opacity-60' : '')}>
    {coupon.image && <div className="relative aspect-[16/7] overflow-hidden bg-accent-50"><SafeImage src={coupon.image} alt="" className="h-full w-full object-cover" /><span className="absolute bottom-2 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-accent-900">{label}</span></div>}
    <div className="flex flex-1 flex-col p-4">{!coupon.image && <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-lg bg-accent-100 px-2.5 py-1 text-xs font-bold text-accent-900"><Tag className="h-3.5 w-3.5" />{label}</span>}<h3 className="line-clamp-2 text-sm font-bold text-gray-900">{coupon.title}</h3>{coupon.description && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-gray-600">{coupon.description}</p>}{coupon.business && <Link href={'/businesses/' + (coupon.business.slug || coupon.business.id)} className="mt-2 text-xs font-semibold text-primary-700 hover:underline">{coupon.business.name}</Link>}
      {coupon.code && <div className="mt-3 rounded-xl border border-dashed border-accent-300 bg-accent-50 px-3 py-2 text-center font-mono text-sm font-bold tracking-wider text-accent-900">{coupon.code}</div>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-gray-600">{coupon.endDate && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{t('web.coupons.validUntil', { date: formatDate(coupon.endDate) })}</span>}{expired && <span>{t('web.coupons.expired')}</span>}</div>
      {coupon.terms && <details className="mt-3 border-t border-gray-100 pt-2 text-xs text-gray-600"><summary className="min-h-11 cursor-pointer py-3 font-medium">{t('common.footer.links.terms')}</summary><p className="whitespace-pre-line pb-2 leading-relaxed">{coupon.terms}</p></details>}
    </div>
  </article>;
}
