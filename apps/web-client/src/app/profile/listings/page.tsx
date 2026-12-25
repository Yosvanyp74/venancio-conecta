'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { usersApi } from '@/lib/api/users';
import { useAuthStore } from '@/lib/store/authStore';
import { HighlightDialog } from '@/components/ads/HighlightDialog';
import { ListingCard } from '@/components/listings/ListingCard';
import { OwnListingActions } from '@/components/listings/OwnListingActions';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { adsApi } from '@/lib/api/ads';
import { formatDate } from '@/lib/utils/format';
import { listingsApi } from '@/lib/api/listings';
import { listingExpiry, type Listing } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function MyListingsPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [renewing, setRenewing] = useState<string | null>(null);
  const { t } = useTranslation();
  // Apagado no hay ni botón: si falla la consulta, tampoco.
  const { data: options } = useQuery({ queryKey: ['ads', 'options', user?.id], queryFn: adsApi.highlightOptions, enabled: !!user });
  const [highlighting, setHighlighting] = useState<Listing | null>(null);

  const renew = async (id: string) => {
    setRenewing(id);
    try {
      const { expiresAt } = await listingsApi.renew(id);
      setListings((prev) => prev.map((l) => (l.id === id ? { ...l, expiresAt } : l)));
    } catch (e) {
      notifyError('action', e);
    } finally {
      setRenewing(null);
    }
  };

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) { router.push('/login'); return; }
    usersApi
      .getMyListings()
      .then((res) => setListings(res.data || res || []))
      .catch((e) => notifyError('load', e))
      .finally(() => setLoading(false));
  }, [user, isInitialized, router]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/profile')}
            className="text-gray-500 hover:text-gray-700"
            aria-label={t('common.actions.back')}
            title={t('common.actions.back')}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{t('users.myListingsTitle')}</h1>
        </div>
        <Link href="/listings/create" className="btn-primary">
          <Plus className="mr-1 h-4 w-4" /> {t('users.newListing')}
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : listings.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((listing) => {
            const { state, days } = listingExpiry(listing);
            return (
              <div key={listing.id} className="space-y-2">
                <ListingCard listing={listing} />
                {listing.status !== 'ACTIVE' && listing.status !== 'SOLD' && (
                  <p className="text-sm font-medium text-gray-600">{t(`mobile.enums.listingStatus.${listing.status}`)}</p>
                )}
                <OwnListingActions
                  listing={listing}
                  onChange={(changes) => setListings((prev) => prev.map((l) => (l.id === listing.id ? { ...l, ...changes } : l)))}
                  onDeleted={() => setListings((prev) => prev.filter((l) => l.id !== listing.id))}
                />
                {state !== 'ok' && (
                  <div className="rounded-lg bg-accent-50 p-3 text-sm text-accent-900">
                    <p>{state === 'expired' ? t('web.expiry.expired') : t('web.expiry.left', { count: days })}</p>
                    <button className="btn-primary mt-2 w-full" disabled={renewing === listing.id} onClick={() => renew(listing.id)}>
                      {t('web.expiry.renew')}
                    </button>
                  </div>
                )}
                {options?.enabled && listing.status === 'ACTIVE' && state !== 'expired' && (
                  <div className="text-sm">
                    {listing.featuredUntil && <p className="mb-1 text-primary-800">{t('marketplace.ads.until', { date: formatDate(listing.featuredUntil) })}</p>}
                    <button className="btn-secondary w-full" onClick={() => setHighlighting(listing)}>
                      {t(`marketplace.ads.${listing.featuredUntil ? 'extendAction' : 'highlightAction'}`)}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8 text-gray-400" />}
          title={t('users.noListingsTitle')}
          description={t('users.noListingsDescription')}
          actionLabel={t('users.publishNow')}
          onAction={() => router.push('/listings/create')}
        />
      )}

      {highlighting && options?.enabled && <HighlightDialog listing={highlighting} options={options} onClose={() => setHighlighting(null)} />}
    </div>
  );
}
