'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Navigation, Phone, Globe, Clock, Heart, Instagram, Facebook, MessageCircle, MessageSquare, Share2, CheckCircle2, Truck, ShoppingBag } from 'lucide-react';
import { businessesApi } from '@/lib/api/businesses';
import { listingsApi } from '@/lib/api/listings';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ListingCard } from '@/components/listings/ListingCard';
import { BusinessCatalog } from '@/components/marketplace/BusinessCatalog';
import { RatingStars } from '@/components/common/RatingStars';
import { useAuthStore } from '@/lib/store/authStore';
import { SafeImage } from '@/components/common/SafeImage';
import { OpenBadge } from '@/components/businesses/OpenBadge';
import { externalUrl, mapUrl, WEEK_DAYS, whatsappUrl } from '@/types';
import type { Business, Listing } from '@/types';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';
import { sharePage } from '@/lib/share';
import { formatPrice, toNumber } from '@/lib/utils';

export default function BusinessDetailPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [business, setBusiness] = useState<Business | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState<'catalog' | 'about' | 'listings'>('about');
  const load = useCallback(async () => {
    setLoading(true); setLoadFailed(false);
    try {
      const data = await businessesApi.getByIdOrSlug(params.id as string);
      const publications = await listingsApi.getAll({ businessId: data.id, limit: 8 });
      setBusiness(data); setListings(publications.data || []);
      setActiveTab(data.acceptsOrders ? 'catalog' : 'about');
      setIsFollowing(false);
    } catch { setLoadFailed(true); } finally { setLoading(false); }
  }, [params.id]);
  useEffect(() => { load(); }, [load]);
  const follow = async () => {
    if (!user) return router.push('/login?redirect=' + encodeURIComponent('/businesses/' + params.id));
    try { if (isFollowing) await businessesApi.unfollow(business!.id); else await businessesApi.follow(business!.id); setIsFollowing(!isFollowing); } catch(e) { notifyError('action',e); }
  };
  if (loading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  if (loadFailed || !business) return <div className="page-container py-12"><ErrorMessage onRetry={load} /></div>;
  const whatsapp = whatsappUrl(business.whatsapp);
  const directions = mapUrl(business.name,business.address,business.city,business.state);
  const links = [
    { icon: Globe, value: business.website, href: business.website && externalUrl(business.website) },
    { icon: Instagram, value: business.instagram, href: business.instagram && externalUrl(business.instagram,'instagram') },
    { icon: Facebook, value: business.facebook, href: business.facebook && externalUrl(business.facebook,'facebook') },
  ];
  const tabs: { key: typeof activeTab; label: string }[] = [
    ...(business.acceptsOrders ? [{ key:'catalog' as const,label:t('marketplace.catalog.tab') }] : []),
    {key:'about',label:t('common.businessDetail.tabs.about')},
    ...(listings.length ? [{key:'listings' as const,label:t('common.businessDetail.tabs.listings')+' ('+listings.length+')'}] : []),
  ];
  return <div className="pb-8">
    <div className="page-container pt-3">
      <div className="relative h-36 overflow-hidden rounded-2xl bg-primary-100 sm:h-48 lg:h-52"><SafeImage src={business.coverImage || business.logo} alt="" className="h-full w-full object-cover" /><div className="absolute inset-x-0 top-0 flex items-start justify-between p-2"><button type="button" onClick={() => router.back()} className="icon-button bg-white/95 shadow-sm" aria-label={t('common.actions.back')}><ArrowLeft className="h-5 w-5" /></button><button type="button" onClick={() => sharePage(business.name)} className="icon-button bg-white/95 shadow-sm" aria-label={t('common.actions.share')}><Share2 className="h-5 w-5" /></button></div></div>
      <div className="relative mx-2 -mt-5 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:mx-4 sm:p-4">
        <div className="flex items-start gap-3"><SafeImage src={business.logo || business.coverImage} alt="" className="h-16 w-16 shrink-0 rounded-xl border border-gray-200 bg-white object-cover sm:h-20 sm:w-20" /><div className="min-w-0 flex-1"><h1 className="flex items-start gap-1.5 text-xl font-bold leading-tight tracking-tight text-gray-900 sm:text-2xl"><span>{business.name}</span>{business.status === 'VERIFIED' && <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary-600" aria-label={t('common.businessCard.verified')} />}</h1><div className="mt-1"><OpenBadge status={business.openStatus} /></div><p className="mt-1 flex items-center gap-1 text-xs text-gray-600"><MapPin className="h-3 w-3 shrink-0" />{business.city}{business.state ? ' · '+business.state : ''}</p>{business.totalReviews > 0 && <div className="mt-1 flex items-center gap-1 text-xs text-gray-600"><RatingStars rating={business.averageRating} /><span>({business.totalReviews})</span></div>}</div><button type="button" className={'icon-button '+(isFollowing?'bg-primary-50 text-primary-700':'')} onClick={follow} aria-pressed={isFollowing} aria-label={isFollowing?t('common.businessDetail.following'):t('common.businessDetail.follow')}><Heart className={'h-5 w-5 '+(isFollowing?'fill-primary-600':'')} /></button></div>
        <div className="mt-3 flex flex-wrap gap-2">{whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 sm:flex-none"><MessageCircle className="h-4 w-4" />WhatsApp</a> : <Link href={'/messages/'+business.userId} className="btn-primary flex-1 sm:flex-none"><MessageSquare className="h-4 w-4" />{t('common.businessDetail.message')}</Link>}<a href={directions} target="_blank" rel="noopener noreferrer" className="btn-secondary flex-1 sm:flex-none"><Navigation className="h-4 w-4" />{t('common.businessDetail.directions')}</a>{business.phone && <a href={'tel:'+business.phone} className="icon-button border border-gray-200" aria-label={t('common.businessDetail.call')}><Phone className="h-4 w-4" /></a>}</div>
        {business.acceptsOrders && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-gray-100 pt-3 text-xs text-gray-600">{business.hasPickup !== false && <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" />{t('marketplace.orderType.PICKUP')}</span>}{business.hasDelivery && <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" />{t('marketplace.orderType.DELIVERY')} · {toNumber(business.deliveryFee)>0?formatPrice(toNumber(business.deliveryFee)):t('marketplace.catalog.freeDelivery')}</span>}{toNumber(business.minOrderValue)>0 && <span>{t('marketplace.catalog.minOrder')}: {formatPrice(toNumber(business.minOrderValue))}</span>}{!!business.preparationMinutes && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{t('marketplace.catalog.prepTime',{minutes:business.preparationMinutes})}</span>}</div>}
      </div>
    </div>
    <div className="sticky z-30 mt-4 border-b border-gray-200 bg-gray-50/95 backdrop-blur-md" style={{top:'var(--header-height)'}}><div className="page-container flex gap-4 overflow-x-auto" role="tablist" aria-label={business.name}>{tabs.map(tab => <button type="button" key={tab.key} id={'business-tab-'+tab.key} role="tab" aria-selected={activeTab===tab.key} aria-controls="business-panel" onClick={()=>setActiveTab(tab.key)} className={'min-h-12 shrink-0 border-b-2 px-1 text-sm font-semibold '+(activeTab===tab.key?'border-primary-600 text-primary-700':'border-transparent text-gray-600 hover:text-primary-700')}>{tab.label}</button>)}</div></div>
    <div id="business-panel" role="tabpanel" aria-labelledby={'business-tab-'+activeTab} className="page-container pt-5">
      {activeTab==='catalog' && business.acceptsOrders && <BusinessCatalog business={business} />}
      {activeTab==='about' && <div className="grid items-start gap-4 lg:grid-cols-3"><section className="surface-card p-4 sm:p-5 lg:col-span-2"><h2 className="text-base font-bold">{t('common.businessDetail.descriptionTitle')}</h2><p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600">{business.description}</p></section><div className="space-y-4"><section className="surface-card p-4"><h2 className="text-sm font-bold">{t('web.visual.business.contact')}</h2><div className="mt-3 space-y-3 text-sm text-gray-600"><a href={directions} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-primary-700"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{business.address}{business.city?', '+business.city:''}</a>{business.phone && <a href={'tel:'+business.phone} className="flex items-center gap-2 hover:text-primary-700"><Phone className="h-4 w-4" />{business.phone}</a>}{links.map(({icon:Icon,value,href})=>href && <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 hover:text-primary-700"><Icon className="h-4 w-4 shrink-0" /><span className="truncate">{value}</span></a>)}</div></section>
        {business.openingHours && WEEK_DAYS.some(day=>business.openingHours![day]) && <section className="surface-card p-4"><h2 className="flex items-center gap-2 text-sm font-bold"><Clock className="h-4 w-4" />{t('common.businessDetail.hoursTitle')}</h2><dl className="mt-3 space-y-2 text-xs text-gray-600">{WEEK_DAYS.map(day=>{const h=business.openingHours![day];return <div key={day} className="flex justify-between gap-3"><dt>{t(`mobile.enums.day.${day}`)}</dt><dd className="text-right font-medium">{h && !h.closed ? h.open===h.close?t('web.visual.business.allDay'):h.open+' – '+h.close : t('common.openStatus.closedDay')}</dd></div>;})}</dl><p className="mt-3 text-xs leading-relaxed text-gray-500">{t('common.openStatus.holidays')}</p></section>}
      </div></div>}
      {activeTab==='listings' && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{listings.map(listing=><ListingCard key={listing.id} listing={listing} />)}</div>}
    </div>
  </div>;
}
