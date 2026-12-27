'use client';
import { useTranslation } from 'react-i18next';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { CouponCard } from '@/components/coupons/CouponCard';
import { HorizontalRail } from '@/components/common/HorizontalRail';
import type { Coupon, ProductHit } from '@/types';
import { HomeSection } from './HomeSection';

export function OffersBlock({ products, coupons }: { products: ProductHit[]; coupons: Coupon[] }) {
  const { t } = useTranslation();
  return <>
    {products.length > 0 && <HomeSection title={t('common.home.offersTitle')} more={{ href: '/offers', label: t('common.home.seeAll') }}><HorizontalRail label={t('common.home.offersTitle')}>{products.map(p => <div key={p.id} className="w-40 shrink-0 sm:w-48"><ProductCard product={p} /></div>)}</HorizontalRail></HomeSection>}
    {coupons.length > 0 && <HomeSection title={t('web.visual.offers.coupons')} more={{ href: '/coupons', label: t('common.home.seeCoupons') }}><HorizontalRail label={t('web.visual.offers.coupons')}>{coupons.map(c => <div key={c.id} className="w-72 shrink-0 sm:w-80"><CouponCard coupon={c} /></div>)}</HorizontalRail></HomeSection>}
  </>;
}
