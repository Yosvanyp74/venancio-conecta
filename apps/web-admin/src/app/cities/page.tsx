'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPinned, Pencil, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import apiClient from '@/lib/api/client';
import { notifyError, notifySuccess } from '@/lib/notify';
import { cn } from '@/lib/utils';
import { CityHeroEditor } from '@/components/cities/CityHeroEditor';
import type { CityHeroConfig } from '@/types';

interface City extends CityHeroConfig {
  id: string;
  name: string;
  slug: string;
  state: string;
  country: string;
  timezone: string;
  latitude?: number | null;
  longitude?: number | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  contactEmail?: string | null;
  neighborhoods: string[];
  isActive: boolean;
  isDefault: boolean;
  hasMarketplace: boolean;
  hasListings: boolean;
  hasJobs: boolean;
  hasEvents: boolean;
  hasCoupons: boolean;
  _count?: { users: number; businesses: number; listings: number; events: number };
}

const BRAZIL_TIMEZONES = ['America/Sao_Paulo', 'America/Manaus', 'America/Rio_Branco', 'America/Noronha', 'America/Cuiaba', 'America/Fortaleza', 'America/Bahia', 'America/Belem'];
const FEATURES = ['hasMarketplace', 'hasListings', 'hasJobs', 'hasEvents', 'hasCoupons'] as const;
type FormState = Omit<City, 'id' | '_count' | 'latitude' | 'longitude' | 'neighborhoods'> & { neighborhoods: string; latitude: string; longitude: string };

const emptyForm: FormState = {
  heroDesktopZoom: 100, heroMobileZoom: 100,
  heroImage: null, heroDesktopX: 50, heroDesktopY: 50, heroMobileX: 50, heroMobileY: 50,
  name: '',
  slug: '',
  state: 'RS',
  country: 'BR',
  timezone: 'America/Sao_Paulo',
  latitude: '',
  longitude: '',
  primaryColor: '',
  accentColor: '',
  contactEmail: '',
  neighborhoods: '',
  isActive: true,
  isDefault: false,
  hasMarketplace: true,
  hasListings: true,
  hasJobs: true,
  hasEvents: true,
  hasCoupons: true,
};

