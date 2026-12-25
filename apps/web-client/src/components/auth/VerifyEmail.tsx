'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/lib/api/auth';
import { emailCodeError } from '@/lib/emailCodeError';
import { useAuthStore } from '@/lib/store/authStore';
import { makeVerifyEmailSchema, type VerifyEmailFormData } from '@/lib/validations/auth.schema';

/** `gate`: se muestra en lugar de un formulario de publicar, que aparece solo al confirmar. */
export function VerifyEmail({ gate = false, onDone }: { gate?: boolean; onDone?: () => void }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const schema = useMemo(() => makeVerifyEmailSchema(t), [t]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resending, setResending] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<VerifyEmailFormData>({ resolver: zodResolver(schema) });

  const verify = async ({ code }: VerifyEmailFormData) => {
    setError('');
    setNotice('');
    try {
      await authApi.verifyEmail(code);
      const { user: current, setUser } = useAuthStore.getState();
      if (current) setUser({ ...current, emailVerified: true, emailVerification: 'none' });
      onDone?.();
    } catch (e) {
      setError(emailCodeError(e, t, 'mobile.verifyEmail.failed'));
    }
  };

  const resend = async () => {
    setError('');
    setNotice('');
    setResending(true);
    try {
      await authApi.resendVerification();
      setNotice(t('mobile.verifyEmail.sent'));
    } catch (e: any) {
      // 400: ya se confirmó en otro sitio.
      if (e?.response?.status === 400) await useAuthStore.getState().loadUser();
      else setError(emailCodeError(e, t, 'mobile.forgot.failed'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-center text-2xl font-bold text-gray-900">{t('mobile.verifyEmail.title')}</h1>
      {gate && <p className="mt-2 text-center text-sm text-gray-700">{t('mobile.verifyEmail.gate')}</p>}
      <p className="mt-2 text-center text-sm text-gray-500">{t('mobile.verifyEmail.description', { email: user?.email ?? '' })}</p>
      {error && <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">{error}</div>}
      {notice && <div role="status" className="mt-4 rounded-lg bg-primary-50 p-3 text-center text-sm text-primary-800">{notice}</div>}
      <form onSubmit={handleSubmit(verify)} className="mt-6 space-y-4">
        <div>
          <label htmlFor="code" className="mb-1 block text-sm font-medium text-gray-700">{t('mobile.emailCode.label')}</label>
          <input id="code" {...register('code')} inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input-field text-center text-lg tracking-widest" placeholder={t('mobile.emailCode.placeholder')} />
          {errors.code && <p className="mt-1 text-xs text-red-500">{errors.code.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting || resending} className="btn-primary w-full py-2.5">{t('mobile.verifyEmail.submit')}</button>
        <button type="button" onClick={() => void resend()} disabled={isSubmitting || resending} className="w-full py-2 text-sm font-medium text-primary-600 hover:text-primary-700 disabled:opacity-50">
          {t('mobile.emailCode.resend')}
        </button>
      </form>
    </div>
  );
}
