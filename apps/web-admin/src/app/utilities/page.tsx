'use client';

import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import apiClient from '@/lib/api/client';
import { notifyError, notifyMessage, notifySuccess } from '@/lib/notify';
import { parseTimes } from '@/lib/times';
import { cn } from '@/lib/utils';
import type { AdminUtilities, BusRoute, Pharmacy, UsefulPhone } from '@/types';

type Tab = 'pharmacies' | 'buses' | 'phones';
type Fields = Record<string, string>;
type Editing =
  | { kind: 'pharmacies'; item?: Pharmacy }
  | { kind: 'duties' }
  | { kind: 'bus-routes'; item?: BusRoute }
  | { kind: 'phones'; item?: UsefulPhone };

const BUS_DAYS = ['weekdays', 'saturdays', 'sundays'] as const;
const orNull = (value?: string) => value?.trim() || null;

/** Valores del formulario a partir de lo que se edita. */
function initialFields(editing: Editing): Fields {
  switch (editing.kind) {
    case 'pharmacies':
      return { name: editing.item?.name ?? '', address: editing.item?.address ?? '', phone: editing.item?.phone ?? '' };
    case 'duties':
      return { pharmacyId: '', startsAt: '', endsAt: '', times: '1', everyDays: '7' };
    case 'bus-routes': {
      const r = editing.item;
      return {
        origin: r?.origin ?? '',
        destination: r?.destination ?? '',
        company: r?.company ?? '',
        phone: r?.phone ?? '',
        note: r?.note ?? '',
        weekdays: r?.weekdays.join(', ') ?? '',
        saturdays: r?.saturdays.join(', ') ?? '',
        sundays: r?.sundays.join(', ') ?? '',
      };
    }
    case 'phones':
      return {
        name: editing.item?.name ?? '',
        phone: editing.item?.phone ?? '',
        description: editing.item?.description ?? '',
        order: String(editing.item?.order ?? 0),
      };
  }
}

