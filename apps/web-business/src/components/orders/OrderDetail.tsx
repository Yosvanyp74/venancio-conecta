'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, MessageCircle, Phone, StickyNote } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '@/lib/api/merchant';
import { notifyError, notifySuccess } from '@/lib/notify';
import { cn, formatDateTime, formatPrice, toNumber } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types';
import { OrderStatusBadge } from './OrderStatusBadge';

function whatsappLink(phone?: string | null) {
  const digits = phone?.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : null;
}

/** Detalle de un pedido con las acciones que el backend permite (nextStatuses). */
export function OrderDetail({ order, onChanged }: { order: Order; onChanged?: (order: Order) => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(order.internalNotes ?? '');
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const mutation = useMutation({
    mutationFn: (body: { status: OrderStatus; internalNotes?: string; cancelReason?: string }) =>
      ordersApi.updateStatus(order.id, body),
    onSuccess: (updated) => {
      notifySuccess(t('marketplace.merchant.orders.updated', { status: t(`marketplace.orderStatus.${updated.status}`) }));
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['summary'] });
      setCancelling(false);
      onChanged?.(updated);
    },
    onError: (error) => notifyError('action', error),
  });

  const phone = order.customerPhone || order.user.phone;
  const wa = whatsappLink(phone);
  const advance = order.nextStatuses.filter((s) => s !== 'CANCELLED');
  const canCancel = order.nextStatuses.includes('CANCELLED');

  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.status} />
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
          {t(`marketplace.orderType.${order.type}`)}
        </span>
        <span className="text-xs text-gray-500">{formatDateTime(order.createdAt)}</span>
      </div>

      <section>
        <h3 className="mb-2 font-semibold text-gray-900">{t('marketplace.order.customer')}</h3>
        <p className="text-gray-800">
          {order.user.firstName} {order.user.lastName}
        </p>
        <p className="text-gray-500">{order.user.email}</p>
        {phone && (
          <div className="mt-2 flex gap-2">
            <a href={`tel:${phone}`} className="btn-secondary px-3 py-1.5 text-xs">
              <Phone className="mr-1 h-3.5 w-3.5" /> {phone}
            </a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-secondary px-3 py-1.5 text-xs">
                <MessageCircle className="mr-1 h-3.5 w-3.5" /> WhatsApp
              </a>
            )}
          </div>
        )}
        {order.deliveryAddress && (
          <p className="mt-2 flex items-start gap-1.5 text-gray-700">
            <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" /> {order.deliveryAddress}
          </p>
        )}
        {order.customerNotes && (
          <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-accent-50 p-2 text-accent-900">
            <StickyNote className="mt-0.5 h-4 w-4 flex-shrink-0" /> {order.customerNotes}
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-semibold text-gray-900">{t('marketplace.order.items')}</h3>
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 px-3 py-2">
              <div>
                <p className="text-gray-900">
                  <span className="font-semibold">{item.quantity}×</span> {item.productName}
                </p>
                {item.notes && <p className="text-xs text-gray-500">{item.notes}</p>}
              </div>
              <span className="whitespace-nowrap text-gray-700">{formatPrice(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1">
          <div className="flex justify-between text-gray-600">
            <dt>{t('marketplace.order.subtotal')}</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          {toNumber(order.deliveryFee) > 0 && (
            <div className="flex justify-between text-gray-600">
              <dt>{t('marketplace.order.deliveryFee')}</dt>
              <dd>{formatPrice(order.deliveryFee)}</dd>
            </div>
          )}
          {toNumber(order.discount) > 0 && (
            <div className="flex justify-between text-success">
              <dt>
                {t('marketplace.order.discount')} {order.coupon ? `(${order.coupon.code})` : ''}
              </dt>
              <dd>-{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-100 pt-1 text-base font-semibold text-gray-900">
            <dt>{t('marketplace.order.total')}</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <dt>{t('marketplace.order.payment')}</dt>
            <dd>
              {t(`marketplace.paymentMethod.${order.paymentMethod}`)} · {t(`marketplace.paymentStatus.${order.paymentStatus}`)}
            </dd>
          </div>
        </dl>
      </section>

      {order.cancelReason && (
        <p className="rounded-lg bg-danger/10 p-2 text-danger">
          {t('marketplace.order.cancelReason')}: {order.cancelReason}
        </p>
      )}

      <section>
        <label className="mb-1 block font-semibold text-gray-900" htmlFor="internal-notes">
          {t('marketplace.order.internalNotes')}
        </label>
        <textarea
          id="internal-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          maxLength={500}
          className="input-field"
          placeholder={t('marketplace.merchant.orders.internalNotesHint')}
        />
      </section>

      {(advance.length > 0 || canCancel) && (
        <div className="space-y-3 border-t border-gray-100 pt-4">
          {cancelling ? (
            <div className="space-y-2">
              <input
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="input-field"
                maxLength={300}
                placeholder={t('marketplace.merchant.orders.cancelReasonPlaceholder')}
              />
              <div className="flex gap-2">
                <button
                  className="btn-danger"
                  disabled={mutation.isPending}
                  onClick={() =>
                    mutation.mutate({ status: 'CANCELLED', cancelReason: cancelReason || undefined, internalNotes: notes })
                  }
                >
                  {t('marketplace.merchant.orders.confirmCancel')}
                </button>
                <button className="btn-secondary" onClick={() => setCancelling(false)}>
                  {t('common.actions.back')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {advance.map((next, index) => (
                <button
                  key={next}
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate({ status: next, internalNotes: notes })}
                  className={cn(index === 0 ? 'btn-primary' : 'btn-secondary')}
                >
                  {t(`marketplace.statusAction.${next}`)}
                </button>
              ))}
              {canCancel && (
                <button className="btn-secondary text-danger" onClick={() => setCancelling(true)}>
                  {t('marketplace.statusAction.CANCELLED')}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
