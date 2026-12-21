'use client';

import { SafeImage } from '@/components/common/SafeImage';
import Link from 'next/link';
import { Calendar, MapPin, Users } from 'lucide-react';
import { formatDate, formatPrice, toNumber } from '@/lib/utils/format';
import type { Event } from '@/types';
import { useTranslation } from 'react-i18next';

export function EventCard({ event }: { event: Event }) {
  const { t } = useTranslation();

  return (
    <Link href={`/events/${event.id}`} className="group">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
        <div className="relative aspect-[16/9] bg-gray-100">
          {event.coverImage ? (
            <SafeImage src={event.coverImage} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center">
              <Calendar className="h-12 w-12 text-white/50" />
            </div>
          )}
          {event.isFree ? (
            <span className="absolute top-2 right-2 px-2 py-1 bg-green-500 text-white text-xs font-semibold rounded-md">
              {t('common.listingDetail.free')}
            </span>
          ) : event.price ? (
            <span className="absolute top-2 right-2 px-2 py-1 bg-primary-600 text-white text-xs font-semibold rounded-md">
              {formatPrice(toNumber(event.price))}
            </span>
          ) : null}
        </div>

        <div className="p-4">
          <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition line-clamp-1">
            {event.title}
          </h3>

          <div className="flex items-center gap-1 mt-2 text-sm text-gray-600">
            <Calendar className="h-4 w-4 text-primary-500" />
            <span>{formatDate(event.startDate)}</span>
          </div>

          <div className="flex items-center gap-1 mt-1 text-sm text-gray-500">
            <MapPin className="h-4 w-4" />
            <span className="truncate">{event.isOnline ? t('web.events.online') : event.location}</span>
          </div>

          <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
            <Users className="h-3.5 w-3.5" />
            <span>{t('web.events.attendeesCount', { count: event.currentAttendees ?? 0 })}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
