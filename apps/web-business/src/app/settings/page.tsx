'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { ImageUploader } from '@/components/common/ImageUploader';
import { businessApi } from '@/lib/api/merchant';
import { useBusinessStore, useCurrentBusiness } from '@/lib/store/businessStore';
import { notifyError, notifySuccess } from '@/lib/notify';
import { toNumber } from '@/lib/utils';
import type { Business, OpeningDay } from '@/types';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
type Day = (typeof DAYS)[number];

function initialHours(hours: Business['openingHours']): Record<Day, OpeningDay> {
  return Object.fromEntries(
    DAYS.map((day) => [day, hours?.[day] ?? { open: '08:00', close: '18:00', closed: day === 'sunday' }]),
  ) as Record<Day, OpeningDay>;
}

function SettingsContent() {
  const { t } = useTranslation();
  const business = useCurrentBusiness()!;
  const refreshBusinesses = useBusinessStore((s) => s.refreshBusinesses);

  const [profile, setProfile] = useState({
    name: business.name,
    description: business.description ?? '',
    phone: business.phone,
    whatsapp: business.whatsapp ?? '',
    email: business.email ?? '',
    website: business.website ?? '',
    instagram: business.instagram ?? '',
    facebook: business.facebook ?? '',
    address: business.address,
    logo: business.logo ? [business.logo] : [],
    coverImage: business.coverImage ? [business.coverImage] : [],
  });
  const [market, setMarket] = useState({
    acceptsOrders: business.acceptsOrders,
    hasPickup: business.hasPickup,
    hasDelivery: business.hasDelivery,
    deliveryFee: business.deliveryFee != null ? String(toNumber(business.deliveryFee)) : '',
    minOrderValue: business.minOrderValue != null ? String(toNumber(business.minOrderValue)) : '',
    deliveryRadiusKm: business.deliveryRadiusKm != null ? String(business.deliveryRadiusKm) : '',
    preparationMinutes: business.preparationMinutes != null ? String(business.preparationMinutes) : '',
  });
  const [hours, setHours] = useState(initialHours(business.openingHours));

  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) => businessApi.update(business.id, data),
    onSuccess: async () => {
      notifySuccess(t('marketplace.merchant.settings.saved'));
      await refreshBusinesses();
    },
    onError: (error) => notifyError('action', error),
  });

  const num = (value: string) => (value === '' ? undefined : Number(value));

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    save.mutate({
      name: profile.name,
      description: profile.description,
      phone: profile.phone,
      whatsapp: profile.whatsapp || undefined,
      email: profile.email || undefined,
      website: profile.website || undefined,
      instagram: profile.instagram || undefined,
      facebook: profile.facebook || undefined,
      address: profile.address,
      ...(profile.logo[0] ? { logo: profile.logo[0] } : {}),
      ...(profile.coverImage[0] ? { coverImage: profile.coverImage[0] } : {}),
    });
  };

  const saveMarket = (e: React.FormEvent) => {
    e.preventDefault();
    if (market.acceptsOrders && !market.hasPickup && !market.hasDelivery) {
      notifyError('action', { response: { data: { message: t('marketplace.merchant.settings.needMode') } } });
      return;
    }
    save.mutate({
      acceptsOrders: market.acceptsOrders,
      hasPickup: market.hasPickup,
      hasDelivery: market.hasDelivery,
      deliveryFee: num(market.deliveryFee),
      minOrderValue: num(market.minOrderValue),
      deliveryRadiusKm: num(market.deliveryRadiusKm),
      preparationMinutes: num(market.preparationMinutes),
    });
  };

  const field = (key: keyof typeof profile, label: string, type = 'text', required = false) => (
    <label>
      <span className="mb-1 block font-medium text-gray-700">{label}</span>
      <input
        className="input-field"
        type={type}
        required={required}
        value={profile[key] as string}
        onChange={(e) => setProfile((p) => ({ ...p, [key]: e.target.value }))}
      />
    </label>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.merchant.nav.settings')}</h1>

      <form onSubmit={saveMarket} className="card space-y-4 text-sm">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{t('marketplace.merchant.settings.ordersTitle')}</h2>
          <p className="text-gray-500">{t('marketplace.merchant.settings.ordersHint')}</p>
        </div>
        {business.status !== 'VERIFIED' && (
          <p className="rounded-lg bg-accent-50 p-3 text-accent-900">{t('marketplace.merchant.settings.needsVerification')}</p>
        )}
        <label className="flex items-center gap-2 font-medium">
          <input type="checkbox" checked={market.acceptsOrders} onChange={(e) => setMarket((m) => ({ ...m, acceptsOrders: e.target.checked }))} />
          {t('marketplace.merchant.settings.acceptsOrders')}
        </label>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={market.hasPickup} onChange={(e) => setMarket((m) => ({ ...m, hasPickup: e.target.checked }))} />
            {t('marketplace.orderType.PICKUP')}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={market.hasDelivery} onChange={(e) => setMarket((m) => ({ ...m, hasDelivery: e.target.checked }))} />
            {t('marketplace.orderType.DELIVERY')}
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          {(
            [
              ['deliveryFee', 'marketplace.catalog.deliveryFee', '0.01'],
              ['minOrderValue', 'marketplace.catalog.minOrder', '0.01'],
              ['deliveryRadiusKm', 'marketplace.merchant.settings.radius', '0.1'],
              ['preparationMinutes', 'marketplace.merchant.settings.prepMinutes', '1'],
            ] as const
          ).map(([key, label, step]) => (
            <label key={key}>
              <span className="mb-1 block font-medium text-gray-700">{t(label)}</span>
              <input
                className="input-field"
                type="number"
                min={0}
                step={step}
                value={market[key]}
                disabled={(key === 'deliveryFee' || key === 'deliveryRadiusKm') && !market.hasDelivery}
                onChange={(e) => setMarket((m) => ({ ...m, [key]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        <button className="btn-primary" disabled={save.isPending}>
          {t('common.actions.save')}
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ openingHours: hours });
        }}
        className="card space-y-3 text-sm"
      >
        <h2 className="text-lg font-semibold text-gray-900">{t('marketplace.merchant.settings.hoursTitle')}</h2>
        {DAYS.map((day) => (
          <div key={day} className="flex flex-wrap items-center gap-3">
            <span className="w-28 font-medium text-gray-700">{t(`mobile.enums.day.${day}`)}</span>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={!!hours[day].closed}
                onChange={(e) => setHours((h) => ({ ...h, [day]: { ...h[day], closed: e.target.checked } }))}
              />
              {t('marketplace.merchant.settings.closed')}
            </label>
            {!hours[day].closed && (
              <>
                <input type="time" className="input-field w-32" value={hours[day].open} onChange={(e) => setHours((h) => ({ ...h, [day]: { ...h[day], open: e.target.value } }))} />
                <span>–</span>
                <input type="time" className="input-field w-32" value={hours[day].close} onChange={(e) => setHours((h) => ({ ...h, [day]: { ...h[day], close: e.target.value } }))} />
              </>
            )}
          </div>
        ))}
        <button className="btn-primary" disabled={save.isPending}>
          {t('common.actions.save')}
        </button>
      </form>

      <form onSubmit={saveProfile} className="card space-y-4 text-sm">
        <h2 className="text-lg font-semibold text-gray-900">{t('marketplace.merchant.settings.profileTitle')}</h2>
        <div className="flex flex-wrap gap-8">
          <div>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.settings.logo')}</span>
            <ImageUploader folder="businesses" max={1} value={profile.logo} onChange={(logo) => setProfile((p) => ({ ...p, logo }))} />
          </div>
          <div>
            <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.settings.cover')}</span>
            <ImageUploader folder="businesses" max={1} value={profile.coverImage} onChange={(coverImage) => setProfile((p) => ({ ...p, coverImage }))} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('name', t('marketplace.merchant.settings.name'), 'text', true)}
          {field('phone', t('auth.phoneLabel'), 'tel', true)}
          {field('whatsapp', 'WhatsApp', 'tel')}
          {field('email', t('auth.email'), 'email')}
          {field('website', t('marketplace.merchant.settings.website'), 'url')}
          {field('instagram', 'Instagram')}
          {field('facebook', 'Facebook')}
          {field('address', t('marketplace.merchant.settings.address'), 'text', true)}
        </div>
        <label className="block">
          <span className="mb-1 block font-medium text-gray-700">{t('marketplace.merchant.products.description')}</span>
          <textarea className="input-field" rows={4} maxLength={2000} value={profile.description} onChange={(e) => setProfile((p) => ({ ...p, description: e.target.value }))} />
        </label>
        <button className="btn-primary" disabled={save.isPending}>
          {t('common.actions.save')}
        </button>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <BusinessLayout>
      <SettingsContent />
    </BusinessLayout>
  );
}
