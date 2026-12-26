'use client';

import Link from 'next/link';
import { Star, Store, Utensils } from 'lucide-react';
import { OpenBadge } from '@/components/businesses/OpenBadge';
import { SafeImage } from '@/components/common/SafeImage';
import type { Business } from '@/types';

/** Negocio con su foto grande. `large`: el primero de «Onde comer», el doble de alto. */
export function PlaceTile({ business, large = false }: { business: Business; large?: boolean }) {
  const photo = business.coverImage || business.logo;
  const Icon = business.businessType === 'RESTAURANT' ? Utensils : Store;
  return (
    <Link href={`/businesses/${business.slug ?? business.id}`} className={`group flex flex-col ${large ? 'col-span-2 sm:row-span-2' : ''}`}>
      <div className={`overflow-hidden rounded-xl bg-primary-100 ${large ? 'aspect-[4/3] sm:aspect-auto sm:min-h-0 sm:flex-1' : 'aspect-[4/3]'}`}>
        {photo ? (
          <SafeImage src={photo} alt="" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105" />
        ) : (
          <span className="flex h-full min-h-40 items-center justify-center"><Icon className="h-10 w-10 text-primary-600" strokeWidth={1.5} aria-hidden="true" /></span>
        )}
      </div>
      <h3 className={`mt-3 line-clamp-2 font-semibold text-gray-900 group-hover:text-primary-700 ${large ? 'text-xl' : ''}`}>{business.name}</h3>
      <div className="mt-0.5 flex min-h-5 flex-wrap items-center gap-x-3 gap-y-0.5">
        {business.totalReviews > 0 && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-700">
            <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" aria-hidden="true" /> {business.averageRating.toFixed(1)}
          </span>
        )}
        <OpenBadge status={business.openStatus} />
      </div>
    </Link>
  );
}
