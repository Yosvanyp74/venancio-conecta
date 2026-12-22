'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigation, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { businessesApi } from '@/lib/api/businesses';
import { categoriesApi } from '@/lib/api/search';
import { useAuthStore } from '@/lib/store/authStore';
import { slugify } from '@/lib/utils/format';
import { cn } from '@/lib/utils';
import { groupedCategories } from '@/types';
import type { Category } from '@/types';
import { brand } from '../../../../../../packages/brand/tokens';

const BUSINESS_TYPES = [
  'RESTAURANT', 'RETAIL', 'SERVICE', 'PROFESSIONAL', 'ENTERTAINMENT', 'HEALTH', 'EDUCATION', 'OTHER',
] as const;
const MAX_CATEGORIES = 3;

// Los textos del formulario se comparten con la app móvil (namespace `mobile`).
const makeSchema = (t: (key: string) => string) =>
  z.object({
    name: z.string().trim().min(2, t('mobile.createBusiness.validation.name')),
    description: z.string().optional(),
    phone: z.string().trim().min(6, t('mobile.createBusiness.validation.phone')),
    whatsapp: z.string().optional(),
    email: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\S+@\S+\.\S+$/.test(v), t('mobile.createBusiness.validation.email')),
    address: z.string().trim().min(3, t('mobile.createBusiness.validation.address')),
    city: z.string().trim().min(2, t('mobile.createBusiness.validation.city')),
    state: z.string().trim().min(2, t('mobile.createBusiness.validation.state')),
  });

type FormData = z.infer<ReturnType<typeof makeSchema>>;

export default function CreateBusinessPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const schema = useMemo(() => makeSchema(t), [t]);
  const { user, isInitialized } = useAuthStore();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [businessType, setBusinessType] = useState<(typeof BUSINESS_TYPES)[number]>('RETAIL');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number }>(brand.defaultCoords);
  const [locationShared, setLocationShared] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { city: brand.defaultCity, state: brand.defaultState },
  });

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.push('/login');
      return;
    }
    categoriesApi.getAll().then((res) => setCategories(res || [])).catch(() => {});
  }, [user, isInitialized, router]);

  const toggleCategory = (id: string) =>
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : prev.length < MAX_CATEGORIES ? [...prev, id] : prev,
    );

  const shareLocation = () => {
    if (!navigator.geolocation) {
      setLocationDenied(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocationShared(true);
        setLocationDenied(false);
      },
      () => {
        setLocationShared(false);
        setLocationDenied(true);
      },
    );
  };

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    setError('');
    try {
      await businessesApi.create({
        name: data.name,
        // El sufijo evita choques de slug entre negocios con el mismo nombre.
        slug: `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}`,
        description: data.description || undefined,
        businessType,
        phone: data.phone,
        whatsapp: data.whatsapp || undefined,
        email: data.email || undefined,
        address: data.address,
        city: data.city,
        state: data.state,
        latitude: coords.latitude,
        longitude: coords.longitude,
        categoryIds: categoryIds.length ? categoryIds : undefined,
      });
      setDone(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      const detail = Array.isArray(msg) ? msg.join(', ') : (msg ?? '');
      setError(t('mobile.createBusiness.failed', { detail }));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <CheckCircle className="mx-auto h-12 w-12 text-primary-600" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">{t('mobile.createBusiness.successTitle')}</h1>
        <p className="mt-2 text-gray-600">{t('mobile.createBusiness.successMessage')}</p>
        <button onClick={() => router.push('/businesses')} className="btn-primary mt-6">
          {t('web.createBusiness.viewDirectory')}
        </button>
      </div>
    );
  }

  const label = 'mb-1 block text-sm font-medium text-gray-700';
  const fieldError = (msg?: string) => (msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900">{t('mobile.createBusiness.title')}</h1>
      <p className="mt-1 text-sm text-gray-500">{t('mobile.createBusiness.intro')}</p>

      {error && <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        <div>
          <label htmlFor="name" className={label}>{t('mobile.createBusiness.name')}</label>
          <input id="name" {...register('name')} maxLength={100} className="input-field" placeholder={t('mobile.createBusiness.namePlaceholder')} />
          {fieldError(errors.name?.message)}
        </div>

        <div>
          <span className={label}>{t('mobile.createBusiness.type')}</span>
          <div className="flex flex-wrap gap-2">
            {BUSINESS_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setBusinessType(type)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm transition',
                  businessType === type
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-gray-300 bg-white text-gray-600 hover:border-primary-400',
                )}
              >
                {t(`mobile.enums.businessType.${type}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="description" className={label}>{t('mobile.createBusiness.description')}</label>
          <textarea id="description" {...register('description')} rows={4} maxLength={2000} className="input-field" placeholder={t('mobile.createBusiness.descriptionPlaceholder')} />
        </div>

        {categories.length > 0 && (
          <div>
            <span className={label}>{t('mobile.createBusiness.categories')}</span>
            <div className="flex flex-wrap gap-2">
              {groupedCategories(categories).map((c) => {
                const active = categoryIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCategory(c.id)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-sm transition',
                      active
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-gray-300 bg-white text-gray-600 hover:border-primary-400',
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-lg font-semibold text-gray-900">{t('mobile.createBusiness.contact')}</legend>
          <div>
            <label htmlFor="phone" className={label}>{t('mobile.createBusiness.phone')}</label>
            <input id="phone" type="tel" {...register('phone')} className="input-field" />
            {fieldError(errors.phone?.message)}
          </div>
          <div>
            <label htmlFor="whatsapp" className={label}>{t('mobile.createBusiness.whatsapp')}</label>
            <input id="whatsapp" type="tel" {...register('whatsapp')} className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="email" className={label}>{t('mobile.createBusiness.emailLabel')}</label>
            <input id="email" type="email" {...register('email')} className="input-field" />
            {fieldError(errors.email?.message)}
          </div>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-lg font-semibold text-gray-900">{t('mobile.createBusiness.location')}</legend>
          <div className="sm:col-span-3">
            <label htmlFor="address" className={label}>{t('mobile.createBusiness.address')}</label>
            <input id="address" {...register('address')} className="input-field" placeholder={t('mobile.createBusiness.addressPlaceholder')} />
            {fieldError(errors.address?.message)}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="city" className={label}>{t('mobile.createBusiness.city')}</label>
            <input id="city" {...register('city')} className="input-field" />
            {fieldError(errors.city?.message)}
          </div>
          <div>
            <label htmlFor="state" className={label}>{t('mobile.createBusiness.state')}</label>
            <input id="state" {...register('state')} maxLength={2} className="input-field uppercase" />
            {fieldError(errors.state?.message)}
          </div>
          <div className="sm:col-span-3">
            <button type="button" onClick={shareLocation} className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700">
              {locationShared ? <CheckCircle className="h-4 w-4 text-green-600" /> : <Navigation className="h-4 w-4" />}
              {locationShared ? t('mobile.createBusiness.locationSaved') : t('mobile.createBusiness.useMyLocation')}
            </button>
            {locationDenied && <p className="mt-1 text-xs text-gray-500">{t('mobile.createBusiness.locationDenied')}</p>}
          </div>
        </fieldset>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
          {submitting ? t('web.createListing.publishing') : t('mobile.createBusiness.submit')}
        </button>
      </form>
    </div>
  );
}
