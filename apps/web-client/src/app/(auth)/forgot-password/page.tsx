'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle, Lock, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/lib/api/auth';
import { emailCodeError } from '@/lib/emailCodeError';
import {
  makeForgotPasswordSchema,
  makeResetPasswordSchema,
  type ForgotPasswordFormData,
  type ResetPasswordFormData,
} from '@/lib/validations/auth.schema';

/** Dos pasos: el correo y, después, el código que llega con la contraseña nueva. */
export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const emailSchema = useMemo(() => makeForgotPasswordSchema(t), [t]);
  const resetSchema = useMemo(() => makeResetPasswordSchema(t), [t]);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const emailForm = useForm<ForgotPasswordFormData>({ resolver: zodResolver(emailSchema) });
  const resetForm = useForm<ResetPasswordFormData>({ resolver: zodResolver(resetSchema) });

  const run = async (action: () => Promise<void>, fallback: string) => {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError(emailCodeError(err, t, fallback));
    } finally {
      setLoading(false);
    }
  };

  const send = ({ email }: ForgotPasswordFormData) =>
    run(async () => {
      await authApi.forgotPassword(email);
      setSentTo(email);
    }, 'mobile.forgot.failed');

  const resend = () =>
    run(async () => {
      await authApi.forgotPassword(sentTo!);
      setNotice(t('mobile.emailCode.resent'));
    }, 'mobile.forgot.failed');

  const reset = ({ code, password }: ResetPasswordFormData) =>
    run(async () => {
      await authApi.resetPassword(sentTo!, code, password);
      setDone(true);
    }, 'mobile.forgot.changeFailed');

  const backToEmail = () => {
    resetForm.reset();
    setError('');
    setNotice('');
    setSentTo(null);
  };

  if (done) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <CheckCircle className="mx-auto h-16 w-16 text-primary-600" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">{t('mobile.forgot.doneTitle')}</h1>
        <p className="mt-2 text-sm text-gray-500">{t('mobile.forgot.done')}</p>
        <Link href="/login" className="btn-primary mt-6 inline-flex">
          {t('auth.backToLogin')}
        </Link>
      </div>
    );
  }

  const errors = resetForm.formState.errors;
  return (
    <div className="rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-center text-2xl font-bold text-gray-900">
        {t(sentTo ? 'mobile.forgot.codeTitle' : 'mobile.forgot.title')}
      </h1>
      <p className="mt-2 text-center text-sm text-gray-500">
        {sentTo ? t('mobile.forgot.codeDescription', { email: sentTo }) : t('mobile.forgot.description')}
      </p>

      {error && <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">{error}</div>}
      {notice && <div role="status" className="mt-4 rounded-lg bg-primary-50 p-3 text-center text-sm text-primary-800">{notice}</div>}

      {sentTo ? (
        <form key="reset" onSubmit={resetForm.handleSubmit(reset)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="code" className="mb-1 block text-sm font-medium text-gray-700">{t('mobile.emailCode.label')}</label>
            <input
              id="code"
              {...resetForm.register('code')}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="input-field text-center text-lg tracking-widest"
              placeholder={t('mobile.emailCode.placeholder')}
            />
            {errors.code && <p className="mt-1 text-xs text-red-500">{errors.code.message}</p>}
          </div>
          {(['password', 'confirmPassword'] as const).map((name) => (
            <div key={name}>
              <label htmlFor={name} className="mb-1 block text-sm font-medium text-gray-700">
                {t(name === 'password' ? 'mobile.forgot.newPassword' : 'auth.confirmPasswordLabel')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id={name}
                  type="password"
                  autoComplete="new-password"
                  {...resetForm.register(name)}
                  className="input-field pl-10"
                />
              </div>
              {errors[name] && <p className="mt-1 text-xs text-red-500">{errors[name]?.message}</p>}
            </div>
          ))}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">{t('mobile.forgot.change')}</button>
          <div className="flex justify-between text-sm font-medium text-primary-600">
            <button type="button" onClick={() => void resend()} disabled={loading} className="hover:text-primary-700">{t('mobile.emailCode.resend')}</button>
            <button type="button" onClick={backToEmail} disabled={loading} className="hover:text-primary-700">{t('mobile.forgot.changeEmail')}</button>
          </div>
        </form>
      ) : (
        <form key="email" onSubmit={emailForm.handleSubmit(send)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">{t('auth.emailLabel')}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...emailForm.register('email')}
                className="input-field pl-10"
                placeholder={t('auth.emailPlaceholder')}
              />
            </div>
            {emailForm.formState.errors.email && (
              <p className="mt-1 text-xs text-red-500">{emailForm.formState.errors.email.message}</p>
            )}
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">{t('mobile.forgot.submit')}</button>
        </form>
      )}

      <Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-4 w-4" />
        {t('auth.backToLogin')}
      </Link>
    </div>
  );
}
