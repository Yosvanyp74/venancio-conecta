'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notifySuccess } from '@/lib/notify';
import type { PayInput, Payment } from '@/types';
import { erva } from '../../../../../packages/brand/tokens';

const LOCALE: Record<string, 'es-AR' | 'pt-BR'> = { es: 'es-AR', pt: 'pt-BR' };

const LOAD_TIMEOUT_MS = 20_000;

/** Formulario de Mercado Pago (Card Payment Brick). Los datos de la tarjeta no pasan por nuestro servidor: solo su `token`. */
const CardPayment = dynamic(() => import('@mercadopago/sdk-react').then((sdk) => sdk.CardPayment), { ssr: false });

const CardForm = memo(function CardForm({ cardKey, amount, email, onPay }: { cardKey: string; amount: number; email?: string; onPay: (input: PayInput) => Promise<void> }) {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [sdkReady, setSdkReady] = useState(false);
  const locale = LOCALE[i18n.language.slice(0, 2)] ?? 'pt-BR';

  useEffect(() => {
    import('@mercadopago/sdk-react')
      .then(({ initMercadoPago }) => {
        initMercadoPago(cardKey, { locale });
        setSdkReady(true);
      })
      .catch(() => setState('failed'));
  }, [cardKey, locale]);

  // Con una clave mala o sin red, el formulario no siempre avisa: se deja de esperar.
  useEffect(() => {
    const timer = setTimeout(() => setState((now) => (now === 'loading' ? 'failed' : now)), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  if (state === 'failed') return <p className="text-red-700">{t('marketplace.payments.checkout.cardError')}</p>;
  return (
    <div className="text-left">
      {state === 'loading' && <p className="py-6 text-center text-gray-500">{t('common.status.loading')}</p>}
      {sdkReady && (
        <CardPayment
          initialization={{ amount, payer: { email } }}
          customization={{ paymentMethods: { minInstallments: 1, maxInstallments: 1 }, visual: { style: { customVariables: { baseColor: erva[600] } } } }}
          onReady={() => setState('ready')}
          // Antes de estar listo es que no cargó; después son errores de los campos, que ya muestra el formulario.
          onError={() => setState((now) => (now === 'ready' ? now : 'failed'))}
          onSubmit={(form, extra) =>
            onPay({
              method: 'CARD',
              token: form.token,
              paymentMethodId: form.payment_method_id,
              paymentTypeId: extra?.paymentTypeId ?? 'credit_card',
              document: (form.payer.identification?.number ?? '').replace(/\D/g, ''),
            })
          }
        />
      )}
      <p className="mt-2 text-center text-xs text-gray-500">{t('marketplace.payments.checkout.secure')}</p>
    </div>
  );
});

/** Pagar con Pix o con tarjeta, sin salir de la página. */
export function PaymentMethods({ payment, email, onPay }: { payment: Payment; email?: string; onPay: (input: PayInput) => Promise<void> }) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<'PIX' | 'CARD'>('PIX');
  const [busy, setBusy] = useState(false);
  // El token de una tarjeta sirve una vez: tras cada intento el formulario empieza de cero.
  const [attempt, setAttempt] = useState(0);

  const payCard = useCallback(async (input: PayInput) => {
    await onPay(input);
    setAttempt((n) => n + 1);
  }, [onPay]);
  const payPix = async () => {
    setBusy(true);
    await onPay({ method: 'PIX' });
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      {payment.cardKey && (
        <div className="grid grid-cols-2 gap-2" role="group">
          {(['PIX', 'CARD'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={method === value}
              onClick={() => setMethod(value)}
              className={`rounded-lg border px-3 py-2 font-medium ${method === value ? 'border-primary-600 bg-primary-50 text-primary-800' : 'border-gray-200 text-gray-700'}`}
            >
              {t(value === 'PIX' ? 'marketplace.payments.checkout.pix' : 'marketplace.payments.checkout.card')}
            </button>
          ))}
        </div>
      )}
      {method === 'CARD' && payment.cardKey ? (
        <CardForm key={attempt} cardKey={payment.cardKey} amount={Number(payment.amount)} email={email} onPay={payCard} />
      ) : (
        <button className="btn-primary w-full" disabled={busy} onClick={payPix}>
          {t(busy ? 'marketplace.payments.checkout.generating' : 'marketplace.payments.checkout.getPix')}
        </button>
      )}
    </div>
  );
}

/** Con la forma antigua de respaldo: la nueva no existe en páginas sin https ni en algunos navegadores dentro de apps. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    const done = document.execCommand('copy');
    field.remove();
    return done;
  }
}

/** QR y código para copiar. `qr={false}` en el teléfono: no puede escanear su propia pantalla. */
export function PixCode({ pix, qr = true }: { pix: NonNullable<Payment['pix']>; qr?: boolean }) {
  const { t, i18n } = useTranslation();
  const copy = async () => {
    // Sin permiso para copiar, el código queda a la vista para seleccionarlo.
    if (await copyText(pix.code)) notifySuccess(t('marketplace.payments.checkout.copied'));
  };
  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && pix.image && <img src={`data:image/png;base64,${pix.image}`} alt={t('marketplace.payments.checkout.qr')} className="mx-auto h-56 w-56" />}
      <p className="select-all break-all rounded-lg bg-gray-50 p-3 text-left font-mono text-xs text-gray-700">{pix.code}</p>
      <button className="btn-primary inline-flex w-full items-center justify-center gap-2" onClick={copy}>
        <Copy className="h-4 w-4" /> {t('marketplace.payments.checkout.copy')}
      </button>
      <p className="text-xs text-gray-500">
        {t('marketplace.payments.checkout.until', { time: new Date(pix.expiresAt).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }) })}
      </p>
    </div>
  );
}
