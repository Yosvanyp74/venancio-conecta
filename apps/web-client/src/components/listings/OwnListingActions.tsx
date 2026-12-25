'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { listingsApi } from '@/lib/api/listings';
import { notifyReason, notifySuccess } from '@/lib/notify';
import { canMarkSold, soldKind, type Listing } from '@/types';

interface Props {
  listing: Listing;
  onChange: (changes: Pick<Listing, 'status' | 'expiresAt'>) => void;
  onDeleted: () => void;
}

/** En un anuncio propio: editar, marcar como vendido (o reponerlo) y borrar. */
export function OwnListingActions({ listing, onChange, onDeleted }: Props) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      notifyReason(e);
    } finally {
      setBusy(false);
    }
  };

  const setStatus = (status: 'ACTIVE' | 'SOLD') => {
    if (status === 'SOLD' && !window.confirm(`${t('common.ownListing.markTitle')}\n\n${t('common.ownListing.markText')}`)) return;
    void run(async () => {
      const saved = await listingsApi.update(listing.id, { status });
      onChange({ status: saved.status, expiresAt: saved.expiresAt });
      if (status === 'ACTIVE') notifySuccess(t('common.ownListing.relisted'));
    });
  };

  const remove = () => {
    const text = [t('common.ownListing.deleteText'), listing.featuredUntil && t('common.ownListing.deleteFeatured')].filter(Boolean).join(' ');
    if (!window.confirm(`${t('common.ownListing.deleteTitle')}\n\n${text}`)) return;
    void run(async () => {
      await listingsApi.delete(listing.id);
      notifySuccess(t('common.ownListing.deleted'));
      onDeleted();
    });
  };

  return (
    <div className="space-y-2">
      {listing.status === 'PENDING_APPROVAL' && <p className="text-sm text-gray-600">{t('common.ownListing.pending')}</p>}
      {listing.status === 'REJECTED' && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <p className="font-medium">{t('common.ownListing.rejected')}</p>
          {listing.rejectionReason && (
            <p className="mt-1 whitespace-pre-line break-words">{t('common.ownListing.rejectedReason', { reason: listing.rejectionReason })}</p>
          )}
        </div>
      )}
      {listing.status !== 'SOLD' && (
        <Link href={`/listings/${listing.id}/edit`} className="btn-secondary w-full">
          <Pencil className="mr-1 h-4 w-4" /> {t('common.actions.edit')}
        </Link>
      )}
      {canMarkSold(listing) && (
        <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => setStatus('SOLD')}>
          <Check className="mr-1 h-4 w-4 flex-shrink-0" />
          {t(soldKind(listing) === 'rented' ? 'common.ownListing.markRented' : 'common.ownListing.markSold')}
        </button>
      )}
      {listing.status === 'SOLD' && (
        <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => setStatus('ACTIVE')}>
          <RotateCcw className="mr-1 h-4 w-4 flex-shrink-0" /> {t('common.ownListing.relist')}
        </button>
      )}
      <button type="button" className="btn-secondary w-full text-red-600" disabled={busy} onClick={remove}>
        <Trash2 className="mr-1 h-4 w-4" /> {t('common.actions.delete')}
      </button>
    </div>
  );
}
