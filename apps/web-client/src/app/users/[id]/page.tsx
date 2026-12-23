'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, MessageCircle, Share2, ShoppingBag, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Pagination } from '@/components/common/Pagination';
import { SafeImage } from '@/components/common/SafeImage';
import { ListingCard } from '@/components/listings/ListingCard';
import { listingsApi } from '@/lib/api/listings';
import { usersApi } from '@/lib/api/users';
import { sharePage } from '@/lib/share';
import { useAuthStore } from '@/lib/store/authStore';
import { formatShortDate } from '@/lib/utils/format';

/** Perfil público de una persona, con sus anuncios activos. */
export default function SellerPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const id = useParams().id as string;
  const me = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const profile = useQuery({ queryKey: ['seller', id], queryFn: () => usersApi.getById(id) });
  const listings = useQuery({
    queryKey: ['listings', 'seller', id, page],
    queryFn: () => listingsApi.getAll({ userId: id, page, limit: 20 }),
    placeholderData: keepPreviousData,
  });

  if (profile.isPending) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }
  if (profile.isError) {
    return <div className="mx-auto max-w-3xl px-4 py-20"><ErrorMessage onRetry={profile.refetch} /></div>;
  }

  const seller = profile.data;
  const name = `${seller.firstName} ${seller.lastName}`.trim();
  const place = [seller.city, seller.state].filter(Boolean).join(', ');
  const total = listings.data?.meta.total;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <button onClick={() => router.back()} className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" /> {t('common.actions.back')}
      </button>

      <div className="flex flex-col gap-5 rounded-xl bg-white p-6 shadow-sm sm:flex-row sm:items-start">
        {seller.avatar ? (
          <SafeImage src={seller.avatar} alt="" className="h-20 w-20 flex-shrink-0 rounded-full object-cover" />
        ) : (
          <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-2xl font-bold text-primary-600">
            {seller.firstName.charAt(0)}{seller.lastName.charAt(0)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            {!!seller.averageRating && (
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-accent-500 text-accent-500" /> {seller.averageRating.toFixed(1)} ({seller.totalReviews ?? 0})
              </span>
            )}
            {place && (
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {place}
              </span>
            )}
            <span>{t('mobile.sellerProfile.memberSince', { date: formatShortDate(seller.createdAt) })}</span>
          </div>
          {seller.bio && <p className="mt-3 whitespace-pre-line text-gray-700">{seller.bio}</p>}
        </div>
        <div className="flex gap-2">
          {me?.id !== seller.id && (
            <Link href={`/messages/${seller.id}`} className="btn-primary">
              <MessageCircle className="mr-1 h-4 w-4" /> {t('mobile.sellerProfile.message')}
            </Link>
          )}
          <button onClick={() => sharePage(name)} className="btn-secondary" aria-label={t('common.actions.share')} title={t('common.actions.share')}>
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <h2 className="mb-4 mt-8 text-xl font-bold text-gray-900">
        {t('mobile.sellerProfile.listings')}
        {total !== undefined && ` (${total})`}
      </h2>
      {listings.isPending ? (
        <div className="flex justify-center py-10"><LoadingSpinner size="lg" /></div>
      ) : listings.isError ? (
        <ErrorMessage onRetry={listings.refetch} />
      ) : listings.data.data.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-8 w-8 text-gray-400" />} title={t('mobile.sellerProfile.empty')} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {listings.data.data.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
          {listings.data.meta.totalPages > 1 && (
            <div className="mt-8">
              <Pagination currentPage={page} totalPages={listings.data.meta.totalPages} onPageChange={setPage} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
