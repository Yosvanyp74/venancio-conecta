'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  User as UserIcon, Mail, Phone, MapPin, Calendar, Settings, Edit,
  CalendarDays, ShoppingBag, Heart, Store, ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useTranslation } from 'react-i18next';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoading, isInitialized } = useAuthStore();
  const { t } = useTranslation();

  useEffect(() => {
    if (isInitialized && !isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, isInitialized, router]);

  if (!isInitialized || isLoading || !user) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  const menuItems = [
    { icon: ShoppingBag, label: t('users.myListingsTitle'), href: '/profile/listings' },
    { icon: CalendarDays, label: t('mobile.dayJobs.mine'), href: '/profile/day-jobs' },
    { icon: Heart, label: t('users.favoritesTitle'), href: '/profile/favorites' },
    { icon: Store, label: t('web.users.registerBusiness'), href: '/businesses/create' },
    { icon: Settings, label: t('users.settingsTitle'), href: '/profile/settings' },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      {user.emailVerification && user.emailVerification !== 'none' && (
        <Link href="/verify-email" className="mb-4 flex items-center gap-3 rounded-xl bg-accent-50 p-4 text-sm font-medium text-accent-800 hover:bg-accent-100">
          <Mail className="h-5 w-5" />
          <span className="flex-1">{t('mobile.verifyEmail.title')}</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
      {/* Profile Card */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary-100">
              {user.avatar ? (
                <Image
                  src={user.avatar}
                  alt={user.firstName}
                  width={80}
                  height={80}
                  className="h-20 w-20 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="h-10 w-10 text-primary-600" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {user.firstName} {user.lastName}
              </h1>
              <div className="mt-1 space-y-0.5 text-sm text-gray-500">
                <p className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" /> {user.email}
                </p>
                {user.phone && (
                  <p className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {user.phone}
                  </p>
                )}
                {user.city && (
                  <p className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {user.city}
                  </p>
                )}
              </div>
            </div>
          </div>
          <Link href="/profile/edit" className="btn-secondary text-xs">
            <Edit className="mr-1 h-3.5 w-3.5" /> {t('users.edit')}
          </Link>
        </div>

        {user.bio && (
          <p className="mt-4 text-sm text-gray-600">{user.bio}</p>
        )}

        <div className="mt-4 flex items-center gap-1 text-xs text-gray-400">
          <Calendar className="h-3.5 w-3.5" />
          {t('users.memberSince')} {new Date(user.createdAt).getFullYear()}
        </div>
      </div>

      {/* Menu Items */}
      <div className="mt-6 space-y-1">
        {menuItems.map(({ icon: Icon, label, href }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center justify-between rounded-xl bg-white px-5 py-4 shadow-sm transition hover:bg-gray-50"
          >
            <div className="flex items-center gap-3">
              <Icon className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">{label}</span>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}
