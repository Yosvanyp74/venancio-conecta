'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { usersApi } from '@/lib/api/users';
import { settingsApi } from '@/lib/api/settings';
import { useAuthStore } from '@/lib/store/authStore';
import { useCartStore } from '@/lib/store/cartStore';
import { InfoPage } from '@/components/common/InfoPage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { brand } from '../../../../../packages/brand/tokens';

/** Pública a propósito: es la dirección que piden las tiendas de apps para solicitar la eliminación. */
export default function DeleteAccountPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user, isInitialized, clearSession } = useAuthStore();
  const [understood, setUnderstood] = useState(false);
  const { data: settings } = useQuery({ queryKey: ['settings', 'public'], queryFn: settingsApi.getPublic });

  const remove = useMutation({
    mutationFn: usersApi.deleteAccount,
    onSuccess: () => {
      // La sesión ya no existe en el servidor: aquí solo se olvida.
      clearSession();
      useCartStore.getState().clear();
      queryClient.clear();
    },
    onError: (error) => console.error(error),
  });

  if (remove.isSuccess) {
    return (
      <InfoPage title={t('web.deleteAccount.doneTitle')}>
        <p role="status">{t('web.deleteAccount.done')}</p>
        <Link href="/" className="btn-primary">{t('web.pages.backHome')}</Link>
      </InfoPage>
    );
  }

  const openOrders = (remove.error as any)?.response?.status === 409;

  return (
    <InfoPage title={t('common.mobileSettings.alerts.deleteAccountTitle')}>
      <p>{t('web.deleteAccount.intro', { name: settings?.platformName || brand.name })}</p>
      {(['removed', 'kept', 'before'] as const).map((part) => (
        <section key={part}>
          <h2 className="text-lg font-semibold text-gray-900">{t(`web.deleteAccount.${part}Title`)}</h2>
          <p className="mt-1">{t(`web.deleteAccount.${part}`)}</p>
        </section>
      ))}

      <div className="rounded-xl bg-white p-5 shadow-sm">
        {!isInitialized ? (
          <div className="flex justify-center py-4"><LoadingSpinner /></div>
        ) : !user ? (
          <>
            <p className="text-sm">{t('web.deleteAccount.loginHint')}</p>
            <Link href="/login?redirect=/delete-account" className="btn-primary mt-4">{t('auth.login')}</Link>
          </>
        ) : (
          <>
            <p className="text-sm">
              {t('web.deleteAccount.account')} <strong className="break-all text-gray-900">{user.email}</strong>
            </p>
            <label className="mt-4 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={understood}
                onChange={(e) => setUnderstood(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary-600"
              />
              <span>{t('web.deleteAccount.understood')}</span>
            </label>
            {remove.isError && (
              <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {t(`common.mobileSettings.alerts.${openOrders ? 'deleteAccountOpenOrders' : 'deleteAccountFailed'}`)}
              </p>
            )}
            <button
              type="button"
              disabled={!understood || remove.isPending}
              onClick={() => remove.mutate()}
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {remove.isPending ? t('web.deleteAccount.deleting') : t('web.deleteAccount.submit')}
            </button>
          </>
        )}
      </div>

      {settings?.contactEmail && (
        <p className="text-sm">
          {t('web.deleteAccount.help')}{' '}
          <a href={`mailto:${settings.contactEmail}`} className="text-primary-600 hover:underline">{settings.contactEmail}</a>
        </p>
      )}
    </InfoPage>
  );
}
