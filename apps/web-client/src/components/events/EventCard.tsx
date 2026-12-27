'use client';
import Link from 'next/link';
import { CalendarDays, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SafeImage } from '@/components/common/SafeImage';
import { formatDate, formatPrice, toNumber } from '@/lib/utils/format';
import type { Event } from '@/types';

export function EventCard({ event }: { event: Event }) {
  const { t } = useTranslation();
  return <Link href={'/events/' + event.id} className="interactive-card group flex h-full flex-col">
    <div className="relative aspect-[16/9] overflow-hidden bg-primary-100"><SafeImage src={event.coverImage} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />{(event.isFree || event.price) && <span className="absolute left-2 top-2 rounded-lg bg-white/95 px-2 py-1 text-xs font-bold text-primary-800">{event.isFree ? t('common.listingDetail.free') : formatPrice(toNumber(event.price))}</span>}</div>
    <div className="flex flex-1 flex-col p-3"><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary-700"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{formatDate(event.startDate)}</p><h3 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-gray-900 group-hover:text-primary-700">{event.title}</h3><p className="mt-auto flex items-center gap-1.5 pt-3 text-xs text-gray-600"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{event.isOnline ? t('web.events.online') : event.location}</span></p>{(event.currentAttendees ?? 0) > 0 && <p className="mt-2 text-xs text-gray-500">{t('web.events.attendeesCount', { count: event.currentAttendees })}</p>}</div>
  </Link>;
}
