"use client";
import Link from "next/link";
import { Heart, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeImage } from "@/components/common/SafeImage";
import { formatPrice, formatRelativeDate } from "@/lib/utils/format";
import { useListingFields } from "@/lib/hooks/useListingFields";
import { cardSummary, soldKind } from "@/types";
import type { Listing } from "@/types";

export function ListingCard({
  listing,
  onFavorite,
  compact = false,
}: {
  listing: Listing;
  onFavorite?: (id: string) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const { own } = useListingFields(listing.categoryId);
  const specs = cardSummary(own, listing.attributes, t);
  if (compact)
    return (
      <Link href={"/listings/" + listing.id} className="portal-listing">
        <div className="portal-listing-image">
          <SafeImage
            src={listing.images?.[0]?.thumbnail || listing.images?.[0]?.url}
            alt={listing.title}
            className="h-full w-full object-cover"
          />
          {listing.category?.name && <span>{listing.category.name}</span>}
        </div>
        <div className="portal-listing-body">
          <strong>
            {formatPrice(Number(listing.price), listing.currency)}
          </strong>
          <h3>{listing.title}</h3>
        </div>
      </Link>
    );
  return (
    <article className="interactive-card group relative h-full">
      <Link href={"/listings/" + listing.id} className="flex h-full flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <SafeImage
            src={listing.images?.[0]?.thumbnail || listing.images?.[0]?.url}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {listing.isFeatured && (
            <span className="absolute left-2 top-2 rounded-lg bg-accent-100 px-2 py-1 text-[11px] font-bold text-accent-900">
              {t("common.listingCard.featured")}
            </span>
          )}
          {listing.status === "SOLD" && (
            <span className="absolute bottom-2 left-2 rounded-lg bg-gray-900/90 px-2 py-1 text-xs font-semibold text-white">
              {t(`common.ownListing.${soldKind(listing)}`)}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-3">
          <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-gray-900 group-hover:text-primary-700">
            {listing.title}
          </h3>
          <div className="mt-2">
            <p className="text-base font-bold tabular-nums text-primary-800 sm:text-lg">
              {formatPrice(Number(listing.price), listing.currency)}
            </p>
            {listing.originalPrice && (
              <s className="text-xs text-gray-500">
                {formatPrice(Number(listing.originalPrice), listing.currency)}
              </s>
            )}
          </div>
          {specs && (
            <p className="mt-1 truncate text-xs text-gray-600">{specs}</p>
          )}
          {listing.isNegotiable && (
            <span className="mt-1 text-[11px] font-medium text-primary-700">
              {t("common.listingCard.negotiable")}
            </span>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 text-[11px] text-gray-600">
            {(listing.neighborhood || listing.city) && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {listing.neighborhood || listing.city}
                </span>
              </span>
            )}
            <span>{formatRelativeDate(listing.createdAt)}</span>
          </div>
        </div>
      </Link>
      {onFavorite && (
        <button
          type="button"
          onClick={() => onFavorite(listing.id)}
          className="icon-button absolute right-2 top-2 bg-white/95"
          aria-label={t("web.listingCard.favorite")}
        >
          <Heart className="h-4 w-4" />
        </button>
      )}
    </article>
  );
}
