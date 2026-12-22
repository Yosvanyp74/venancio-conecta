'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft, MapPin, Phone, Globe, Clock, Star, Users, Heart,
  MessageCircle, Share2, CheckCircle,
} from 'lucide-react';
import { businessesApi } from '@/lib/api/businesses';
import { listingsApi } from '@/lib/api/listings';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ListingCard } from '@/components/listings/ListingCard';
import { BusinessCatalog } from '@/components/marketplace/BusinessCatalog';
import { RatingStars } from '@/components/common/RatingStars';
import { useAuthStore } from '@/lib/store/authStore';
import type { Business, Listing } from '@/types';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';
import { sharePage } from '@/lib/share';

export default function BusinessDetailPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [business, setBusiness] = useState<Business | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState<'catalog' | 'about' | 'listings' | 'reviews'>('about');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const bizData = await businessesApi.getByIdOrSlug(params.id as string);
      const listingsData = await listingsApi.getAll({ businessId: bizData.id, limit: 8 });
      setBusiness(bizData);
      // Si el negocio vende online, se abre directamente en el catálogo
      if (bizData.acceptsOrders) setActiveTab('catalog');
      setListings(listingsData.data || []);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFollow = async () => {
    if (!user) return router.push('/login');
    try {
      if (isFollowing) {
        await businessesApi.unfollow(business!.id);
      } else {
        await businessesApi.follow(business!.id);
      }
      setIsFollowing(!isFollowing);
    } catch (e) {
      notifyError('action', e);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  if (loadFailed || !business) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorMessage onRetry={load} />
      </div>
    );
  }

  const tabs: { key: typeof activeTab; label: string }[] = [
    ...(business.acceptsOrders ? [{ key: 'catalog' as const, label: t('marketplace.catalog.tab') }] : []),
    { key: 'about', label: t('common.businessDetail.tabs.about') },
    { key: 'listings', label: `${t('common.businessDetail.tabs.listings')} (${listings.length})` },
    { key: 'reviews', label: t('common.businessDetail.tabs.reviews') },
  ];

  return (
    <div>
      {/* Cover Image */}
      <div className="relative h-48 bg-gradient-to-r from-primary-600 to-primary-800 sm:h-64">
        {business.coverImage && (
          <Image src={business.coverImage} alt="" fill className="object-cover" />
        )}
        <button
          onClick={() => router.back()}
          className="absolute left-4 top-4 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
          aria-label={t('common.actions.back')}
          title={t('common.actions.back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <div className="-mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
          <div className="relative h-24 w-24 overflow-hidden rounded-xl border-4 border-white bg-white shadow-lg">
            {business.logo ? (
              <Image src={business.logo} alt={business.name} fill className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-primary-100 text-2xl font-bold text-primary-600">
                {business.name.charAt(0)}
              </div>
            )}
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{business.name}</h1>
              {business.status === 'VERIFIED' && (
                <CheckCircle className="h-5 w-5 text-primary-500" />
              )}
            </div>
            {business.businessType && (
              <p className="text-sm text-gray-500">{business.businessType}</p>
            )}
            <div className="mt-1 flex items-center gap-4 text-sm text-gray-500">
              {business.averageRating > 0 && (
                <div className="flex items-center gap-1">
                  <RatingStars rating={business.averageRating} />
                  <span>({business.totalReviews})</span>
                </div>
              )}
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" /> {business.totalFollowers} {t('common.businessDetail.followers')}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleFollow}
              className={isFollowing ? 'btn-secondary' : 'btn-primary'}
            >
              <Heart className={`mr-1 h-4 w-4 ${isFollowing ? 'fill-red-500 text-red-500' : ''}`} />
              {isFollowing ? t('common.businessDetail.following') : t('common.businessDetail.follow')}
            </button>
            <Link href={`/messages/${business.userId}`} className="btn-secondary">
              <MessageCircle className="mr-1 h-4 w-4" /> {t('common.businessDetail.message')}
            </Link>
            <button onClick={() => sharePage(business.name)} className="btn-secondary" aria-label={t('common.actions.share')} title={t('common.actions.share')}>
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 border-b border-gray-200">
          <nav className="flex gap-8">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`border-b-2 pb-3 text-sm font-medium transition ${
                  activeTab === tab.key
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="py-8">
          {activeTab === 'catalog' && business.acceptsOrders && <BusinessCatalog business={business} />}

          {activeTab === 'about' && (
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <h2 className="text-lg font-semibold text-gray-900">{t('common.businessDetail.descriptionTitle')}</h2>
                <p className="mt-2 whitespace-pre-line text-gray-600">
                  {business.description || t('common.businessDetail.noDescription')}
                </p>
              </div>
              <div className="space-y-4">
                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-gray-900">{t('common.businessDetail.infoTitle')}</h3>
                  <div className="mt-4 space-y-3 text-sm">
                    {business.address && (
                      <div className="flex items-start gap-2 text-gray-600">
                        <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
                        <span>{business.address}{business.city ? `, ${business.city}` : ''}</span>
                      </div>
                    )}
                    {business.phone && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <a href={`tel:${business.phone}`} className="hover:text-primary-600">{business.phone}</a>
                      </div>
                    )}
                    {business.website && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Globe className="h-4 w-4 text-gray-400" />
                        <a href={business.website} target="_blank" rel="noopener noreferrer" className="hover:text-primary-600 truncate">
                          {business.website}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'listings' && (
            <div>
              {listings.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {listings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500">{t('common.businessDetail.noListings')}</p>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <p className="text-center text-gray-500">{t('common.businessDetail.reviewsComingSoon')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
