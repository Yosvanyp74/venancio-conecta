'use client';

import { useEffect, useState } from 'react';
import { Settings, Shield, Database, Save, RefreshCw, MapPin } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useTranslation } from 'react-i18next';
import apiClient from '@/lib/api/client';
import { adminApi } from '@/lib/api/admin';
import { notifyError, notifySuccess } from '@/lib/notify';
import { brand } from '../../../../../packages/brand/tokens';

const SETTINGS_KEY = 'platform.settings';

interface SystemSettings {
  platformName: string;
  platformDescription: string;
  cityName: string;
  cityState: string;
  citySlogan: string;
  contactEmail: string;
  supportPhone: string;
  autoApproveListings: boolean;
  maxImagesPerListing: number;
}

function Toggle({
  enabled,
  onChange,
  labelOn,
  labelOff,
  statusOn,
  statusOff,
}: {
  enabled: boolean;
  onChange: (val: boolean) => void;
  labelOn: string;
  labelOff: string;
  statusOn: string;
  statusOff: string;
}) {
  return (
    <button
      type="button"
      aria-label={enabled ? labelOff : labelOn}
      title={enabled ? labelOff : labelOn}
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
        enabled ? 'bg-primary-600' : 'bg-gray-200'
      }`}
    >
      <span className="sr-only">
        {enabled ? statusOn : statusOff}
      </span>
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<{ database: string; redis: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);

  const [settings, setSettings] = useState<SystemSettings>({
    platformName: brand.name,
    platformDescription: '',
    cityName: brand.defaultCity,
    cityState: brand.defaultState,
    citySlogan: 'Capital Nacional do Chimarrão',
    contactEmail: '',
    supportPhone: '',
    autoApproveListings: true,
    maxImagesPerListing: 10,
  });

  useEffect(() => {
    (async () => {
      try {
        const [saved, healthRes] = await Promise.all([
          adminApi.getSettings<Partial<SystemSettings>>(SETTINGS_KEY),
          apiClient.get('/health').then((r) => r.data.services).catch(() => null),
        ]);
        if (saved) setSettings((prev) => ({ ...prev, ...saved }));
        setHealth(healthRes);
      } catch (e) {
        notifyError('load', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const statusDot = (v?: string) =>
    v === 'connected' ? 'bg-green-500' : v ? 'bg-red-500' : 'bg-gray-300';
  const statusLabel = (v?: string) =>
    v === 'connected'
      ? t('web.admin.settings.statusConnected')
      : v
        ? t('web.admin.settings.statusError')
        : t('web.admin.settings.statusUnknown');

  const updateSetting = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminApi.saveSettings(SETTINGS_KEY, settings);
      setEditing(false);
      notifySuccess(t('web.admin.settings.saved'));
    } catch (e) {
      notifyError('action', e);
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      await adminApi.clearCache();
      notifySuccess(t('web.admin.settings.cacheCleared'));
    } catch (e) {
      notifyError('action', e);
    } finally {
      setClearingCache(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center"><LoadingSpinner size="lg" /></div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.settings.title')}</h1>
            <p className="mt-1 text-sm text-gray-500">{t('common.admin.settings.subtitle')}</p>
          </div>
          <div className="flex gap-3">
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
              >
                <Settings className="h-4 w-4" />
                {t('common.admin.settings.edit')}
              </button>
            ) : (
              <>
                <button
                  onClick={() => setEditing(false)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
                >
                  {t('common.admin.settings.cancel')}
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving ? <LoadingSpinner size="sm" /> : <Save className="h-4 w-4" />}
                  {saving ? t('common.admin.settings.saving') : t('common.admin.settings.save')}
                </button>
              </>
            )}
          </div>
        </div>

        {/* General Settings */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-4">
            <Settings className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">{t('common.admin.settings.general.title')}</h2>
          </div>
          <div className="space-y-4 p-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('common.admin.settings.general.platformName')}</label>
              <input
                type="text"
                value={settings.platformName}
                onChange={(e) => updateSetting('platformName', e.target.value)}
                disabled={!editing}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                title={t('common.admin.settings.general.platformName')}
                placeholder={t('common.admin.settings.general.platformName')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('common.admin.settings.general.platformDescription')}</label>
              <textarea
                value={settings.platformDescription}
                onChange={(e) => updateSetting('platformDescription', e.target.value)}
                disabled={!editing}
                rows={3}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                title={t('common.admin.settings.general.platformDescription')}
                placeholder={t('common.admin.settings.general.platformDescriptionPlaceholder')}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('common.admin.settings.general.contactEmail')}</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => updateSetting('contactEmail', e.target.value)}
                  disabled={!editing}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                  title={t('common.admin.settings.general.contactEmail')}
                  placeholder={t('common.admin.settings.general.contactEmail')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('common.admin.settings.general.supportPhone')}</label>
                <input
                  type="text"
                  value={settings.supportPhone}
                  onChange={(e) => updateSetting('supportPhone', e.target.value)}
                  disabled={!editing}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                  title={t('common.admin.settings.general.supportPhone')}
                  placeholder={t('common.admin.settings.general.supportPhone')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* City identity */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-4">
            <MapPin className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">{t('web.admin.settings.cityTitle')}</h2>
          </div>
          <div className="space-y-4 p-6">
            <p className="text-sm text-gray-500">{t('web.admin.settings.cityHelp')}</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">{t('web.admin.settings.cityName')}</label>
                <input
                  type="text"
                  value={settings.cityName}
                  onChange={(e) => updateSetting('cityName', e.target.value)}
                  disabled={!editing}
                  maxLength={80}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                  title={t('web.admin.settings.cityName')}
                  placeholder={t('web.admin.settings.cityName')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">{t('web.admin.settings.cityState')}</label>
                <input
                  type="text"
                  value={settings.cityState}
                  onChange={(e) => updateSetting('cityState', e.target.value)}
                  disabled={!editing}
                  maxLength={2}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                  title={t('web.admin.settings.cityState')}
                  placeholder={t('web.admin.settings.cityState')}
                />
              </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">{t('web.admin.settings.citySlogan')}</label>
                <input
                  type="text"
                  value={settings.citySlogan}
                  onChange={(e) => updateSetting('citySlogan', e.target.value)}
                  disabled={!editing}
                  maxLength={80}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                  title={t('web.admin.settings.citySlogan')}
                  placeholder={t('web.admin.settings.citySlogan')}
                />
            </div>
          </div>
        </div>

        {/* Content Moderation */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-4">
            <Shield className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">{t('common.admin.settings.moderation.title')}</h2>
          </div>
          <div className="divide-y divide-gray-100 p-6">
            <div className="flex items-center justify-between py-4 first:pt-0">
              <div>
                <p className="text-sm font-medium text-gray-900">{t('common.admin.settings.moderation.autoApproveListings')}</p>
                <p className="text-sm text-gray-500">{t('common.admin.settings.moderation.autoApproveListingsDesc')}</p>
              </div>
              <Toggle
                enabled={settings.autoApproveListings}
                onChange={(v) => updateSetting('autoApproveListings', v)}
                labelOn={t('common.admin.settings.toggle.activate')}
                labelOff={t('common.admin.settings.toggle.deactivate')}
                statusOn={t('common.admin.settings.toggle.enabled')}
                statusOff={t('common.admin.settings.toggle.disabled')}
              />
            </div>
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-gray-900">{t('common.admin.settings.moderation.maxImages')}</p>
                <p className="text-sm text-gray-500">{t('common.admin.settings.moderation.maxImagesDesc')}</p>
              </div>
              <input
                type="number"
                min={1}
                max={20}
                value={settings.maxImagesPerListing}
                onChange={(e) => updateSetting('maxImagesPerListing', parseInt(e.target.value) || 1)}
                disabled={!editing}
                className="w-20 rounded-lg border border-gray-300 px-3 py-1.5 text-center text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50"
                title={t('common.admin.settings.moderation.maxImages')}
                placeholder={t('common.admin.settings.moderation.maxImages')}
              />
            </div>
          </div>
        </div>

        {/* Maintenance */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-4">
            <Database className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">{t('common.admin.settings.maintenance.title')}</h2>
          </div>
          <div className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusDot(health?.database)}`} />
                  <span className="text-sm font-medium text-gray-700">{t('common.admin.settings.maintenance.database')}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">{statusLabel(health?.database)}</p>
              </div>
              <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusDot(health?.redis)}`} />
                  <span className="text-sm font-medium text-gray-700">{t('common.admin.settings.maintenance.cache')}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">{statusLabel(health?.redis)}</p>
              </div>
            </div>
            <div>
              <button
                onClick={handleClearCache}
                disabled={clearingCache}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 shadow-sm hover:bg-red-50 disabled:opacity-50"
              >
                {clearingCache ? <LoadingSpinner size="sm" /> : <RefreshCw className="h-4 w-4" />}
                {t('common.admin.settings.maintenance.clearCache')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
