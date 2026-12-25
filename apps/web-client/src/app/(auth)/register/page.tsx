'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Mail, Lock, User, Phone } from 'lucide-react';
import { makeRegisterSchema, type RegisterFormData } from '@/lib/validations/auth.schema';
import { useAuthStore } from '@/lib/store/authStore';
import { useTranslation } from 'react-i18next';

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get('invite') || undefined;
  const inviteEmail = searchParams.get('email') || '';
  const registerSchema = useMemo(() => makeRegisterSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: inviteEmail },
  });

  const onSubmit = async (data: RegisterFormData) => {
    clearError();
    try {
      await registerUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        phone: data.phone || undefined,
        inviteToken,
      });
      const pending = (useAuthStore.getState().user?.emailVerification ?? 'none') !== 'none';
      router.push(pending ? '/verify-email' : '/');
    } catch {
      // error handled in store
    }
  };

  return (
    <div className="rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-center text-2xl font-bold text-gray-900">{t('auth.registerTitle')}</h1>
      <p className="mt-2 text-center text-sm text-gray-500">
        {t('auth.registerSubtitle')}
      </p>

      {inviteToken && (
        <div className="mt-4 rounded-lg bg-primary-50 p-3 text-center text-sm text-primary-800">
          {t('web.auth.inviteBanner')}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="mb-1 block text-sm font-medium text-gray-700">
              {t('auth.firstNameLabel')}
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="firstName"
                type="text"
                {...register('firstName')}
                className="input-field pl-10"
                placeholder={t('auth.firstNamePlaceholder')}
              />
            </div>
            {errors.firstName && (
              <p className="mt-1 text-xs text-red-500">{errors.firstName.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="lastName" className="mb-1 block text-sm font-medium text-gray-700">
              {t('auth.lastNameLabel')}
            </label>
            <input
              id="lastName"
              type="text"
              {...register('lastName')}
              className="input-field"
              placeholder={t('auth.lastNamePlaceholder')}
            />
            {errors.lastName && (
              <p className="mt-1 text-xs text-red-500">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
            {t('auth.emailLabel')}
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="email"
              type="email"
              {...register('email')}
              className="input-field pl-10"
              placeholder={t('auth.emailPlaceholder')}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="mb-1 block text-sm font-medium text-gray-700">
            {t('auth.phoneLabel')} <span className="text-gray-400">{t('auth.phoneOptional')}</span>
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="phone"
              type="tel"
              {...register('phone')}
              className="input-field pl-10"
              placeholder={t('auth.phonePlaceholder')}
            />
          </div>
          {errors.phone && (
            <p className="mt-1 text-xs text-red-500">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
              className="input-field pl-10 pr-10"
              placeholder={t('auth.passwordMin')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-gray-700">
            {t('auth.confirmPasswordLabel')}
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              {...register('confirmPassword')}
              className="input-field pl-10"
              placeholder={t('auth.confirmPasswordPlaceholder')}
            />
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-2.5">
          {isLoading ? t('auth.creatingAccount') : t('auth.registerTitle')}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        {t('auth.haveAccount')}{' '}
        <Link href="/login" className="font-medium text-primary-600 hover:text-primary-700">
          {t('auth.loginLink')}
        </Link>
      </p>
    </div>
  );
}