const slugify = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export default function CitiesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<City | 'new' | null>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'cities'],
    queryFn: async () => (await apiClient.get<City[]>('/cities/admin/all')).data,
  });

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        ...form,
        latitude: form.latitude === '' ? undefined : Number(form.latitude),
        longitude: form.longitude === '' ? undefined : Number(form.longitude),
        primaryColor: form.primaryColor || undefined,
        accentColor: form.accentColor || undefined,
        contactEmail: form.contactEmail || undefined,
        neighborhoods: form.neighborhoods.split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean),
      };
      if (editing && editing !== 'new') return apiClient.patch(`/cities/${editing.id}`, body);
      return apiClient.post('/cities', body);
    },
    onSuccess: () => {
      notifySuccess(t('marketplace.admin.cities.saved'));
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'cities'] });
    },
    onError: (error) => notifyError('action', error),
  });

  const open = (city: City | 'new') => {
    setEditing(city);
    setForm(
      city === 'new'
        ? emptyForm
        : {
            // Solo los campos del DTO: el backend rechaza propiedades extra (forbidNonWhitelisted)
            heroDesktopZoom: city.heroDesktopZoom ?? 100, heroMobileZoom: city.heroMobileZoom ?? 100,
            heroImage: city.heroImage ?? null,
            heroDesktopX: city.heroDesktopX ?? 50, heroDesktopY: city.heroDesktopY ?? 50,
            heroMobileX: city.heroMobileX ?? 50, heroMobileY: city.heroMobileY ?? 50,
            name: city.name,
            slug: city.slug,
            state: city.state,
            country: city.country,
            timezone: city.timezone ?? 'America/Sao_Paulo',
            isActive: city.isActive,
            isDefault: city.isDefault,
            hasMarketplace: city.hasMarketplace,
            hasListings: city.hasListings,
            hasJobs: city.hasJobs,
            hasEvents: city.hasEvents,
            hasCoupons: city.hasCoupons,
            latitude: city.latitude != null ? String(city.latitude) : '',
            longitude: city.longitude != null ? String(city.longitude) : '',
            primaryColor: city.primaryColor ?? '',
            accentColor: city.accentColor ?? '',
            contactEmail: city.contactEmail ?? '',
            neighborhoods: (city.neighborhoods ?? []).join('\n'),
          },
    );
  };
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('navigation.adminNav.cities')}</h1>
            <p className="text-sm text-gray-500">{t('marketplace.admin.cities.subtitle')}</p>
          </div>
          <button className="btn-primary" onClick={() => open('new')}>
            <Plus className="mr-1 h-4 w-4" /> {t('marketplace.admin.cities.new')}
          </button>
        </div>

        {isLoading ? (
          <LoadingSpinner size="lg" className="py-20" />
        ) : isError ? (
          <div className="card text-center text-sm text-gray-600">
            {t('web.admin.errors.load')}{' '}
            <button className="underline" onClick={() => refetch()}>
              {t('web.common.retry')}
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data!.map((city) => (
              <div key={city.id} className={cn('card space-y-3', !city.isActive && 'opacity-60')}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <MapPinned className="h-5 w-5 text-primary-600" />
                    <div>
                      <p className="font-semibold text-gray-900">
                        {city.name} <span className="text-sm font-normal text-gray-500">/ {city.state}</span>
                      </p>
                      <p className="font-mono text-xs text-gray-500">{city.slug}</p>
                    </div>
                  </div>
                  <button className="rounded p-1.5 text-gray-500 hover:bg-gray-100" onClick={() => open(city)} aria-label={t('common.actions.edit')}>
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 text-xs">
                  {city.isDefault && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-accent-800">{t('marketplace.admin.cities.default')}</span>}
                  {!city.isActive && <span className="rounded-full bg-gray-100 px-2 py-0.5">{t('marketplace.admin.cities.inactive')}</span>}
                  {FEATURES.filter((f) => city[f]).map((f) => (
                    <span key={f} className="rounded-full bg-primary-50 px-2 py-0.5 text-primary-700">
                      {t(`marketplace.admin.cities.features.${f}`)}
                    </span>
                  ))}
                </div>
                {city._count && (
                  <p className="text-xs text-gray-500">
                    {t('marketplace.admin.cities.counts', {
                      users: city._count.users,
                      businesses: city._count.businesses,
                      listings: city._count.listings,
                      events: city._count.events,
                    })}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {editing !== null && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
            <div role="dialog" aria-modal="true" className="w-full max-w-2xl rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-semibold">{editing === 'new' ? t('marketplace.admin.cities.new') : t('marketplace.admin.cities.edit')}</h2>
                <button onClick={() => setEditing(null)} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label={t('common.actions.close')}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                className="grid max-h-[70vh] gap-4 overflow-y-auto px-6 py-4 text-sm sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!uploading) save.mutate();
                }}
              >
                <label>
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.name')}</span>
                  <input
                    className="input-field"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((f) => ({ ...f, name, slug: editing === 'new' ? slugify(name) : f.slug }));
                    }}
                  />
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">Slug (X-City)</span>
                  <input className="input-field font-mono" required pattern="[a-z0-9\-]{2,80}" value={form.slug} onChange={(e) => set('slug', e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.state')}</span>
                  <input className="input-field" required maxLength={2} value={form.state} onChange={(e) => set('state', e.target.value.toUpperCase())} />
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.contactEmail')}</span>
                  <input className="input-field" type="email" value={form.contactEmail ?? ''} onChange={(e) => set('contactEmail', e.target.value)} />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.timezone')}</span>
                  <input className="input-field font-mono" list="city-timezones" value={form.timezone} onChange={(e) => set('timezone', e.target.value)} required />
                  <datalist id="city-timezones">
                    {BRAZIL_TIMEZONES.map((tz) => <option key={tz} value={tz} />)}
                  </datalist>
                  <span className="mt-1 block text-xs text-gray-500">{t('marketplace.admin.cities.timezoneHint')}</span>
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">Latitude</span>
                  <input className="input-field" type="number" step="any" value={form.latitude} onChange={(e) => set('latitude', e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">Longitude</span>
                  <input className="input-field" type="number" step="any" value={form.longitude} onChange={(e) => set('longitude', e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.primaryColor')}</span>
                  <input className="input-field font-mono" pattern="#[0-9A-Fa-f]{6}" placeholder="#2F7D4F" value={form.primaryColor ?? ''} onChange={(e) => set('primaryColor', e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.accentColor')}</span>
                  <input className="input-field font-mono" pattern="#[0-9A-Fa-f]{6}" placeholder="#E0A23B" value={form.accentColor ?? ''} onChange={(e) => set('accentColor', e.target.value)} />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-1 block font-medium text-gray-700">{t('marketplace.admin.cities.neighborhoods')}</span>
                  <textarea className="input-field" rows={5} value={form.neighborhoods} onChange={(e) => set('neighborhoods', e.target.value)} />
                  <span className="mt-1 block text-xs text-gray-500">{t('marketplace.admin.cities.neighborhoodsHint')}</span>
                </label>
                <CityHeroEditor city={form} name={form.name} onChange={patch => setForm(f => ({ ...f, ...patch }))} onUploading={setUploading} />
                <fieldset className="space-y-2 sm:col-span-2">
                  <legend className="mb-1 font-medium text-gray-700">{t('marketplace.admin.cities.featuresTitle')}</legend>
                  <div className="flex flex-wrap gap-4">
                    {FEATURES.map((f) => (
                      <label key={f} className="flex items-center gap-2">
                        <input type="checkbox" checked={form[f]} onChange={(e) => set(f, e.target.checked)} />
                        {t(`marketplace.admin.cities.features.${f}`)}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-wrap gap-4 sm:col-span-2">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
                    {t('marketplace.admin.cities.active')}
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={form.isDefault} onChange={(e) => set('isDefault', e.target.checked)} />
                    {t('marketplace.admin.cities.default')}
                  </label>
                </div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                    {t('common.actions.cancel')}
                  </button>
                  <button type="submit" className="btn-primary" disabled={save.isPending || uploading}>
                    {t('common.actions.save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
