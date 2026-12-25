'use client';

import { SafeImage } from '@/components/common/SafeImage';
import Link from 'next/link';
import { Heart, MapPin, Eye } from 'lucide-react';
import { formatPrice, formatRelativeDate } from '@/lib/utils/format';
import { useListingFields } from '@/lib/hooks/useListingFields';
import { cardSummary, soldKind } from '@/types';
import type { Listing } from '@/types';
import { useTranslation } from 'react-i18next';

interface ListingCardProps {
  listing: Listing;
  onFavorite?: (id: string) => void;
}

export function ListingCard({ listing, onFavorite }: ListingCardProps) {
  const imageUrl = listing.images?.[0]?.thumbnail || listing.images?.[0]?.url || '/images/placeholder.jpg';
  const { t } = useTranslation();
  // «2015 · 80.000 km»
  const { own } = useListingFields(listing.categoryId);
  const specs = cardSummary(own, listing.attributes, t);

  return (
    <Link href={`/listings/${listing.id}`} className="group">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200">
        {/* Image */}
        <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
          <SafeImage
            src={imageUrl}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {listing.isFeatured && (
            <span className="absolute top-2 left-2 px-2 py-1 bg-accent-500 text-white text-xs font-semibold rounded-md">
              {t('common.listingCard.featured')}
            </span>
          )}
          {listing.status === 'SOLD' && (
            <span className="absolute bottom-2 left-2 rounded-md bg-gray-900/80 px-2 py-1 text-xs font-semibold text-white">
              {t(`common.ownListing.${soldKind(listing)}`)}
            </span>
          )}
          {onFavorite && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onFavorite(listing.id);
              }}
              className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full hover:bg-white transition"
              aria-label={t('web.listingCard.favorite')}
              title={t('web.listingCard.favorite')}
            >
              <Heart className="h-4 w-4 text-gray-600" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-3">
          <div className="flex items-start justify-between mb-1">
            <h3 className="font-semibold text-gray-900 text-sm line-clamp-1 group-hover:text-primary-600 transition">
              {listing.title}
            </h3>
          </div>

          <p className="text-lg font-bold text-primary-600 mb-1">
            {formatPrice(Number(listing.price), listing.currency)}
            {listing.originalPrice && (
              <span className="ml-1 text-xs text-gray-400 line-through">
                {formatPrice(Number(listing.originalPrice), listing.currency)}
              </span>
            )}
          </p>

          {specs && <p className="mb-1 truncate text-xs text-gray-600">{specs}</p>}

          {listing.isNegotiable && (
            <span className="text-xs text-green-600 font-medium">{t('common.listingCard.negotiable')}</span>
          )}

          <div className="flex items-center justify-between gap-2 mt-2 text-xs text-gray-500">
            <div className="flex min-w-0 items-center gap-1">
              {(listing.neighborhood || listing.city) && (
                <>
                  <MapPin className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate">{listing.neighborhood || listing.city}</span>
                </>
              )}
            </div>
            <span className="text-right">{formatRelativeDate(listing.createdAt)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
