'use client';

import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { uploadsApi } from '@/lib/api/merchant';
import { notifyError } from '@/lib/notify';

interface ImageUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  folder?: 'products' | 'businesses' | 'events' | 'banners';
}

export function ImageUploader({ value, onChange, max = 4, folder = 'products' }: ImageUploaderProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const room = Math.max(0, max - value.length);
      const urls = await Promise.all(Array.from(files).slice(0, room).map((file) => uploadsApi.image(file, folder)));
      onChange([...value, ...urls]);
    } catch (error) {
      notifyError('action', error);
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {value.map((url) => (
        <div key={url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(value.filter((u) => u !== url))}
            className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white"
            aria-label={t('common.actions.delete')}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
      {value.length < max && (
        <button
          type="button"
          disabled={uploading}
          onClick={() => input.current?.click()}
          className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-primary-400 hover:text-primary-600"
        >
          <ImagePlus className="h-5 w-5" />
          {uploading ? t('common.status.saving') : t('marketplace.merchant.products.addPhoto')}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
