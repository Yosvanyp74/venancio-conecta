'use client';

import { useState } from 'react';
import { Settings, Shield, Bell, Database, Save, RefreshCw } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useTranslation } from 'react-i18next';

interface SystemSettings {
  platformName: string;
  platformDescription: string;
  contactEmail: string;
  supportPhone: string;
  autoApproveListings: boolean;
  autoApproveReviews: boolean;
  maxImagesPerListing: number;
  profanityFilter: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  adminAlertEmail: string;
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
  const [loading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);

  const [settings, setSettings] = useState<SystemSettings>({
    platformName: 'Venancio Conecta',
    platformDescription: 'Plataforma de directorio de negocios y marketplace local',
    contactEmail: 'admin@venancioconecta.com',
    supportPhone: '+1 (809) 555-0100',
    autoApproveListings: false,
    autoApproveReviews: false,
    maxImagesPerListing: 10,
    profanityFilter: true,
    emailNotifications: true,
    pushNotifications: true,
    adminAlertEmail: 'alertas@venancioconecta.com',
  });

  const updateSetting = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    // Simulate save
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSaving(false);
    setEditing(false);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setClearingCache(false);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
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
        {/* Toast */}
        {showToast && (
          <div className="fixed right-4 top-4 z-50 rounded-lg bg-green-500 px-4 py-3 text-white shadow-lg transition-all">
            {t('common.admin.settings.toastSaved')}
          </div>
        )}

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
                <p className="text-sm font-medium text-gray-900">{t('common.admin.settings.moderation.autoApproveReviews')}</p>
                <p className="text-sm text-gray-500">{t('common.admin.settings.moderation.autoApproveReviewsDesc')}</p>
              </div>
              <Toggle
                enabled={settings.autoApproveReviews}
                onChange={(v) => updateSetting('autoApproveReviews', v)}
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
            <div className="flex items-center justify-between py-4 last:pb-0">
              <div>
                <p className="text-sm font-medium text-gray-900">{t('common.admin.settings.moderation.profanityFilter')}</p>
                <p className="text-sm text-gray-500">{t('common.admin.settings.moderation.profanityFilterDesc')}</p>
              </div>
              <Toggle
                enabled={settings.profanityFilter}
                onChange={(v) => updateSetting('profanityFilter', v)}
                labelOn={t('common.admin.settings.toggle.activate')}
                labelOff={t('common.admin.settings.toggle.deactivate')}
                statusOn={t('common.admin.settings.toggle.enabled')}
                statusOff={t('common.admin.settings.toggle.disabled')}
              />
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 px-6 py-4">
            <Bell className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">{t('common.admin.settings.notifications.title')}</h2>
          </div>
          <div className="divide-y divide-gray-100 p-6">
            <div className="flex items-center justify-between py-4 first:pt-0">
              <div>
                <p className="text-sm font-medium text-gray-900">{t('common.admin.settings.notifications.email')}</p>
                <p className="text-sm text-gray-500">{t('common.admin.settings.notifications.emailDesc')}</p>
              </div>
              <Toggle
                enabled={settings.emailNotifications}
                onChange={(v) => updateSetting('emailNotifications', v)}
                labelOn={t('common.admin.settings.toggle.activate')}
                labelOff={t('common.admin.settings.toggle.deactivate')}
                statusOn={t('common.admin.settings.toggle.enabled')}
                statusOff={t('common.admin.settings.toggle.disabled')}
              />
            </div>
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-gray-900">{t('common.admin.settings.notifications.push')}</p>
                <p className="text-sm text-gray-500">{t('common.admin.settings.notifications.pushDesc')}</p>
              </div>
              <Toggle
                enabled={settings.pushNotifications}
                onChange={(v) => updateSetting('pushNotifications', v)}
                labelOn={t('common.admin.settings.toggle.activate')}
                labelOff={t('common.admin.settings.toggle.deactivate')}
                statusOn={t('common.admin.settings.toggle.enabled')}
                statusOff={t('common.admin.settings.toggle.disabled')}
              />
            </div>
            <div className="py-4 last:pb-0">
              <label className="block text-sm font-medium text-gray-900">{t('common.admin.settings.notifications.adminAlertEmail')}</label>
              <p className="mb-2 text-sm text-gray-500">{t('common.admin.settings.notifications.adminAlertEmailDesc')}</p>
              <input
                type="email"
                value={settings.adminAlertEmail}
                onChange={(e) => updateSetting('adminAlertEmail', e.target.value)}
                disabled={!editing}
                className="block w-full max-w-md rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-500"
                title={t('common.admin.settings.notifications.adminAlertEmail')}
                placeholder={t('common.admin.settings.notifications.adminAlertEmail')}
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
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                  <span className="text-sm font-medium text-gray-700">{t('common.admin.settings.maintenance.database')}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">{t('common.admin.settings.maintenance.databaseStatus')}</p>
              </div>
              <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                  <span className="text-sm font-medium text-gray-700">{t('common.admin.settings.maintenance.cache')}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">{t('common.admin.settings.maintenance.cacheStatus')}</p>
              </div>
              <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                  <span className="text-sm font-medium text-gray-700">{t('common.admin.settings.maintenance.lastBackup')}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">{t('common.admin.settings.maintenance.lastBackupValue')}</p>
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