export default function UtilitiesPage() {
  const { t, i18n } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`common.admin.utilities.${key}`, options);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('pharmacies');
  const [chosenCity, setChosenCity] = useState('');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [fields, setFields] = useState<Fields>({});

  const cities = useQuery({
    queryKey: ['admin', 'cities'],
    queryFn: async () =>
      (await apiClient.get<{ id: string; name: string; state: string; isDefault: boolean }[]>('/cities/admin/all')).data,
  });
  const cityId = chosenCity || (cities.data?.find((c) => c.isDefault) ?? cities.data?.[0])?.id || '';

  const { data, isError, refetch } = useQuery({
    queryKey: ['admin', 'utilities', cityId],
    queryFn: async () => (await apiClient.get<AdminUtilities>(`/utilities/admin/${cityId}`)).data,
    enabled: !!cityId,
  });

  // Las guardias se escriben y se leen en la hora de la ciudad, no en la de quien usa el panel.
  const cityTime = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      timeZone: data?.timezone,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));

  const open = (next: Editing) => {
    setFields(initialFields(next));
    setEditing(next);
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'utilities', cityId] });

  const save = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const { kind } = editing!;
      const id = 'item' in editing! ? editing.item?.id : undefined;
      if (id) return apiClient.patch(`/utilities/${kind}/${id}`, body);
      return apiClient.post(`/utilities/${kind}`, kind === 'duties' ? body : { ...body, cityId });
    },
    onSuccess: () => {
      notifySuccess(tr('saved'));
      setEditing(null);
      refresh();
    },
    onError: (error) => notifyError('action', error),
  });

  const remove = useMutation({
    mutationFn: (path: string) => apiClient.delete(`/utilities/${path}`),
    onSuccess: refresh,
    onError: (error) => notifyError('action', error),
  });
  const confirmRemove = (path: string, name: string, key = 'deleteConfirm') => {
    if (window.confirm(tr(key, { name }))) remove.mutate(path);
  };

  const submit = () => {
    const f = fields;
    switch (editing!.kind) {
      case 'pharmacies':
        return save.mutate({ name: f.name.trim(), address: orNull(f.address), phone: orNull(f.phone) });
      case 'duties': {
        if (f.endsAt <= f.startsAt) return notifyMessage(tr('endBeforeStart'));
        const times = Number(f.times);
        return save.mutate({
          pharmacyId: f.pharmacyId,
          startsAt: f.startsAt,
          endsAt: f.endsAt,
          times,
          ...(times > 1 ? { everyDays: Number(f.everyDays) } : {}),
        });
      }
      case 'bus-routes': {
        const parsed: Record<string, string[]> = {};
        for (const day of BUS_DAYS) {
          const times = parseTimes(f[day]);
          if (!times) return notifyMessage(tr('badTimes', { day: tr(`days.${day}`) }));
          parsed[day] = times;
        }
        if (BUS_DAYS.every((day) => parsed[day].length === 0)) return notifyMessage(tr('noTimes'));
        return save.mutate({
          origin: f.origin.trim(),
          destination: f.destination.trim(),
          company: orNull(f.company),
          phone: orNull(f.phone),
          note: orNull(f.note),
          ...parsed,
        });
      }
      case 'phones':
        return save.mutate({ name: f.name.trim(), phone: f.phone.trim(), description: orNull(f.description), order: Number(f.order) });
    }
  };

  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="mb-1 block font-medium text-gray-700">{label}</span>
      <input className="input-field" value={fields[name] ?? ''} onChange={(e) => setFields((f) => ({ ...f, [name]: e.target.value }))} {...props} />
    </label>
  );
  const phoneProps = { type: 'tel', pattern: '[0-9 \\(\\)+\\-]{3,25}', placeholder: '(51) 0000-0000' };

  const row = (key: string, title: ReactNode, detail: ReactNode, onDelete: () => void, onEdit?: () => void) => (
    <li key={key} className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-gray-900">{title}</p>
        <div className="text-sm text-gray-500">{detail}</div>
      </div>
      {onEdit && (
        <button className="rounded p-1.5 text-gray-500 hover:bg-gray-100" onClick={onEdit} aria-label={t('common.actions.edit')}>
          <Pencil className="h-4 w-4" />
        </button>
      )}
      <button className="rounded p-1.5 text-red-600 hover:bg-red-50" onClick={onDelete} aria-label={t('common.actions.delete')}>
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );

  const section = (title: string, empty: string, items: ReactNode[], add: () => void, addLabel: string, disabled = false) => (
    <section className="rounded-lg bg-white shadow">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <button className="btn-primary" onClick={add} disabled={disabled}>
          <Plus className="mr-1 h-4 w-4" /> {addLabel}
        </button>
      </div>
      {items.length > 0 ? <ul className="divide-y divide-gray-100">{items}</ul> : <p className="px-4 py-8 text-center text-sm text-gray-500">{empty}</p>}
    </section>
  );

  const lastDuty = data?.duties.reduce((max, d) => (d.endsAt > max ? d.endsAt : max), '');

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('navigation.adminNav.utilities')}</h1>
            <p className="text-sm text-gray-500">{tr('subtitle')}</p>
          </div>
          {(cities.data?.length ?? 0) > 1 && (
            <select className="input-field w-auto" value={cityId} onChange={(e) => setChosenCity(e.target.value)} aria-label={t('navigation.adminNav.cities')}>
              {cities.data!.map((c) => (
                <option key={c.id} value={c.id}>{c.name} / {c.state}</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex gap-2" role="tablist">
          {(['pharmacies', 'buses', 'phones'] as const).map((key) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn('rounded-lg px-4 py-2 text-sm font-medium', tab === key ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50')}
            >
              {tr(`tabs.${key}`)}
            </button>
          ))}
        </div>

        {isError || cities.isError ? (
          <div className="card text-center text-sm text-gray-600">
            {t('web.admin.errors.load')}{' '}
            <button className="underline" onClick={() => (cities.isError ? cities.refetch() : refetch())}>{t('web.common.retry')}</button>
          </div>
        ) : !data ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : tab === 'pharmacies' ? (
          <>
            <p className={cn('rounded-lg px-4 py-3 text-sm', lastDuty ? 'bg-primary-50 text-primary-800' : 'bg-accent-50 text-accent-800')}>
              {lastDuty ? tr('coveredUntil', { date: cityTime(lastDuty) }) : tr('noDuties')}
            </p>
            {section(
              tr('duties'),
              tr('noDuties'),
              data.duties.map((d) =>
                row(d.id, d.pharmacy.name, `${cityTime(d.startsAt)} → ${cityTime(d.endsAt)}`, () => confirmRemove(`duties/${d.id}`, d.pharmacy.name)),
              ),
              () => open({ kind: 'duties' }),
              tr('newDuty'),
              data.pharmacies.length === 0,
            )}
            {section(
              tr('pharmacies'),
              tr('noPharmacies'),
              data.pharmacies.map((p) =>
                row(
                  p.id,
                  p.name,
                  [p.address, p.phone].filter(Boolean).join(' · '),
                  () => confirmRemove(`pharmacies/${p.id}`, p.name, 'deletePharmacyConfirm'),
                  () => open({ kind: 'pharmacies', item: p }),
                ),
              ),
              () => open({ kind: 'pharmacies' }),
              tr('newPharmacy'),
            )}
          </>
        ) : tab === 'buses' ? (
          section(
            tr('tabs.buses'),
            tr('noRoutes'),
            data.busRoutes.map((r) =>
              row(
                r.id,
                `${r.origin} → ${r.destination}`,
                <>
                  {r.company && <p>{r.company}</p>}
                  {BUS_DAYS.map((day) => <p key={day}>{tr(`days.${day}`)}: {r[day].join(', ') || '—'}</p>)}
                </>,
                () => confirmRemove(`bus-routes/${r.id}`, `${r.origin} → ${r.destination}`),
                () => open({ kind: 'bus-routes', item: r }),
              ),
            ),
            () => open({ kind: 'bus-routes' }),
            tr('newRoute'),
          )
        ) : (
          <>
            <p className="rounded-lg bg-primary-50 px-4 py-3 text-sm text-primary-800">{tr('nationalHint')}</p>
            {section(
              tr('tabs.phones'),
              tr('noPhones'),
              data.phones.map((p) =>
                row(
                  p.id,
                  p.name,
                  [p.phone, p.description].filter(Boolean).join(' · '),
                  () => confirmRemove(`phones/${p.id}`, p.name),
                  () => open({ kind: 'phones', item: p }),
                ),
              ),
              () => open({ kind: 'phones' }),
              tr('newPhone'),
            )}
          </>
        )}

        {editing && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
            <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-semibold">{tr(`form.${editing.kind}`)}</h2>
                <button onClick={() => setEditing(null)} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label={t('common.actions.close')}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                className="max-h-[75vh] space-y-4 overflow-y-auto px-6 py-4 text-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                {editing.kind === 'pharmacies' && (
                  <>
                    {input('name', tr('name'), { required: true, maxLength: 120 })}
                    {input('address', tr('address'), { maxLength: 200 })}
                    {input('phone', tr('phone'), phoneProps)}
                  </>
                )}
                {editing.kind === 'duties' && (
                  <>
                    <label className="block">
                      <span className="mb-1 block font-medium text-gray-700">{tr('pharmacy')}</span>
                      <select className="input-field" required value={fields.pharmacyId} onChange={(e) => setFields((f) => ({ ...f, pharmacyId: e.target.value }))}>
                        <option value="" />
                        {data!.pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {input('startsAt', tr('startsAt'), { type: 'datetime-local', required: true })}
                      {input('endsAt', tr('endsAt'), { type: 'datetime-local', required: true })}
                      {input('times', tr('times'), { type: 'number', min: 1, max: 60, required: true })}
                      {Number(fields.times) > 1 && input('everyDays', tr('everyDays'), { type: 'number', min: 1, max: 90, required: true })}
                    </div>
                    <p className="text-xs text-gray-500">{tr('repeatHint')}</p>
                  </>
                )}
                {editing.kind === 'bus-routes' && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {input('origin', tr('origin'), { required: true, maxLength: 80 })}
                      {input('destination', tr('destination'), { required: true, maxLength: 80 })}
                      {input('company', tr('company'), { maxLength: 80 })}
                      {input('phone', tr('phone'), phoneProps)}
                    </div>
                    {BUS_DAYS.map((day) => (
                      <label key={day} className="block">
                        <span className="mb-1 block font-medium text-gray-700">{tr(`days.${day}`)}</span>
                        <textarea
                          className="input-field font-mono"
                          rows={2}
                          placeholder="07:00, 12:15, 18:30"
                          value={fields[day]}
                          onChange={(e) => setFields((f) => ({ ...f, [day]: e.target.value }))}
                        />
                      </label>
                    ))}
                    <p className="text-xs text-gray-500">{tr('timesHint')}</p>
                    {input('note', tr('note'), { maxLength: 300 })}
                  </>
                )}
                {editing.kind === 'phones' && (
                  <>
                    {input('name', tr('name'), { required: true, maxLength: 120 })}
                    {input('phone', tr('phone'), { ...phoneProps, required: true })}
                    {input('description', tr('description'), { maxLength: 200 })}
                    {input('order', tr('order'), { type: 'number', min: 0, max: 999 })}
                  </>
                )}
                <div className="flex justify-end gap-2">
                  <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>{t('common.actions.cancel')}</button>
                  <button type="submit" className="btn-primary" disabled={save.isPending}>{t('common.actions.save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
