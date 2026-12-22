'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Pencil, Plus, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { EventForm } from '@/components/events/EventForm';
import { eventsApi } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';
import { notifyError } from '@/lib/notify';
import { cn, formatDateTime, formatPrice } from '@/lib/utils';
import type { Event, EventPeriod } from '@/types';

const PERIODS: EventPeriod[] = ['upcoming', 'past', 'cancelled'];
const FORM_ID = 'event-form';

function EventsContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<EventPeriod>('upcoming');
  // Formulario abierto: 'new' o el evento que se edita
  const [editing, setEditing] = useState<Event | 'new' | null>(null);
  const [cancelling, setCancelling] = useState<Event | null>(null);
  const editedEvent = editing === 'new' ? null : editing;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['events', business.id, period],
    queryFn: () => eventsApi.list(business.id, period),
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['events', business.id] });

  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      editedEvent ? eventsApi.update(editedEvent.id, values) : eventsApi.create({ ...values, businessId: business.id, type: 'PUBLIC' }),
    onSuccess: () => {
      setEditing(null);
      invalidate();
    },
    onError: (error) => notifyError('action', error),
  });
  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'PUBLISHED' | 'CANCELLED' }) => eventsApi.update(id, { status }),
    onSuccess: () => {
      setCancelling(null);
      invalidate();
    },
    onError: (error) => notifyError('action', error),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.nav.events')}</h1>
        <button className="btn-primary" onClick={() => setEditing('new')}>
          <Plus className="mr-1 h-4 w-4" /> {t('marketplace.merchant.events.new')}
        </button>
      </div>

      <div className="flex gap-2">
        {PERIODS.map((p) => (
          <button key={p} onClick={() => setPeriod(p)} className={cn('rounded-full px-3 py-1 text-xs font-medium', period === p ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 shadow-sm')}>
            {t(`marketplace.merchant.events.period.${p}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" className="py-20" />
      ) : isError ? (
        <div className="card text-center text-sm text-gray-600">
          {t('marketplace.merchant.errors.load')}{' '}
          <button className="underline" onClick={() => refetch()}>
            {t('web.common.retry')}
          </button>
        </div>
      ) : data!.data.length === 0 ? (
        <EmptyState icon={<CalendarDays className="h-8 w-8" />} title={t('marketplace.merchant.events.empty')} />
      ) : (
        <div className="space-y-3">
          {data!.data.map((event) => (
            <div key={event.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {event.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={event.coverImage} alt="" className="h-14 w-14 flex-shrink-0 rounded-lg object-cover" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{event.title}</p>
                  <p className="text-xs text-gray-500">
                    {formatDateTime(event.startDate)} · {event.isOnline ? t('mobile.eventDetail.online') : event.location} ·{' '}
                    {event.isFree ? t('marketplace.merchant.events.free') : formatPrice(event.price)}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-primary-700">
                    <Users className="h-3.5 w-3.5" />
                    {event.maxAttendees
                      ? t('marketplace.merchant.events.attendeesOf', { going: event.currentAttendees, max: event.maxAttendees })
                      : t('marketplace.merchant.events.attendees', { count: event.currentAttendees })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {period === 'upcoming' && (
                  <>
                    <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setEditing(event)}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> {t('common.actions.edit')}
                    </button>
                    <button className="btn-secondary px-3 py-1.5 text-xs text-red-600" onClick={() => setCancelling(event)}>
                      {t('marketplace.merchant.events.cancel')}
                    </button>
                  </>
                )}
                {period === 'cancelled' && new Date(event.startDate) > new Date() && (
                  <button className="btn-secondary px-3 py-1.5 text-xs" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: event.id, status: 'PUBLISHED' })}>
                    {t('marketplace.merchant.events.reactivate')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!editing}
        title={t(editedEvent ? 'marketplace.merchant.events.edit' : 'marketplace.merchant.events.new')}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setEditing(null)}>
              {t('common.actions.cancel')}
            </button>
            <button className="btn-primary" type="submit" form={FORM_ID} disabled={save.isPending}>
              {t(editedEvent ? 'common.actions.save' : 'common.actions.publish')}
            </button>
          </>
        }
      >
        <EventForm formId={FORM_ID} event={editedEvent} onSubmit={(values) => save.mutate(values)} />
      </Modal>

      <Modal
        open={!!cancelling}
        title={t('marketplace.merchant.events.cancelTitle')}
        onClose={() => setCancelling(null)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setCancelling(null)}>
              {t('marketplace.merchant.events.keep')}
            </button>
            <button className="btn-danger" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: cancelling!.id, status: 'CANCELLED' })}>
              {t('marketplace.merchant.events.cancel')}
            </button>
          </>
        }
      >
        <p className="text-sm text-gray-700">{t('marketplace.merchant.events.cancelMessage', { title: cancelling?.title })}</p>
      </Modal>
    </div>
  );
}

export default function EventsPage() {
  return (
    <BusinessLayout>
      <EventsContent />
    </BusinessLayout>
  );
}
