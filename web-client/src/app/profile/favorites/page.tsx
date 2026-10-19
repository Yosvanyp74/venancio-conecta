'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Heart } from 'lucide-react';
import { usersApi } from '@/lib/api/users';
import { useAuthStore } from '@/lib/store/authStore';
import { ListingCard } from '@/components/listings/ListingCard';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import type { Listing } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function FavoritesPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) { router.push('/login'); return; }
    usersApi
      .getFavorites()
      .then((res) => setListings(res.data || res || []))
      .catch((e) => notifyError('load', e))
      .finally(() => setLoading(false));
  }, [user, isInitialized, router]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/profile')}
          className="text-gray-500 hover:text-gray-700"
          aria-label={t('common.actions.back')}
          title={t('common.actions.back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{t('users.favoritesTitle')}</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : listings.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Heart className="h-8 w-8 text-gray-400" />}
          title={t('users.noFavoritesTitle')}
          description={t('users.noFavoritesDescription')}
          actionLabel={t('users.exploreListings')}
          onAction={() => router.push('/listings')}
        />
      )}
    </div>
  );
}
