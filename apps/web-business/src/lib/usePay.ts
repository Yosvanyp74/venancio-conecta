'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { notifyError } from '@/lib/notify';

/** Abre un pago y lleva a su página, o a Mercado Pago para autorizar una renovación (`checkoutUrl`). Mientras se sale de la página, `busy` sigue activo para no pulsar dos veces. */
export function usePay() {
  const router = useRouter();
  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: (open: () => Promise<{ id: string } | { checkoutUrl: string }>) => open(),
    onSuccess: (opened) => ('checkoutUrl' in opened ? window.location.assign(opened.checkoutUrl) : router.push(`/payments/${opened.id}`)),
    onError: (error) => notifyError('action', error),
  });
  return { pay: mutate, busy: isPending || isSuccess };
}
