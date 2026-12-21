import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { merchantBusinessApi } from '@/api/merchant';
import { useAuthStore } from '@/store/authStore';
import { useMerchantStore } from '@/store/merchantStore';

/** Negocios del usuario. Quien tenga al menos uno ve la pestaña del comerciante. */
export function useMyBusinesses() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id);
  const hydrate = useMerchantStore((s) => s.hydrate);
  const hydrated = useMerchantStore((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);
  return useQuery({
    queryKey: ['merchant', 'businesses', userId], // por usuario: al cambiar de cuenta no se reutiliza la lista anterior
    queryFn: merchantBusinessApi.mine,
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}

/** Negocio activo (el último elegido, o el primero). */
export function useCurrentBusiness() {
  const { data: businesses = [], ...rest } = useMyBusinesses();
  const selectedId = useMerchantStore((s) => s.selectedId);
  const business = businesses.find((b) => b.id === selectedId) ?? businesses[0] ?? null;
  return { business, businesses, ...rest };
}
