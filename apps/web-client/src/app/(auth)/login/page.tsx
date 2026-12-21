'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { makeLoginSchema, type LoginFormData } from '@/lib/validations/auth.schema';
import { useAuthStore } from '@/lib/store/authStore';
import { useTranslation } from 'react-i18next';

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useTranslation();
  const loginSchema = useMemo(() => makeLoginSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    clearError();
    try {
      await login({ email: data.email, password: data.password });
      // ?redirect=/cart vuelve al carrito tras iniciar sesión (solo rutas internas)
      const redirect = new URLSearchParams(window.location.search).get('redirect');
      router.push(redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/');
    } catch {
      // error is set in the store
    }
  };

  return (
    <div className="rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-center text-2xl font-bold text-gray-900">{t('auth.loginTitle')}</h1>
      <p className="mt-2 text-center text-sm text-gray-500">
        {t('auth.loginSubtitle')}
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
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
              placeholder="••••••••"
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

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-primary-600" />
            <span className="text-sm text-gray-600">{t('auth.rememberMe')}</span>
          </label>
          <Link href="/forgot-password" className="text-sm font-medium text-primary-600 hover:text-primary-700">
            {t('auth.forgotPassword')}
          </Link>
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-2.5">
          {isLoading ? t('auth.loggingIn') : t('auth.login')}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        {t('auth.noAccount')}{' '}
        <Link href="/register" className="font-medium text-primary-600 hover:text-primary-700">
          {t('auth.registerLink')}
        </Link>
      </p>
    </div>
  );
}
