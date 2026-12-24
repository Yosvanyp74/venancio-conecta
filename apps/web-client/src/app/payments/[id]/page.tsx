'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { PaymentResult } from '@/components/payments/PaymentResult';
import { useAuthStore } from '@/lib/store/authStore';

export default function PaymentPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();

  useEffect(() => {
    if (isInitialized && !user) router.push(`/login?redirect=/payments/${params.id}`);
  }, [isInitialized, user, router, params.id]);

  if (!user) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  return (
    <div className="px-4 py-10">
      <PaymentResult id={params.id} email={user.email} backHref={() => '/profile/listings'} />
    </div>
  );
}
