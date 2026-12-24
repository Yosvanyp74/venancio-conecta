'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/lib/utils/format';
import type { HighlightOptions, Listing } from '@/types';

/** Precios para destacar un anuncio propio y a quién pedirlo: aún no hay cobro automático. */
export function HighlightDialog({ listing, options, onClose }: { listing: Listing; options: Extract<HighlightOptions, { enabled: true }>; onClose: () => void }) {
  const { t } = useTranslation();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const title = t('marketplace.ads.highlightTitle');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-xl bg-white p-6 text-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label={t('common.actions.close')} autoFocus>
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 font-medium text-gray-900">{listing.title}</p>
        <p className="mt-2 text-gray-600">{t('marketplace.ads.highlightText')}</p>
        <ul className="mt-4 divide-y divide-gray-100 rounded-lg border border-gray-200">
          {options.prices.listing.map((p) => (
            <li key={p.days} className="flex justify-between px-4 py-3">
              <span>{t('marketplace.ads.days', { count: p.days })}</span>
              <strong className="text-gray-900">{formatPrice(p.price)}</strong>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-gray-600">
          {options.contactEmail ? (
            <>
              {t('marketplace.ads.contact')}{' '}
              <a
                className="font-medium text-primary-700 underline"
                href={`mailto:${options.contactEmail}?subject=${encodeURIComponent(t('marketplace.ads.contactSubject', { name: listing.title }))}`}
              >
                {options.contactEmail}
              </a>
            </>
          ) : (
            t('marketplace.ads.noContact')
          )}
        </p>
      </div>
    </div>
  );
}
