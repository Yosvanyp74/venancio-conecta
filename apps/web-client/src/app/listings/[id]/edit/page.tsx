'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ListingForm } from '@/components/listings/ListingForm';
import { listingsApi } from '@/lib/api/listings';
import { useRequireLogin } from '@/lib/useRequireLogin';

export default function EditListingPage() {
  const { t } = useTranslation();
  const id = useParams().id as string;
  const user = useRequireLogin();
  // Siempre los datos actuales: nada de una copia guardada.
  const { data: listing, isPending, error, refetch } = useQuery({
    queryKey: ['listing', id, 'edit'],
    queryFn: () => listingsApi.getById(id),
    enabled: !!user,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (isPending) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (listing && listing.userId === user?.id) return <ListingForm listing={listing} />;
  const missing = !!listing || (isAxiosError(error) && error.response?.status === 404);
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <ErrorMessage message={missing ? t('common.editListing.notFound') : undefined} onRetry={missing ? undefined : refetch} />
    </div>
  );
}
