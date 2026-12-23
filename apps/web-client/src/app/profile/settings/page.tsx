'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock, Bell, Shield, LogOut, Trash2 } from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';
import { usersApi } from '@/lib/api/users';
import { useTranslation } from 'react-i18next';

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { t } = useTranslation();

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError(t('users.passwordMismatch'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      await usersApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setSuccess(t('users.passwordUpdated'));
      setShowPasswordForm(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setError(err.response?.data?.message || t('users.passwordUpdateError'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/profile')}
          className="text-gray-500 hover:text-gray-700"
          aria-label={t('common.actions.back')}
          title={t('common.actions.back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{t('users.settingsTitle')}</h1>
      </div>

      <div className="mt-6 space-y-4">
        {/* Change Password */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <button
            onClick={() => setShowPasswordForm(!showPasswordForm)}
            className="flex w-full items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">{t('users.changePassword')}</span>
            </div>
          </button>

          {showPasswordForm && (
            <form onSubmit={handlePasswordChange} className="mt-4 space-y-3">
              {error && <div className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{error}</div>}
              {success && <div className="rounded-lg bg-green-50 p-2 text-sm text-green-600">{success}</div>}
              <input
                type="password"
                placeholder={t('users.passwordCurrent')}
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                className="input-field"
                required
              />
              <input
                type="password"
                placeholder={t('users.passwordNew')}
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                className="input-field"
                required
              />
              <input
                type="password"
                placeholder={t('users.passwordConfirm')}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                className="input-field"
                required
              />
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? t('common.status.saving') : t('users.changePassword')}
              </button>
            </form>
          )}
        </div>

        {/* Notifications placeholder */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">{t('users.notifications')}</span>
          </div>
          <p className="mt-2 text-xs text-gray-400">{t('users.notificationsSoon')}</p>
        </div>

        {/* Privacy placeholder */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">{t('users.privacy')}</span>
          </div>
          <p className="mt-2 text-xs text-gray-400">{t('users.privacySoon')}</p>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl bg-white p-5 shadow-sm text-red-600 hover:bg-red-50 transition"
        >
          <LogOut className="h-5 w-5" />
          <span className="text-sm font-medium">{t('users.logout')}</span>
        </button>

        <Link
          href="/delete-account"
          className="flex w-full items-center gap-3 rounded-xl bg-white p-5 shadow-sm text-red-600 hover:bg-red-50 transition"
        >
          <Trash2 className="h-5 w-5" />
          <span className="text-sm font-medium">{t('common.mobileSettings.actions.deleteAccount')}</span>
        </Link>
      </div>
    </div>
  );
}
