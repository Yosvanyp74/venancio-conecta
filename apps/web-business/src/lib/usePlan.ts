'use client';

import { useQuery } from '@tanstack/react-query';
import { planApi } from '@/lib/api/merchant';
import { useCurrentBusiness } from '@/lib/store/businessStore';

/** Plan del negocio actual; `enabled: false` mientras la administración tenga los planes apagados. */
export function usePlan() {
  const business = useCurrentBusiness();
  return useQuery({ queryKey: ['plan', business?.id], queryFn: () => planApi.get(business!.id), enabled: !!business, staleTime: 0 });
}

/** Publicidad del negocio actual; `enabled: false` mientras destacados y banners estén apagados. */
export function useAds() {
  const business = useCurrentBusiness();
  return useQuery({ queryKey: ['ads', business?.id], queryFn: () => planApi.ads(business!.id), enabled: !!business, staleTime: 0 });
}
