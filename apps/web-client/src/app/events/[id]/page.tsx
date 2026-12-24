'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { SafeImage } from '@/components/common/SafeImage';
import {
  ArrowLeft, MapPin, Calendar, Clock, Users, Share2, DollarSign, CheckCircle, Globe,
} from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatDate, formatPrice, toNumber } from '@/lib/utils/format';
import { useAuthStore } from '@/lib/store/authStore';
import type { Event } from '@/types';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<string | null>(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const { t } = useTranslation();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await eventsApi.getById(params.id as string);
      setEvent(data);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    eventsApi
      .getMyRsvp(params.id as string)
      .then((r) => setRsvpStatus(r.status))
      .catch((e) => notifyError('load', e));
  }, [params.id, userId]);

  const handleRsvp = async (status: string) => {
    if (!user) return router.push('/login');
    setRsvpLoading(true);
    try {
      await eventsApi.rsvp(event!.id, status);
      setRsvpStatus(status);
    } catch (e) {
      notifyError('action', e);
    }
    setRsvpLoading(false);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  if (loadFailed || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorMessage onRetry={load} />
      </div>
    );
  }

  const startDate = new Date(event.startDate);
  const endDate = event.endDate ? new Date(event.endDate) : null;
  const isPast = startDate < new Date();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> {t('common.actions.back')}
      </button>

      {/* Event Image */}
      {event.coverImage && (
        <div className="relative aspect-[2/1] overflow-hidden rounded-2xl bg-gray-100">
          <SafeImage src={event.coverImage} alt={event.title} className="absolute inset-0 h-full w-full object-cover" />
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Title & Type */}
          <div>
            {event.type && (
              <span className="mb-2 inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                {t(`mobile.enums.eventType.${event.type}`, { defaultValue: event.type })}
              </span>
            )}
            <h1 className="text-3xl font-bold text-gray-900">{event.title}</h1>
          </div>

          {/* Description */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{t('common.events.about')}</h2>
            <p className="mt-2 whitespace-pre-line text-gray-600">
              {event.description || t('common.events.noDescription')}
            </p>
          </div>

          {/* Business / Organizer */}
          {event.business && (
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-medium text-gray-500">{t('common.events.organizedBy')}</h3>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-sm font-bold text-primary-600">
                  {event.business.name.charAt(0)}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{event.business.name}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Date & Time */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900">{t('common.events.dateTime')}</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span>{formatDate(event.startDate)}</span>
              </div>
              {endDate && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <span>{t('common.events.until')} {formatDate(event.endDate!)}</span>
                </div>
              )}
              {(event.location || event.address) && (
                <div className="flex items-start gap-2 text-gray-600">
                  <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
                  <span>{[event.location, event.address].filter(Boolean).join(' · ')}</span>
                </div>
              )}
              {event.isOnline && event.onlineLink && (
                <div className="flex items-start gap-2 text-gray-600">
                  <Globe className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
                  <a href={event.onlineLink} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                    {t('web.events.onlineLink')}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Price */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-gray-400" />
              <span className="text-xl font-bold text-gray-900">
                {!event.isFree && toNumber(event.price) > 0 ? formatPrice(toNumber(event.price)) : t('common.listingDetail.free')}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1 text-sm text-gray-500">
              <Users className="h-4 w-4" />
              {event.maxAttendees
                ? t('web.events.capacity', { count: event.currentAttendees ?? 0, max: event.maxAttendees })
                : t('web.events.attendeesCount', { count: event.currentAttendees ?? 0 })}
            </div>
          </div>

          {/* RSVP */}
          {!isPast && (
            <div className="space-y-2">
              {rsvpStatus === 'GOING' ? (
                <div className="flex items-center justify-center gap-2 rounded-lg bg-green-50 py-3 text-sm font-medium text-green-700">
                  <CheckCircle className="h-4 w-4" /> {t('common.events.confirmAttendance')}
                </div>
              ) : (
                <button
                  onClick={() => handleRsvp('GOING')}
                  disabled={rsvpLoading}
                  className="btn-primary w-full py-2.5"
                >
                  {rsvpLoading ? t('common.events.confirming') : t('common.events.going')}
                </button>
              )}
              {rsvpStatus !== 'INTERESTED' && rsvpStatus !== 'GOING' && (
                <button
                  onClick={() => handleRsvp('INTERESTED')}
                  disabled={rsvpLoading}
                  className="btn-secondary w-full"
                >
                  {t('common.events.interested')}
                </button>
              )}
            </div>
          )}

          <button className="btn-secondary w-full flex items-center justify-center gap-2">
            <Share2 className="h-4 w-4" /> {t('common.actions.share')}
          </button>
        </div>
      </div>
    </div>
  );
}
