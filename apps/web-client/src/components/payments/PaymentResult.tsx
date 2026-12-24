'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, QrCode, Undo2, Wallet, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { PaymentMethods, PixCode } from './PaymentMethods';
import { paymentsApi } from '@/lib/api/payments';
import { notifyReason } from '@/lib/notify';
import { formatPrice } from '@/lib/utils';
import type { PayInput, Payment } from '@/types';

/** Mientras se espera el Pix, o el resultado de una tarjeta, se pregunta cada pocos segundos durante este rato. */
const POLL_MS = 4000;
const POLL_FOR_MS = 35 * 60 * 1000;

const LOOK = {
  paid: { icon: CheckCircle2, color: 'text-primary-600' },
  processing: { icon: Clock, color: 'text-accent-600' },
  rejected: { icon: XCircle, color: 'text-red-600' },
  pending: { icon: Wallet, color: 'text-primary-600' },
  pix: { icon: QrCode, color: 'text-primary-600' },
  failed: { icon: XCircle, color: 'text-gray-400' },
  refunded: { icon: Undo2, color: 'text-gray-500' },
};

function stateOf(p: Payment): keyof typeof LOOK {
  if (p.status === 'COMPLETED') return 'paid';
  if (p.status === 'REFUNDED') return 'refunded';
  if (p.status === 'FAILED') return 'failed';
  if (p.pix) return 'pix';
  if (p.processing) return 'processing';
  if (!p.payable) return 'failed';
  return p.rejected ? 'rejected' : 'pending';
}

/** Página de un pago: se paga aquí mismo y muestra cómo quedó. */
export function PaymentResult({ id, email, backHref, onBack, api = paymentsApi }: {
  id: string;
  email?: string;
  backHref?: string;
  /** En lugar de `backHref`: dentro de la app móvil se vuelve cerrando la página. */
  onBack?: () => void;
  api?: Pick<typeof paymentsApi, 'pay' | 'get'>;
}) {
  const { t } = useTranslation();
  const [started] = useState(() => Date.now());
  const { data: payment, isError, refetch } = useQuery({
    queryKey: ['payment', id],
    queryFn: () => api.get(id),
    refetchInterval: ({ state }) => ((state.data?.pix || state.data?.processing) && Date.now() - started < POLL_FOR_MS ? POLL_MS : false),
  });

  const queryClient = useQueryClient();
  const pay = useCallback(async (input: PayInput) => {
    try {
      queryClient.setQueryData(['payment', id], await api.pay(id, input));
    } catch (error) {
      notifyReason(error);
      // Puede haberse resuelto mientras tanto.
      await queryClient.invalidateQueries({ queryKey: ['payment', id] });
    }
  }, [api, id, queryClient]);

  if (isError && !payment) {
    return (
      <p className="py-20 text-center text-sm text-gray-600">
        {t('marketplace.payments.loadError')}{' '}
        <button className="underline" onClick={() => refetch()}>{t('web.common.retry')}</button>
      </p>
    );
  }
  if (!payment) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  const state = stateOf(payment);
  const { icon: Icon, color } = LOOK[state];
  return (
    <div className="card mx-auto max-w-md space-y-3 text-center text-sm" aria-live="polite">
      <Icon className={`mx-auto h-12 w-12 ${color}`} />
      <h1 className="text-xl font-bold text-gray-900">{t(state === 'pix' ? 'marketplace.payments.checkout.pixTitle' : `marketplace.payments.state.${state}`)}</h1>
      <p className="text-gray-700">{payment.description}</p>
      <p className="text-lg font-semibold text-gray-900">{formatPrice(payment.amount)}</p>
      <p className="text-gray-600">
        {t(state === 'paid' ? `marketplace.payments.paidHint.${payment.type}` : state === 'pix' ? `marketplace.payments.checkout.${onBack ? 'pixHintApp' : 'pixHint'}` : `marketplace.payments.hint.${state}`)}
      </p>
      {payment.pix && <PixCode pix={payment.pix} qr={!onBack} />}
      {payment.payable && !payment.pix && <PaymentMethods payment={payment} email={email ?? payment.payerEmail} onPay={pay} />}
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        {backHref && <Link className="btn-secondary" href={backHref}>{t('common.actions.back')}</Link>}
        {onBack && state === 'paid' && <button className="btn-primary w-full" onClick={onBack}>{t('marketplace.payments.backToApp')}</button>}
      </div>
    </div>
  );
}
