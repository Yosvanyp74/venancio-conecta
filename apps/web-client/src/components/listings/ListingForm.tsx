'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, X, Upload } from 'lucide-react';
import { makeCreateListingSchema, type CreateListingFormData } from '@/lib/validations/listing.schema';
import { listingsApi } from '@/lib/api/listings';
import { settingsApi, DEFAULT_MAX_IMAGES } from '@/lib/api/settings';
import { categoriesApi, uploadsApi } from '@/lib/api/search';
import { useAuthStore } from '@/lib/store/authStore';
import { LISTING_TYPES, CONDITIONS } from '@/lib/utils/constants';
import { useTranslation } from 'react-i18next';
import { NeighborhoodSelect } from '@/components/common/NeighborhoodSelect';
import { AttributeFields, Chips } from '@/components/listings/AttributeFields';
import { useListingFields } from '@/lib/hooks/useListingFields';
import { childCategories, fieldLabel, groupedCategories, invalidField } from '@/types';
import type { Category, Listing, ListingAttributes } from '@/types';
import { notifySuccess } from '@/lib/notify';

/** Publicar un anuncio o, con `listing`, editarlo. */
export function ListingForm({ listing }: { listing?: Listing }) {
  const router = useRouter();
  const { t } = useTranslation();
  const createListingSchema = useMemo(() => makeCreateListingSchema(t), [t]);
  const { user, isInitialized } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<string[]>(() => listing?.images?.map((i) => i.url) ?? []);
  const [uploading, setUploading] = useState(false);
  const [maxImages, setMaxImages] = useState(DEFAULT_MAX_IMAGES);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    control,
    getValues,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateListingFormData>({
    resolver: zodResolver(createListingSchema),
    defaultValues: listing && {
      title: listing.title,
      description: listing.description,
      categoryId: listing.categoryId,
      type: LISTING_TYPES.find((lt) => lt.value === listing.type)?.value as CreateListingFormData['type'] | undefined,
      price: Number(listing.price),
      isNegotiable: listing.isNegotiable,
      condition: listing.condition ?? '',
      city: listing.city ?? '',
      neighborhood: listing.neighborhood ?? '',
    },
  });

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.push('/login');
      return;
    }
    // Si falla, se queda el valor por defecto; el backend valida igualmente.
    settingsApi.getPublic().then((s) => setMaxImages(s.maxImagesPerListing)).catch(() => {});
    categoriesApi
      .getAll()
      .then((res) => setCategories(res || []))
      .catch(() => setError(t('web.common.loadError')));
  }, [user, isInitialized, router, t]);

  const categoryId = watch('categoryId');
  const { own, isLoaded: fieldsLoaded, isError: fieldsFailed, refetch: reloadFields } = useListingFields(categoryId);
  const category = categories.find((c) => c.id === categoryId);
  const rootId = category?.parentId ?? category?.id;
  const subcategories = rootId ? childCategories(categories, rootId) : [];
  const [attributes, setAttributes] = useState<ListingAttributes>({ ...(listing?.attributes as ListingAttributes | null) });
  const [invalid, setInvalid] = useState<string>();
  // Otra categoría, otros datos.
  const clearAttributes = () => {
    setAttributes({});
    setInvalid(undefined);
  };
  // El selector no puede marcar la categoría del anuncio hasta tener la lista.
  useEffect(() => {
    if (categories.length > 0) setValue('categoryId', getValues('categoryId') ?? '');
  }, [categories, getValues, setValue]);
  // El tipo de anuncio, si no hay que preguntarlo.
  useEffect(() => {
    if (own.type) setValue('type', own.type, { shouldValidate: true });
  }, [categoryId, own.type, setValue]);

  // Se propone el barrio del perfil, sin pisar uno ya elegido.
  const myNeighborhood = user?.neighborhood;
  useEffect(() => {
    if (!listing && myNeighborhood && getValues('neighborhood') === undefined) setValue('neighborhood', myNeighborhood);
  }, [listing, myNeighborhood, getValues, setValue]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (images.length + files.length > maxImages) {
      setError(t('web.createListing.maxImagesError', { count: maxImages }));
      return;
    }

    setUploading(true);
    try {
      const filesArray = Array.from(files);
      const res = await uploadsApi.uploadImages(filesArray);
      setImages((prev) => [...prev, ...res.urls]);
    } catch {
      setError(t('web.createListing.uploadError'));
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: CreateListingFormData) => {
    if (!fieldsLoaded) {
      setError(t('common.fields.loadFailed'));
      return;
    }
    const wrong = invalidField(own.fields, attributes);
    setInvalid(wrong?.key);
    if (wrong) {
      setError(t('common.fields.missing', { field: fieldLabel(wrong, t) }));
      return;
    }
    setSubmitLoading(true);
    setError('');
    try {
      if (listing) {
        const saved = await listingsApi.update(listing.id, {
          ...data,
          condition: (own.condition && data.condition) || null,
          attributes,
          city: data.city?.trim() || null,
          neighborhood: data.neighborhood || null,
          imageUrls: images,
        });
        notifySuccess(t(saved.status === 'PENDING_APPROVAL' ? 'common.editListing.inReview' : 'common.editListing.saved'));
        router.push('/profile/listings');
        return;
      }
      const payload = {
        ...data,
        condition: (own.condition && data.condition) || undefined,
        attributes,
        city: data.city || undefined,
        neighborhood: data.neighborhood || undefined,
        imageUrls: images,
      };
      const created = await listingsApi.create(payload);
      if (created.status === 'PENDING_APPROVAL') notifySuccess(t('common.ownListing.pending'));
      router.push(`/listings/${created.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || t(listing ? 'common.editListing.failed' : 'web.createListing.createError'));
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900">{t(listing ? 'common.editListing.title' : 'web.createListing.title')}</h1>
      {!listing && <p className="mt-1 text-sm text-gray-500">{t('web.createListing.subtitle')}</p>}

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        {/* Images */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('web.createListing.images')} <span className="text-gray-400">{t('web.createListing.maxImages', { count: maxImages })}</span>
          </label>
          <div className="flex flex-wrap gap-3">
            {images.map((img, i) => (
              <div key={i} className="group relative h-24 w-24 overflow-hidden rounded-lg">
                <img src={img} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
                  aria-label={t('common.actions.delete')}
                  title={t('common.actions.delete')}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {images.length < maxImages && (
              <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-gray-400 hover:border-primary-400 hover:text-primary-500">
                {uploading ? (
                  <Upload className="h-6 w-6 animate-pulse" />
                ) : (
                  <ImagePlus className="h-6 w-6" />
                )}
                <span className="mt-1 text-xs">{uploading ? t('web.createListing.uploading') : t('web.createListing.add')}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium text-gray-700">
            {t('web.createListing.titleLabel')}
          </label>
          <input
            id="title"
            type="text"
            maxLength={120}
            {...register('title')}
            className="input-field"
            placeholder={t('web.createListing.titlePlaceholder')}
          />
          {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium text-gray-700">
            {t('web.createListing.descriptionLabel')}
          </label>
          <textarea
            id="description"
            rows={5}
            {...register('description')}
            className="input-field resize-none"
            placeholder={t('web.createListing.descriptionPlaceholder')}
          />
          {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Price */}
          <div>
            <label htmlFor="price" className="mb-1 block text-sm font-medium text-gray-700">
              {t('web.createListing.priceLabel')}
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              min={0}
              {...register('price', { setValueAs: (v) => (v === '' ? 0 : Number(v)) })}
              className="input-field"
              placeholder="0.00"
            />
            {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price.message}</p>}
          </div>

          {/* Category */}
          <div>
            <label htmlFor="categoryId" className="mb-1 block text-sm font-medium text-gray-700">
              {t('web.createListing.categoryLabel')}
            </label>
            <select id="categoryId" {...register('categoryId', { onChange: clearAttributes })} className="input-field">
              <option value="">{t('web.createListing.select')}</option>
              {groupedCategories(categories).map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.parentId ? `\u00a0\u00a0\u00a0${cat.name}` : cat.name}</option>
              ))}
            </select>
            {errors.categoryId && <p className="mt-1 text-xs text-red-500">{errors.categoryId.message}</p>}
          </div>

          {/* Type */}
          {!own.type && (
            <div>
              <label htmlFor="type" className="mb-1 block text-sm font-medium text-gray-700">
                {t('web.createListing.typeLabel')}
              </label>
              <select id="type" {...register('type')} className="input-field">
                <option value="">{t('web.createListing.select')}</option>
                {LISTING_TYPES.map((lt) => (
                  <option key={lt.value} value={lt.value}>{t(`web.enums.listingType.${lt.value}`)}</option>
                ))}
              </select>
              {errors.type && <p className="mt-1 text-xs text-red-500">{errors.type.message}</p>}
            </div>
          )}

          {/* Condition */}
          {own.condition && (
            <div>
              <label htmlFor="condition" className="mb-1 block text-sm font-medium text-gray-700">
                {t('web.createListing.conditionLabel')}
              </label>
              <select id="condition" {...register('condition')} className="input-field">
                <option value="">{t('web.createListing.select')}</option>
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>{t(`web.enums.condition.${c.value}`)}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Datos propios de la categoría */}
        {subcategories.length > 0 && (
          <div>
            <p className="mb-1 text-sm font-medium text-gray-700">{t('common.fields.subcategory')}</p>
            <Chips
              label={t('common.fields.subcategory')}
              options={subcategories.map((c) => ({ value: c.id, label: c.name }))}
              selected={[categoryId]}
              onPress={(id) => {
                if (id === categoryId) return;
                setValue('categoryId', id, { shouldValidate: true });
                clearAttributes();
              }}
            />
            {categoryId === rootId && <p className="mt-1 text-xs text-gray-500">{t('common.fields.subcategoryHint')}</p>}
          </div>
        )}
        {categoryId && fieldsFailed && !fieldsLoaded && (
          <button type="button" onClick={() => { void reloadFields(); }} className="text-left text-sm font-medium text-primary-600">
            {t('common.fields.loadFailed')} {t('mobile.common.retry')}
          </button>
        )}
        {own.fields.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AttributeFields
              fields={own.fields}
              values={attributes}
              invalid={invalid}
              onChange={(next) => {
                setAttributes(next);
                setInvalid(undefined);
              }}
            />
          </div>
        )}

        <Controller
          control={control}
          name="neighborhood"
          render={({ field }) => <NeighborhoodSelect variant="field" value={field.value} onChange={field.onChange} />}
        />

        {/* Location */}
        <div>
          <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">
            {t('web.createListing.locationLabel')}
          </label>
          <input
            id="city"
            type="text"
            {...register('city')}
            className="input-field"
            placeholder={t('web.createListing.locationPlaceholder')}
          />
        </div>

        {/* Negotiable */}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            {...register('isNegotiable')}
            className="h-4 w-4 rounded border-gray-300 text-primary-600"
          />
          <span className="text-sm text-gray-700">{t('web.createListing.negotiable')}</span>
        </label>

        {/* Submit */}
        <div className="flex gap-3">
          <button type="submit" disabled={submitLoading} className="btn-primary flex-1 py-2.5">
            {submitLoading ? t(listing ? 'common.status.saving' : 'web.createListing.publishing') : t(listing ? 'common.actions.save' : 'web.createListing.publish')}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary px-6">
            {t('common.actions.cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}
