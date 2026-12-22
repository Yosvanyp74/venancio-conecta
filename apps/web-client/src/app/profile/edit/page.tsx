'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Camera } from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';
import { usersApi } from '@/lib/api/users';
import { uploadsApi } from '@/lib/api/search';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { NeighborhoodSelect } from '@/components/common/NeighborhoodSelect';
import { useTranslation } from 'react-i18next';

export default function EditProfilePage() {
  const router = useRouter();
  const { user, loadUser, isInitialized } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { t } = useTranslation();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    bio: '',
    city: '',
    state: '',
    neighborhood: '',
  });

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.push('/login');
      return;
    }
    setForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      bio: user.bio || '',
      city: user.city || '',
      state: user.state || '',
      neighborhood: user.neighborhood || '',
    });
  }, [user, isInitialized, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await usersApi.updateProfile({ ...form, neighborhood: form.neighborhood || null });
      await loadUser();
      setSuccess(t('users.updateSuccess'));
    } catch (err: any) {
      setError(err.response?.data?.message || t('users.updateError'));
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadsApi.uploadImage(file, 'profiles');
      await usersApi.updateProfile({ avatar: res.url });
      await loadUser();
    } catch {
      setError(t('web.editProfile.avatarFailed'));
    }
  };

  if (!user) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => router.back()}
        className="mb-6 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" /> {t('common.actions.back')}
      </button>

      <h1 className="text-2xl font-bold text-gray-900">{t('users.editProfileTitle')}</h1>

      {/* Avatar */}
      <div className="mt-6 flex items-center gap-4">
        <div className="relative">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary-100 text-2xl font-bold text-primary-600">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="h-20 w-20 rounded-full object-cover" />
            ) : (
              `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
            )}
          </div>
          <label
            htmlFor="avatar-upload"
            className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary-600 text-white hover:bg-primary-700"
            aria-label={t('web.editProfile.changeAvatar')}
            title={t('web.editProfile.changeAvatar')}
          >
            <Camera className="h-4 w-4" />
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
              aria-label={t('web.editProfile.uploadAvatar')}
              title={t('web.editProfile.uploadAvatar')}
            />
          </label>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700">{t('users.profilePhoto')}</p>
          <p className="text-xs text-gray-400">{t('users.photoHint')}</p>
        </div>
      </div>

      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
      {success && <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-600">{success}</div>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="first-name" className="mb-1 block text-sm font-medium text-gray-700">{t('users.firstName')}</label>
            <input
              id="first-name"
              type="text"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className="input-field"
              title="Nombre"
              placeholder={t('users.firstName')}
            />
          </div>
          <div>
            <label htmlFor="last-name" className="mb-1 block text-sm font-medium text-gray-700">{t('users.lastName')}</label>
            <input
              id="last-name"
              type="text"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className="input-field"
              title="Apellido"
              placeholder={t('users.lastName')}
            />
          </div>
        </div>

        <div>
          <label htmlFor="phone" className="mb-1 block text-sm font-medium text-gray-700">{t('users.phone')}</label>
          <input
            id="phone"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input-field"
            title="Teléfono"
            placeholder={t('users.phone')}
          />
        </div>

        <div>
          <label htmlFor="bio" className="mb-1 block text-sm font-medium text-gray-700">{t('users.bio')}</label>
          <textarea
            id="bio"
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="input-field resize-none"
            placeholder={t('users.bioPlaceholder')}
            title={t('web.editProfile.bio')}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">{t('users.city')}</label>
            <input
              id="city"
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="input-field"
              title="Ciudad"
              placeholder={t('users.city')}
            />
          </div>
          <div>
            <label htmlFor="state" className="mb-1 block text-sm font-medium text-gray-700">{t('users.state')}</label>
            <input
              id="state"
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="input-field"
              title={t('web.editProfile.state')}
              placeholder={t('users.state')}
            />
          </div>
        </div>

        <NeighborhoodSelect
          variant="field"
          label={t('mobile.neighborhood.yours')}
          value={form.neighborhood}
          onChange={(neighborhood) => setForm((f) => ({ ...f, neighborhood }))}
        />

        <div className="flex gap-3 pt-4">
          <button type="submit" disabled={loading} className="btn-primary flex-1 py-2.5">
            {loading ? t('common.status.saving') : t('users.saveChanges')}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary px-6">
            {t('users.cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}
