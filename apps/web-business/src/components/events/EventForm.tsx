'use client';

import { useState } from 'react';
import { addDays, addHours, format, parseISO, set as setTime } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { ImageUploader } from '@/components/common/ImageUploader';
import type { Event } from '@/types';

interface EventFormProps {
  formId: string;
  event: Event | null;
  onSubmit: (data: Record<string, unknown>) => void;
}

// Valor de <input type="datetime-local">: hora local, sin segundos.
const toInput = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm");

export function EventForm({ formId, event, onSubmit }: EventFormProps) {
  const { t } = useTranslation();
  const savedStart = event ? toInput(parseISO(event.startDate)) : '';
  const savedEnd = event ? toInput(parseISO(event.endDate)) : '';
  const [form, setForm] = useState(() => {
    // Mañana a las 19:00: un punto de partida razonable.
    const start = event ? parseISO(event.startDate) : setTime(addDays(new Date(), 1), { hours: 19, minutes: 0, seconds: 0, milliseconds: 0 });
    const hasEnd = !!event && parseISO(event.endDate) > start;
    return {
      cover: event?.coverImage ? [event.coverImage] : [],
      title: event?.title ?? '',
      description: event?.description ?? '',
      start: toInput(start),
      hasEnd,
      end: hasEnd ? savedEnd : toInput(addHours(start, 2)),
      isOnline: event?.isOnline ?? false,
      location: event && !event.isOnline ? event.location : '',
      address: event?.address ?? '',
      link: event?.onlineLink ?? '',
      isFree: event?.isFree ?? true,
      price: event?.price ? String(Number(event.price)) : '',
      capacity: event?.maxAttendees ? String(event.maxAttendees) : '',
    };
  });
  const [error, setError] = useState('');
  const set = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }));

  // Al mover el inicio, el fin conserva la duración.
  const changeStart = (value: string) => {
    const moved = new Date(value).getTime() - new Date(form.start).getTime();
    set({ start: value, ...(Number.isNaN(moved) ? {} : { end: toInput(new Date(new Date(form.end).getTime() + moved)) }) });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.start !== savedStart && new Date(form.start) <= new Date()) return setError(t('marketplace.merchant.events.startPast'));
    if (form.hasEnd && form.end <= form.start) return setError(t('marketplace.merchant.events.endBeforeStart'));
    setError('');
    // Sin cambios se devuelve la fecha guardada tal cual: otra distinta avisaría a los asistentes.
    const startDate = event && form.start === savedStart ? event.startDate : new Date(form.start).toISOString();
    const endDate = event && form.end === savedEnd ? event.endDate : new Date(form.end).toISOString();
    const link = form.link.trim();
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      coverImage: form.cover[0] ?? null,
      startDate,
      // Sin hora de fin, fin = inicio.
      endDate: form.hasEnd ? endDate : startDate,
      isOnline: form.isOnline,
      location: form.isOnline ? 'Online' : form.location.trim(),
      address: form.isOnline ? null : form.address.trim() || null,
      onlineLink: !form.isOnline ? null : /^https?:\/\//i.test(link) ? link : `https://${link}`,
      isFree: form.isFree,
      price: form.isFree ? null : Number(form.price),
      maxAttendees: form.capacity ? Number(form.capacity) : null,
    });
  };

  const label = 'mb-1 block font-medium text-gray-700';
  return (
    <form id={formId} className="grid gap-4 text-sm sm:grid-cols-2" onSubmit={submit}>
      <div className="sm:col-span-2">
        <span className={label}>{t('marketplace.merchant.events.cover')}</span>
        <ImageUploader value={form.cover} onChange={(cover) => set({ cover })} folder="events" max={1} />
      </div>
      <label className="sm:col-span-2">
        <span className={label}>{t('marketplace.merchant.events.title')}</span>
        <input className="input-field" required minLength={3} maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} />
      </label>
      <label className="sm:col-span-2">
        <span className={label}>{t('marketplace.merchant.events.description')}</span>
        <textarea className="input-field" required minLength={10} maxLength={4000} rows={4} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </label>
      <label>
        <span className={label}>{t('marketplace.merchant.events.start')}</span>
        <input className="input-field" type="datetime-local" required value={form.start} onChange={(e) => changeStart(e.target.value)} />
      </label>
      <div>
        {form.hasEnd && (
          <label>
            <span className={label}>{t('marketplace.merchant.events.end')}</span>
            <input className="input-field" type="datetime-local" required value={form.end} onChange={(e) => set({ end: e.target.value })} />
          </label>
        )}
        <label className={`flex items-center gap-2 ${form.hasEnd ? 'mt-2' : 'sm:mt-8'}`}>
          <input type="checkbox" checked={form.hasEnd} onChange={(e) => set({ hasEnd: e.target.checked })} />
          {t('marketplace.merchant.events.hasEnd')}
        </label>
      </div>
      <label className="flex items-center gap-2 sm:col-span-2">
        <input type="checkbox" checked={form.isOnline} onChange={(e) => set({ isOnline: e.target.checked })} />
        {t('marketplace.merchant.events.online')}
      </label>
      {form.isOnline ? (
        <label className="sm:col-span-2">
          <span className={label}>{t('marketplace.merchant.events.link')}</span>
          <input className="input-field" required inputMode="url" maxLength={500} value={form.link} onChange={(e) => set({ link: e.target.value })} />
        </label>
      ) : (
        <>
          <label>
            <span className={label}>{t('marketplace.merchant.events.location')}</span>
            <input className="input-field" required maxLength={120} placeholder={t('marketplace.merchant.events.locationPlaceholder')} value={form.location} onChange={(e) => set({ location: e.target.value })} />
          </label>
          <label>
            <span className={label}>{t('marketplace.merchant.events.address')}</span>
            <input className="input-field" maxLength={200} value={form.address} onChange={(e) => set({ address: e.target.value })} />
          </label>
        </>
      )}
      <div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.isFree} onChange={(e) => set({ isFree: e.target.checked })} />
          {t('marketplace.merchant.events.free')}
        </label>
        {!form.isFree && (
          <label className="mt-2 block">
            <span className={label}>{t('marketplace.merchant.events.price')}</span>
            <input className="input-field" type="number" required min={0.01} step="0.01" value={form.price} onChange={(e) => set({ price: e.target.value })} />
          </label>
        )}
      </div>
      <label>
        <span className={label}>{t('marketplace.merchant.events.capacity')}</span>
        <input className="input-field" type="number" min={1} max={999999} value={form.capacity} onChange={(e) => set({ capacity: e.target.value })} />
      </label>
      {!!event && event.currentAttendees > 0 && <p className="text-xs text-gray-500 sm:col-span-2">{t('marketplace.merchant.events.notifyHint')}</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700 sm:col-span-2" role="alert">{error}</p>}
    </form>
  );
}
