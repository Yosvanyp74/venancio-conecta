'use client';
import { useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SafeImage } from './SafeImage';

export function ImageDialog({ images, title, initialIndex = 0, onClose }: { images: string[]; title: string; initialIndex?: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initialIndex);
  const { t } = useTranslation();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onClose={onClose} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }} aria-label={title} className="m-auto max-h-[95dvh] w-[min(96vw,70rem)] max-w-none overflow-hidden rounded-2xl border border-gray-200 bg-white p-0 backdrop:bg-gray-950/70">
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2"><p className="min-w-0 truncate text-sm font-semibold">{title}</p><button type="button" className="icon-button" onClick={() => ref.current?.close()} aria-label={t('web.visual.catalog.close')}><X className="h-5 w-5" /></button></div>
    <div className="relative flex max-h-[80dvh] items-center justify-center bg-gray-50"><SafeImage src={images[index]} alt={title} className="max-h-[80dvh] w-full object-contain" />{images.length > 1 && <><button type="button" className="icon-button absolute left-2 bg-white shadow-sm" onClick={() => setIndex((index + images.length - 1) % images.length)} aria-label={t('common.actions.previousImage')}><ChevronLeft className="h-5 w-5" /></button><button type="button" className="icon-button absolute right-2 bg-white shadow-sm" onClick={() => setIndex((index + 1) % images.length)} aria-label={t('common.actions.nextImage')}><ChevronRight className="h-5 w-5" /></button></>}</div>
    {images.length > 1 && <p className="py-3 text-center text-xs text-gray-600">{index + 1} / {images.length}</p>}
  </dialog>;
}
