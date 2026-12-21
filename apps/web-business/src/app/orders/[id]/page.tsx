'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { OrderDetail } from '@/components/orders/OrderDetail';
import { ordersApi } from '@/lib/api/merchant';

// Destino de las notificaciones de pedido (actionUrl = /orders/:id)
function OrderPageContent() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['orders', 'detail', id], queryFn: () => ordersApi.get(id) });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" /> {t('marketplace.merchant.nav.orders')}
      </Link>
      {isLoading ? (
        <LoadingSpinner size="lg" className="py-20" />
      ) : isError || !data ? (
        <div className="card text-center text-sm text-gray-600">
          {t('marketplace.merchant.errors.load')}{' '}
          <button className="underline" onClick={() => refetch()}>
            {t('web.common.retry')}
          </button>
        </div>
      ) : (
        <div className="card">
          <h1 className="mb-4 text-xl font-bold text-gray-900">{t('marketplace.order.number', { number: data.number })}</h1>
          <OrderDetail key={data.status} order={data} onChanged={() => refetch()} />
        </div>
      )}
    </div>
  );
}

export default function OrderPage() {
  return (
    <BusinessLayout>
      <OrderPageContent />
    </BusinessLayout>
  );
}
