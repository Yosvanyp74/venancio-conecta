'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Calendar } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { EventCard } from '@/components/events/EventCard';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import type { Event } from '@/types';
import { useTranslation } from 'react-i18next';

export default function EventsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [events, setEvents] = useState<Event[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const { t } = useTranslation();

  const page = Number(searchParams.get('page')) || 1;
  const search = searchParams.get('q') || '';

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const params: Record<string, any> = { page, limit: 12, upcoming: true };
      if (search) params.search = search;
      const res = await eventsApi.getAll(params);
      setEvents(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setEvents([]);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('common.events.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('common.events.subtitle')}</p>
        </div>
      </div>

      {/* Search */}
      <div className="mt-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            defaultValue={search}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const p = new URLSearchParams(searchParams.toString());
                const val = (e.target as HTMLInputElement).value;
                if (val) p.set('q', val); else p.delete('q');
                p.delete('page');
                router.push(`/events?${p.toString()}`);
              }
            }}
            className="input-field pl-10"
            placeholder={t('common.events.searchPlaceholder')}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : loadFailed ? (
        <ErrorMessage onRetry={fetchEvents} />
      ) : events.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-8">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', String(p));
                  router.push(`/events?${params.toString()}`);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={<Calendar className="h-8 w-8 text-gray-400" />}
          title={t('common.events.emptyTitle')}
          description={t('common.events.emptyDescription')}
        />
      )}
    </div>
  );
}
