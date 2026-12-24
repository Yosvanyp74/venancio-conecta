'use client';

import { BusinessLayout } from '@/components/layout/BusinessLayout';
import { PaymentResult } from '@/components/payments/PaymentResult';
import { useBusinessStore } from '@/lib/store/businessStore';

export default function PaymentPage({ params }: { params: { id: string } }) {
  const email = useBusinessStore((s) => s.user?.email);
  return (
    <BusinessLayout>
      <PaymentResult id={params.id} email={email} backHref={(payment) => (payment.type === 'PLAN' ? '/plan' : '/ads')} />
    </BusinessLayout>
  );
}
