'use client';

import { SafeImage } from '@/components/common/SafeImage';
import Link from 'next/link';
import { MapPin, Star, Users } from 'lucide-react';
import type { Business } from '@/types';
import { OpenBadge } from './OpenBadge';
import { useTranslation } from 'react-i18next';

export function BusinessCard({ business }: { business: Business }) {
  const { t } = useTranslation();

  return (
    <Link href={`/businesses/${business.slug ?? business.id}`} className="group">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
        {/* Cover / Logo */}
        <div className="relative h-32 bg-gray-100">
          {business.coverImage ? (
            <SafeImage src={business.coverImage} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary-400 to-primary-600" />
          )}
          <div className="absolute -bottom-6 left-4">
            <div className="w-14 h-14 rounded-xl bg-white border-2 border-white shadow overflow-hidden">
              {business.logo ? (
                <SafeImage src={business.logo} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-primary-100 flex items-center justify-center">
                  <span className="text-primary-600 font-bold text-lg">{business.name[0]}</span>
                </div>
              )}
            </div>
          </div>
          {business.verifiedAt && (
            <span className="absolute top-2 right-2 px-2 py-1 bg-green-500 text-white text-xs font-semibold rounded-md">
              {t('common.businessCard.verified')}
            </span>
          )}
        </div>

        <div className="p-4 pt-8">
          <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition line-clamp-1">
            {business.name}
          </h3>
          <OpenBadge status={business.openStatus} />
          {business.description && (
            <p className="text-sm text-gray-500 line-clamp-2 mt-1">{business.description}</p>
          )}

          <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
              <span>{business.averageRating.toFixed(1)}</span>
              <span>({business.totalReviews})</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              <span>{business.totalFollowers}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
            <MapPin className="h-3 w-3" />
            <span className="truncate">{business.city}, {business.state}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
