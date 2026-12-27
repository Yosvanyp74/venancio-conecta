'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft, Heart, Share2, MapPin, Clock, Eye, MessageCircle,
  Phone, Tag, ChevronLeft, ChevronRight, Flag, User,
} from 'lucide-react';
import { listingsApi } from '@/lib/api/listings';
import { OwnListingActions } from '@/components/listings/OwnListingActions';
import { ReportDialog } from '@/components/common/ReportDialog';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatPrice, formatRelativeDate } from '@/lib/utils/format';
import { useAuthStore } from '@/lib/store/authStore';
import { useListingFields } from '@/lib/hooks/useListingFields';
import { attributeRows, soldKind } from '@/types';
import type { Listing } from '@/types';
import { SafeImage } from '@/components/common/SafeImage';
import { ImageDialog } from '@/components/common/ImageDialog';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';
import { sharePage } from '@/lib/share';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [currentImage, setCurrentImage] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const { t } = useTranslation();
  const { own } = useListingFields(listing?.categoryId);
  const specs = attributeRows(own, listing?.attributes, t);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await listingsApi.getById(params.id as string);
      setListing(data);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return setIsFavorited(false);
    listingsApi
      .getFavoriteIds()
      .then((ids) => setIsFavorited(ids.includes(params.id as string)))
      .catch((e) => notifyError('load', e));
  }, [user, params.id]);

  const handleFavorite = async () => {
    if (!user) return router.push('/login');
    try {
      if (isFavorited) {
        await listingsApi.unfavorite(listing!.id);
      } else {
        await listingsApi.favorite(listing!.id);
      }
      setIsFavorited(!isFavorited);
    } catch (e) {
      notifyError('action', e);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (loadFailed || !listing) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorMessage onRetry={load} />
      </div>
    );
  }

  const place = [listing.neighborhood, listing.city, listing.state].filter(Boolean).join(', ') || listing.location;
  const imageUrls = listing.images?.map(img => img.url) ?? [];
  return <div className="page-container py-5 sm:py-7">
    <button type="button" onClick={() => router.back()} className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-700"><ArrowLeft className="h-4 w-4" />{t('common.actions.back')}</button>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <section className="min-w-0 lg:col-start-1 lg:row-start-1">
        <div className="surface-card relative bg-gray-100">
          <button type="button" onClick={()=>imageUrls.length && setGalleryOpen(true)} className="relative block aspect-[4/3] w-full" aria-label={t('common.actions.viewImage')+' '+(currentImage+1)} disabled={!imageUrls.length}><SafeImage src={imageUrls[currentImage]} alt={listing.title} className="absolute inset-0 h-full w-full object-cover" /></button>
          {imageUrls.length>1 && <><button type="button" onClick={()=>setCurrentImage((currentImage+imageUrls.length-1)%imageUrls.length)} className="icon-button absolute left-2 top-1/2 -translate-y-1/2 bg-white/95" aria-label={t('common.actions.previousImage')}><ChevronLeft className="h-5 w-5" /></button><button type="button" onClick={()=>setCurrentImage((currentImage+1)%imageUrls.length)} className="icon-button absolute right-2 top-1/2 -translate-y-1/2 bg-white/95" aria-label={t('common.actions.nextImage')}><ChevronRight className="h-5 w-5" /></button><span className="absolute bottom-3 right-3 rounded-lg bg-gray-900/80 px-2 py-1 text-xs text-white">{currentImage+1} / {imageUrls.length}</span></>}
        </div>
        {imageUrls.length>1 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{imageUrls.map((src,index)=><button type="button" key={src+index} onClick={()=>setCurrentImage(index)} aria-label={t('common.actions.viewImage')+' '+(index+1)} aria-pressed={currentImage===index} className={'h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 '+(currentImage===index?'border-primary-600':'border-transparent')}><SafeImage src={src} alt="" className="h-full w-full object-cover" /></button>)}</div>}
      </section>
      <aside className="surface-card p-4 sm:p-5 lg:sticky lg:col-start-2 lg:row-span-2 lg:row-start-1" style={{top:'calc(var(--header-height) + 20px)'}}>
        {listing.category && <p className="mb-2 text-xs font-semibold text-primary-700">{listing.category.name}</p>}
        <h1 className="text-xl font-bold leading-tight tracking-tight text-gray-900 sm:text-2xl">{listing.title}</h1>
        <p className="mt-3 text-3xl font-extrabold tabular-nums text-primary-800">{Number(listing.price)===0?t('common.listingDetail.free'):formatPrice(listing.price)}</p>
        {listing.originalPrice && <s className="mt-1 block text-sm text-gray-500">{formatPrice(listing.originalPrice)}</s>}
        {listing.isNegotiable && <p className="mt-1 text-xs text-gray-600">{t('common.listingDetail.negotiable')}</p>}
        {place && <p className="mt-3 flex items-start gap-1.5 text-sm text-gray-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{place}</p>}
        <div className="mt-3 flex flex-wrap gap-2">{listing.condition && <span className="rounded-lg bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">{t(`web.enums.condition.${listing.condition}`,{defaultValue:listing.condition})}</span>}{listing.type && <span className="rounded-lg bg-primary-50 px-2 py-1 text-xs font-medium text-primary-800">{t(`web.enums.listingType.${listing.type}`)}</span>}{listing.status==='SOLD' && <span className="rounded-lg bg-gray-900 px-2 py-1 text-xs font-medium text-white">{t(`common.ownListing.${soldKind(listing)}`)}</span>}</div>
        {listing.user && <div className="mt-4 border-t border-gray-100 pt-4"><p className="mb-2 text-xs text-gray-500">{t('common.listingDetail.seller')}</p><Link href={'/users/'+listing.user.id} className="group flex items-center gap-3"><SafeImage src={listing.user.avatar} alt="" className="h-10 w-10 rounded-xl object-cover" /><span className="text-sm font-semibold text-gray-800 group-hover:text-primary-700">{listing.user.firstName} {listing.user.lastName}</span></Link>{user?.id!==listing.user.id && (listing.status==='SOLD'?<p className="mt-3 text-sm text-gray-600">{t('common.ownListing.closedNotice')}</p>:<Link href={'/messages/'+listing.user.id} className="btn-primary mt-3 w-full"><MessageCircle className="h-4 w-4" />{t('common.listingDetail.sendMessage')}</Link>)}</div>}
        <div className="mt-3 space-y-2">{user?.id===listing.userId && <OwnListingActions listing={listing} onChange={changes=>setListing(prev=>prev&&{...prev,...changes})} onDeleted={()=>router.replace('/profile/listings')} />}
          <div className="flex gap-2">{(user?.id!==listing.userId||isFavorited) && <button type="button" onClick={handleFavorite} aria-pressed={isFavorited} className={'btn-secondary flex-1 '+(isFavorited?'border-primary-300 bg-primary-50 text-primary-700':'')}><Heart className={'h-4 w-4 '+(isFavorited?'fill-primary-600':'')} />{isFavorited?t('common.listingDetail.saved'):t('common.listingDetail.save')}</button>}<button type="button" onClick={()=>sharePage(listing.title)} className="btn-secondary flex-1"><Share2 className="h-4 w-4" />{t('common.listingDetail.share')}</button></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-3 text-xs text-gray-500"><span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{formatRelativeDate(listing.createdAt)}</span>{listing.views>0 && <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" />{listing.views} {t('common.listingDetail.views')}</span>}</div>
        {user?.id!==listing.userId && <button type="button" onClick={()=>user?setReporting(true):router.push('/login?redirect='+encodeURIComponent('/listings/'+listing.id))} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 text-xs text-gray-500 hover:text-danger"><Flag className="h-3.5 w-3.5" />{t('common.listingDetail.report')}</button>}
      </aside>
      <section className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2">
        {specs.length>0 && <div className="surface-card p-4 sm:p-5"><h2 className="text-base font-bold">{t('common.fields.specs')}</h2><dl className="mt-3 grid gap-x-6 sm:grid-cols-2">{specs.map(row=><div key={row.key} className="flex justify-between gap-3 border-b border-gray-100 py-2.5 text-sm"><dt className="text-gray-600">{row.label}</dt><dd className="text-right font-medium text-gray-900">{row.value}</dd></div>)}</dl></div>}
        <div className="surface-card p-4 sm:p-5"><h2 className="text-base font-bold">{t('common.listingDetail.description')}</h2><p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600">{listing.description}</p></div>
      </section>
    </div>
    {reporting && <ReportDialog listingId={listing.id} onClose={()=>setReporting(false)} />}
    {galleryOpen && <ImageDialog images={imageUrls} initialIndex={currentImage} title={listing.title} onClose={()=>setGalleryOpen(false)} />}
  </div>;
}
