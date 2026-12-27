'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Minus, Package, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { productsApi, ordersApi, apiErrorMessage } from '@/lib/api/marketplace';
import { cartSubtotal, useCartStore } from '@/lib/store/cartStore';
import { useAuthStore } from '@/lib/store/authStore';
import { notifyError, notifySuccess } from '@/lib/notify';
import { formatPrice } from '@/lib/utils';
import type { OrderPaymentMethod, OrderType } from '@/types';

const PAYMENT_METHODS: OrderPaymentMethod[] = ['PIX', 'CASH', 'DEBIT_CARD', 'CREDIT_CARD'];

export default function CartPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuthStore();
  const { business, items, setQuantity, remove, clear, pruneServices } = useCartStore();
  const [hydrated, setHydrated] = useState(false);
  const [type, setType] = useState<OrderType>('PICKUP');
  const [payment, setPayment] = useState<OrderPaymentMethod>('PIX');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [coupon, setCoupon] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // El carrito vive en localStorage: esperamos a hidratarlo para no parpadear "vacío".
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    if (business && !business.hasPickup && business.hasDelivery) setType('DELIVERY');
  }, [business]);
  useEffect(() => {
    if (user?.phone && !phone) setPhone(user.phone);
  }, [user, phone]);

  useEffect(() => {
    if (!hydrated || !business) return;
    let current = true;
    productsApi.cartProducts(useCartStore.getState().items.map(i => i.productId)).then(products => {
      if (current && pruneServices(products)) notifySuccess(t('marketplace.cart.servicesRemoved'));
    }).catch(error => { if (current) notifyError('load', error); });
    return () => { current = false; };
  }, [hydrated, business?.id, pruneServices, t]);

  if (!hydrated) return null;

  if (!business || items.length === 0) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <ShoppingCart className="mb-3 h-10 w-10 text-gray-300" />
        <h1 className="text-xl font-semibold text-gray-900">{t('marketplace.cart.empty')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('marketplace.cart.emptyHint')}</p>
        <Link href="/businesses" className="btn-primary mt-6">
          {t('marketplace.cart.browse')}
        </Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(items);
  const fee = type === 'DELIVERY' ? business.deliveryFee : 0;
  const total = subtotal + fee;
  const belowMin = business.minOrderValue > 0 && subtotal < business.minOrderValue;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/login?redirect=/cart');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const lines = items.map(i => ({ productId: i.productId, quantity: i.quantity }));
      const products = await productsApi.cartProducts(lines.map(i => i.productId));
      if (pruneServices(products)) { notifySuccess(t('marketplace.cart.servicesRemoved')); return; }
      const currentCart = useCartStore.getState();
      if (currentCart.business?.id !== business.id || JSON.stringify(currentCart.items.map(i=>({productId:i.productId,quantity:i.quantity}))) !== JSON.stringify(lines)) {
        setError(t('marketplace.cart.changed'));
        return;
      }
      const order = await ordersApi.create({
        businessId: business.id,
        type,
        paymentMethod: payment,
        items: lines,
        deliveryAddress: type === 'DELIVERY' ? address.trim() : undefined,
        customerPhone: phone.trim() || undefined,
        customerNotes: notes.trim() || undefined,
        couponCode: coupon.trim() || undefined,
      });
      clear();
      notifySuccess(t('marketplace.checkout.placed', { number: order.number }));
      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(apiErrorMessage(err) ?? t('web.common.actionError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">{t('marketplace.cart.title')}</h1>
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">{business.name}</h2>
              <button type="button" onClick={clear} className="text-xs text-gray-500 hover:text-red-600">
                {t('marketplace.cart.clear')}
              </button>
            </div>
            <ul className="divide-y divide-gray-100">
              {items.map((item) => (
                <li key={item.productId} className="flex items-center gap-3 py-3">
                  <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Package className="m-4 h-6 w-6 text-gray-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{item.name}</p>
                    <p className="text-xs text-gray-500">{formatPrice(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" className="rounded-full border border-gray-300 p-1" onClick={() => setQuantity(item.productId, item.quantity - 1)} aria-label="-1">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm">{item.quantity}</span>
                    <button
                      type="button"
                      className="rounded-full border border-gray-300 p-1 disabled:opacity-30"
                      disabled={item.quantity >= item.maxQuantity}
                      onClick={() => setQuantity(item.productId, item.quantity + 1)}
                      aria-label="+1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="w-20 text-right text-sm font-medium">{formatPrice(item.price * item.quantity)}</span>
                  <button type="button" onClick={() => remove(item.productId)} className="p-1 text-gray-400 hover:text-red-600" aria-label={t('common.actions.delete')}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 rounded-xl bg-white p-5 text-sm shadow-sm">
            <h2 className="font-semibold text-gray-900">{t('marketplace.checkout.howToReceive')}</h2>
            <div className="flex gap-3">
              {(['PICKUP', 'DELIVERY'] as OrderType[])
                .filter((value) => (value === 'PICKUP' ? business.hasPickup : business.hasDelivery))
                .map((value) => (
                  <label key={value} className={`flex flex-1 cursor-pointer items-center gap-2 rounded-lg border p-3 ${type === value ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                    <input type="radio" name="type" checked={type === value} onChange={() => setType(value)} />
                    <span>
                      {t(`marketplace.orderType.${value}`)}
                      {value === 'DELIVERY' && (
                        <span className="block text-xs text-gray-500">
                          {business.deliveryFee > 0 ? formatPrice(business.deliveryFee) : t('marketplace.catalog.freeDelivery')}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
            </div>
            {type === 'DELIVERY' && (
              <label className="block">
                <span className="mb-1 block font-medium text-gray-700">{t('marketplace.checkout.address')}</span>
                <input className="input-field" required minLength={5} maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('marketplace.checkout.addressPlaceholder')} />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block font-medium text-gray-700">{t('marketplace.checkout.phone')}</span>
              <input className="input-field" type="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>

            <h2 className="pt-2 font-semibold text-gray-900">{t('marketplace.checkout.payment')}</h2>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((method) => (
                <label key={method} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 ${payment === method ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                  <input type="radio" name="payment" checked={payment === method} onChange={() => setPayment(method)} />
                  {t(`marketplace.paymentMethod.${method}`)}
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500">{t('marketplace.checkout.paymentHint')}</p>

            <label className="block">
              <span className="mb-1 block font-medium text-gray-700">{t('marketplace.checkout.notes')}</span>
              <textarea className="input-field" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('marketplace.checkout.notesPlaceholder')} />
            </label>
          </div>
        </div>

        <aside className="lg:col-span-2">
          <div className="sticky top-20 space-y-3 rounded-xl bg-white p-5 text-sm shadow-sm">
            <h2 className="font-semibold text-gray-900">{t('marketplace.checkout.summary')}</h2>
            <label className="block">
              <span className="mb-1 block text-gray-700">{t('marketplace.checkout.coupon')}</span>
              <input className="input-field font-mono uppercase" maxLength={30} value={coupon} onChange={(e) => setCoupon(e.target.value)} />
            </label>
            <dl className="space-y-1 border-t border-gray-100 pt-3">
              <div className="flex justify-between text-gray-600">
                <dt>{t('marketplace.order.subtotal')}</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              {type === 'DELIVERY' && (
                <div className="flex justify-between text-gray-600">
                  <dt>{t('marketplace.order.deliveryFee')}</dt>
                  <dd>{formatPrice(fee)}</dd>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-semibold text-gray-900">
                <dt>{t('marketplace.order.total')}</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
              {coupon.trim() && <p className="text-xs text-gray-500">{t('marketplace.checkout.couponHint')}</p>}
            </dl>
            {belowMin && (
              <p className="rounded-lg bg-accent-50 p-2 text-xs text-accent-900">
                {t('marketplace.checkout.belowMin', { value: formatPrice(business.minOrderValue) })}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700">
                {error}
              </p>
            )}
            <button type="submit" className="btn-primary w-full py-3" disabled={submitting || belowMin}>
              {submitting ? t('marketplace.checkout.placing') : user ? t('marketplace.checkout.place') : t('marketplace.checkout.loginToOrder')}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
