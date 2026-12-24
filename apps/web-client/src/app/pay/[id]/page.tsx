'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { PaymentResult } from '@/components/payments/PaymentResult';
import { keyedPaymentsApi } from '@/lib/api/payments';
import { supportedLanguages } from '@i18n/index';

type AppWindow = Window & { ReactNativeWebView?: { postMessage: (message: string) => void } };

/** Un pago abierto dentro de la app móvil (`/pay/ID?lang=pt#CLAVE`): sin menú ni sesión, solo sirve para ese pago. */
export default function AppPaymentPage({ params }: { params: { id: string } }) {
  const { t, i18n } = useTranslation();
  const [access, setAccess] = useState<{ key: string; lang: string } | null>(null);

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('lang') ?? '';
    const lang = (supportedLanguages as readonly string[]).includes(asked) ? asked : 'pt';
    void i18n.changeLanguage(lang);
    setAccess({ key: window.location.hash.slice(1), lang });
  }, [i18n]);

  const api = useMemo(() => (access?.key ? keyedPaymentsApi(access.key, access.lang) : null), [access]);

  if (!access) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (!api) return <p className="px-4 py-20 text-center text-sm text-gray-600">{t('marketplace.payments.loadError')}</p>;
  return (
    <div className="px-4 py-6">
      <PaymentResult id={params.id} api={api} onBack={() => (window as AppWindow).ReactNativeWebView?.postMessage('close')} />
    </div>
  );
}
