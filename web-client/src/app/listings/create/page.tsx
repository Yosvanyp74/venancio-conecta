'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, X, Upload } from 'lucide-react';
import { createListingSchema, type CreateListingFormData } from '@/lib/validations/listing.schema';
import { listingsApi } from '@/lib/api/listings';
import { categoriesApi, uploadsApi } from '@/lib/api/search';
import { useAuthStore } from '@/lib/store/authStore';
import { LISTING_TYPES, CONDITIONS } from '@/lib/utils/constants';
import type { Category } from '@/types';

export default function CreateListingPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateListingFormData>({
    resolver: zodResolver(createListingSchema),
  });

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    categoriesApi.getAll().then((res) => setCategories(res || [])).catch(() => {});
  }, [user, router]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (images.length + files.length > 10) {
      setError('Máximo 10 imágenes');
      return;
    }

    setUploading(true);
    try {
      const filesArray = Array.from(files);
      const res = await uploadsApi.uploadImages(filesArray);
      setImages((prev) => [...prev, ...res.urls]);
    } catch {
      setError('Error al subir imágenes');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: CreateListingFormData) => {
    setSubmitLoading(true);
    setError('');
    try {
      const payload = {
        ...data,
        price: data.price ? Number(data.price) : 0,
        images,
      };
      const listing = await listingsApi.create(payload);
      router.push(`/listings/${listing.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear la publicación');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900">Nueva Publicación</h1>
      <p className="mt-1 text-sm text-gray-500">
        Completa los detalles de lo que quieres publicar
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        {/* Images */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Imágenes <span className="text-gray-400">(máximo 10)</span>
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
            {images.length < 10 && (
              <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-gray-400 hover:border-primary-400 hover:text-primary-500">
                {uploading ? (
                  <Upload className="h-6 w-6 animate-pulse" />
                ) : (
                  <ImagePlus className="h-6 w-6" />
                )}
                <span className="mt-1 text-xs">{uploading ? 'Subiendo...' : 'Agregar'}</span>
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
            Título *
          </label>
          <input
            id="title"
            type="text"
            {...register('title')}
            className="input-field"
            placeholder="¿Qué estás vendiendo?"
          />
          {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium text-gray-700">
            Descripción *
          </label>
          <textarea
            id="description"
            rows={5}
            {...register('description')}
            className="input-field resize-none"
            placeholder="Describe tu producto o servicio con detalle..."
          />
          {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Price */}
          <div>
            <label htmlFor="price" className="mb-1 block text-sm font-medium text-gray-700">
              Precio (RD$)
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              {...register('price')}
              className="input-field"
              placeholder="0.00"
            />
            {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price.message}</p>}
          </div>

          {/* Category */}
          <div>
            <label htmlFor="categoryId" className="mb-1 block text-sm font-medium text-gray-700">
              Categoría *
            </label>
            <select id="categoryId" {...register('categoryId')} className="input-field">
              <option value="">Seleccionar...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            {errors.categoryId && <p className="mt-1 text-xs text-red-500">{errors.categoryId.message}</p>}
          </div>

          {/* Type */}
          <div>
            <label htmlFor="type" className="mb-1 block text-sm font-medium text-gray-700">
              Tipo *
            </label>
            <select id="type" {...register('type')} className="input-field">
              <option value="">Seleccionar...</option>
              {LISTING_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            {errors.type && <p className="mt-1 text-xs text-red-500">{errors.type.message}</p>}
          </div>

          {/* Condition */}
          <div>
            <label htmlFor="condition" className="mb-1 block text-sm font-medium text-gray-700">
              Condición
            </label>
            <select id="condition" {...register('condition')} className="input-field">
              <option value="">Seleccionar...</option>
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Location */}
        <div>
          <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">
            Ubicación
          </label>
          <input
            id="city"
            type="text"
            {...register('city')}
            className="input-field"
            placeholder="Ciudad, sector..."
          />
        </div>

        {/* Negotiable */}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            {...register('isNegotiable')}
            className="h-4 w-4 rounded border-gray-300 text-primary-600"
          />
          <span className="text-sm text-gray-700">Precio negociable</span>
        </label>

        {/* Submit */}
        <div className="flex gap-3">
          <button type="submit" disabled={submitLoading} className="btn-primary flex-1 py-2.5">
            {submitLoading ? 'Publicando...' : 'Publicar'}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary px-6">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
