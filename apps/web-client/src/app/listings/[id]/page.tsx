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
  const imageUrls = listing.images?.map((img) => img.url) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> {t('common.actions.back')}
      </button>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left - Images & Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image Gallery */}
          <div className="relative overflow-hidden rounded-2xl bg-gray-100">
            <div className="relative aspect-[4/3]">
              <SafeImage
                src={imageUrls[currentImage]}
                alt={listing.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
            {imageUrls.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentImage((prev) => (prev > 0 ? prev - 1 : imageUrls.length - 1))}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
                  aria-label={t('common.actions.previousImage')}
                  title={t('common.actions.previousImage')}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setCurrentImage((prev) => (prev < imageUrls.length - 1 ? prev + 1 : 0))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
                  aria-label={t('common.actions.nextImage')}
                  title={t('common.actions.nextImage')}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                  {imageUrls.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentImage(i)}
                      className={`h-2 w-2 rounded-full ${i === currentImage ? 'bg-white' : 'bg-white/50'}`}
                      aria-label={`${t('common.actions.viewImage')} ${i + 1}`}
                      title={`${t('common.actions.viewImage')} ${i + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {imageUrls.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {imageUrls.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentImage(i)}
                  className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${
                    i === currentImage ? 'border-primary-500' : 'border-transparent'
                  }`}
                  aria-label={`${t('common.actions.viewImage')} ${i + 1}`}
                  title={`${t('common.actions.viewImage')} ${i + 1}`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Details */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
              {place && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {place}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" /> {formatRelativeDate(listing.createdAt)}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" /> {listing.views || 0} {t('common.listingDetail.views')}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {listing.condition && (
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                  {t(`web.enums.condition.${listing.condition}`, { defaultValue: listing.condition })}
                </span>
              )}
              {listing.type && (
                <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {t(`web.enums.listingType.${listing.type}`, { defaultValue: listing.type })}
                </span>
              )}
              {listing.category && (
                <span className="rounded-full bg-accent-50 px-3 py-1 text-xs font-medium text-accent-700">
                  {listing.category.name}
                </span>
              )}
            </div>

            {specs.length > 0 && (
              <>
                <hr className="my-6" />
                <h2 className="text-lg font-semibold text-gray-900">{t('common.fields.specs')}</h2>
                <dl className="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  {specs.map((row) => (
                    <div key={row.key} className="flex justify-between gap-4 border-b border-gray-100 py-2 text-sm">
                      <dt className="text-gray-500">{row.label}</dt>
                      <dd className="text-right font-medium text-gray-900">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            <hr className="my-6" />

            <h2 className="text-lg font-semibold text-gray-900">{t('common.listingDetail.description')}</h2>
            <p className="mt-2 whitespace-pre-line text-gray-600">{listing.description}</p>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-4">
          {/* Price Card */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="text-3xl font-bold text-primary-600">
              {listing.price ? formatPrice(listing.price) : t('common.listingDetail.free')}
            </div>
            {listing.status === 'SOLD' && (
              <p className="mt-2 w-fit rounded-md bg-gray-900 px-2 py-1 text-sm font-semibold text-white">
                {t(`common.ownListing.${soldKind(listing)}`)}
              </p>
            )}
            {listing.isNegotiable && (
              <span className="mt-1 inline-block text-sm text-gray-500">{t('common.listingDetail.negotiable')}</span>
            )}

            <div className="mt-6 space-y-3">
              {user?.id === listing.userId && (
                <OwnListingActions
                  listing={listing}
                  onChange={(changes) => setListing((prev) => prev && { ...prev, ...changes })}
                  onDeleted={() => router.replace('/profile/listings')}
                />
              )}
              {(user?.id !== listing.userId || isFavorited) && (
                <button
                  onClick={handleFavorite}
                  className={`w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                    isFavorited
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorited ? 'fill-red-500' : ''}`} />
                  {isFavorited ? t('common.listingDetail.saved') : t('common.listingDetail.save')}
                </button>
              )}
              <button onClick={() => sharePage(listing.title)} className="btn-secondary w-full flex items-center justify-center gap-2">
                <Share2 className="h-4 w-4" />
                {t('common.listingDetail.share')}
              </button>
            </div>
          </div>

          {/* Seller Card */}
          {listing.user && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-500">{t('common.listingDetail.seller')}</h3>
              <Link href={`/users/${listing.user.id}`} className="group mt-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100">
                  {listing.user.avatar ? (
                    <Image
                      src={listing.user.avatar}
                      alt={listing.user.firstName}
                      width={48}
                      height={48}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-6 w-6 text-primary-600" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-gray-900 group-hover:text-primary-600">
                    {listing.user.firstName} {listing.user.lastName}
                  </p>
                </div>
              </Link>

              {user?.id !== listing.user.id && listing.status === 'SOLD' && (
                <p className="mt-4 text-sm text-gray-500">{t('common.ownListing.closedNotice')}</p>
              )}
              {user?.id !== listing.user.id && listing.status !== 'SOLD' && (
                <div className="mt-4 space-y-2">
                  <Link
                    href={`/messages/${listing.user.id}`}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {t('common.listingDetail.sendMessage')}
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Report */}
          {user?.id !== listing.userId && (
            <button
              type="button"
              onClick={() => (user ? setReporting(true) : router.push(`/login?redirect=/listings/${listing.id}`))}
              className="flex w-full items-center justify-center gap-2 py-2 text-sm text-gray-500 hover:text-red-600"
            >
              <Flag className="h-4 w-4" />
              {t('common.listingDetail.report')}
            </button>
          )}
        </div>
      </div>
      {reporting && <ReportDialog listingId={listing.id} onClose={() => setReporting(false)} />}
    </div>
  );
}
