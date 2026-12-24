'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { paymentsApi } from '@/lib/api/payments';
import { notifyReason } from '@/lib/notify';
import { formatPrice } from '@/lib/utils/format';
import type { HighlightOptions, Listing } from '@/types';

/** Precios para destacar un anuncio propio: se paga con Mercado Pago o, si no está conectado, se pide por correo. */
export function HighlightDialog({ listing, options, onClose }: { listing: Listing; options: Extract<HighlightOptions, { enabled: true }>; onClose: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const prices = options.prices.listing.filter((p) => p.price > 0);
  const [days, setDays] = useState(prices[0]?.days);
  const [opening, setOpening] = useState(false);

  const pay = async () => {
    setOpening(true);
    try {
      const { id } = await paymentsApi.highlight(listing.id, days);
      router.push(`/payments/${id}`);
    } catch (error) {
      notifyReason(error);
      setOpening(false);
    }
  };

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
          {prices.map((p) => (
            <li key={p.days}>
              <label className={`flex items-center gap-3 px-4 py-3 ${options.onlinePayment ? 'cursor-pointer' : ''}`}>
                {options.onlinePayment && <input type="radio" name="days" checked={days === p.days} onChange={() => setDays(p.days)} />}
                <span className="flex-1">{t('marketplace.ads.days', { count: p.days })}</span>
                <strong className="text-gray-900">{formatPrice(p.price)}</strong>
              </label>
            </li>
          ))}
        </ul>
        {options.onlinePayment ? (
          <>
            <button className="btn-primary mt-4 w-full" disabled={opening || !days} onClick={pay}>
              {t(opening ? 'marketplace.payments.opening' : 'marketplace.payments.continue')}
            </button>
            <p className="mt-2 text-xs text-gray-500">{t('marketplace.payments.methods')}</p>
          </>
        ) : (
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
        )}
      </div>
    </div>
  );
}
