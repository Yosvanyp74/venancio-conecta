'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Check, MessageCircle, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage, ordersApi } from '@/lib/api/marketplace';
import { useAuthStore } from '@/lib/store/authStore';
import { useOrdersRealtime } from '@/lib/realtime';
import { notifyError, notifySuccess } from '@/lib/notify';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { OrderStatusBadge } from '@/components/marketplace/OrderStatusBadge';
import { formatPrice, toNumber } from '@/lib/utils';
import { whatsappUrl } from '@/types';
import type { Order, OrderStatus } from '@/types';

const ACTIVE: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'];

function timeline(order: Order): { status: OrderStatus; at?: string | null }[] {
  const steps: { status: OrderStatus; at?: string | null }[] = [
    { status: 'PENDING', at: order.createdAt },
    { status: 'CONFIRMED', at: order.confirmedAt },
    { status: 'PREPARING', at: order.preparingAt },
    order.type === 'DELIVERY'
      ? { status: 'OUT_FOR_DELIVERY', at: order.outForDeliveryAt }
      : { status: 'READY_FOR_PICKUP', at: order.readyAt },
    { status: 'DELIVERED', at: order.deliveredAt },
  ];
  return steps;
}

export default function OrderDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setFailed(false);
    try {
      setOrder(await ordersApi.get(id));
    } catch {
      if (!silent) setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) router.push(`/login?redirect=/orders/${id}`);
    else load();
  }, [isInitialized, user, router, load, id]);

  // Aviso en vivo cuando el negocio cambia el estado de este pedido.
  const { connected } = useOrdersRealtime((payload) => {
    if (payload.orderId === id) load(true);
  }, !!user);

  // Respaldo: mientras el pedido está activo se refresca (cada 60 s con conexión en vivo, cada 20 s sin ella).
  useEffect(() => {
    if (!order || !ACTIVE.includes(order.status)) return;
    const timer = setInterval(() => load(true), connected ? 60_000 : 20_000);
    return () => clearInterval(timer);
  }, [order, load, connected]);

  const cancel = async () => {
    if (!order || !window.confirm(t('marketplace.myOrders.cancelConfirm'))) return;
    setCancelling(true);
    try {
      setOrder(await ordersApi.cancel(order.id));
      notifySuccess(t('marketplace.myOrders.cancelled'));
    } catch (err) {
      const message = apiErrorMessage(err);
      if (message) window.alert(message);
      else notifyError('action', err);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (failed || !order) return <div className="mx-auto max-w-3xl px-4 py-8"><ErrorMessage onRetry={() => load()} /></div>;

  const wa = whatsappUrl(order.business.whatsapp || order.business.phone);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" /> {t('marketplace.myOrders.title')}
      </Link>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{t('marketplace.order.number', { number: order.number })}</h1>
            <Link href={`/businesses/${order.business.slug ?? order.business.id}`} className="text-sm text-primary-600 hover:underline">
              {order.business.name}
            </Link>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {order.status === 'CANCELLED' ? (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {t('marketplace.myOrders.wasCancelled')}
            {order.cancelReason ? ` — ${order.cancelReason}` : ''}
          </p>
        ) : (
          <ol className="mt-6 space-y-3">
            {timeline(order).map((step) => (
              <li key={step.status} className="flex items-center gap-3 text-sm">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full ${step.at ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-400'}`}>
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className={step.at ? 'text-gray-900' : 'text-gray-400'}>{t(`marketplace.orderStatus.${step.status}`)}</span>
                {step.at && <span className="ml-auto text-xs text-gray-500">{new Date(step.at).toLocaleString()}</span>}
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <a href={`tel:${order.business.phone}`} className="btn-secondary">
            <Phone className="mr-1 h-4 w-4" /> {t('marketplace.myOrders.call')}
          </a>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              <MessageCircle className="mr-1 h-4 w-4" /> WhatsApp
            </a>
          )}
          {order.status === 'PENDING' && (
            <button onClick={cancel} disabled={cancelling} className="btn-secondary text-red-600">
              {t('marketplace.myOrders.cancel')}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 text-sm shadow-sm">
        <h2 className="mb-3 font-semibold text-gray-900">{t('marketplace.order.items')}</h2>
        <ul className="divide-y divide-gray-100">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between py-2">
              <span>
                <strong>{item.quantity}×</strong> {item.productName}
              </span>
              <span>{formatPrice(toNumber(item.subtotal))}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3">
          <div className="flex justify-between text-gray-600">
            <dt>{t('marketplace.order.subtotal')}</dt>
            <dd>{formatPrice(toNumber(order.subtotal))}</dd>
          </div>
          {toNumber(order.deliveryFee) > 0 && (
            <div className="flex justify-between text-gray-600">
              <dt>{t('marketplace.order.deliveryFee')}</dt>
              <dd>{formatPrice(toNumber(order.deliveryFee))}</dd>
            </div>
          )}
          {toNumber(order.discount) > 0 && (
            <div className="flex justify-between text-success">
              <dt>{t('marketplace.order.discount')} {order.coupon ? `(${order.coupon.code})` : ''}</dt>
              <dd>-{formatPrice(toNumber(order.discount))}</dd>
            </div>
          )}
          <div className="flex justify-between pt-1 text-base font-semibold text-gray-900">
            <dt>{t('marketplace.order.total')}</dt>
            <dd>{formatPrice(toNumber(order.total))}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-gray-500">
          {t(`marketplace.orderType.${order.type}`)} · {t(`marketplace.paymentMethod.${order.paymentMethod}`)} · {t(`marketplace.paymentStatus.${order.paymentStatus}`)}
        </p>
        {order.deliveryAddress && <p className="mt-1 text-xs text-gray-500">{order.deliveryAddress}</p>}
      </div>
    </div>
  );
}
