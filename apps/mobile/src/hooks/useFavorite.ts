import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listingsApi } from '@/api/listings';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuthStore } from '@/store/authStore';
import type { Listing } from '@/types';

const IDS_KEY = ['favoriteIds'];

/**
 * Estado del corazón de un anuncio. Los ids de favoritos se piden una vez y se comparten entre
 * tarjetas y detalle, así el cambio se ve a la vez en todas las pantallas.
 */
export function useFavorite(listing?: Pick<Listing, 'id' | 'userId'>) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const requireAuth = useRequireAuth();
  const myId = useAuthStore((s) => s.user?.id);
  const { data: ids, refetch } = useQuery({ queryKey: IDS_KEY, queryFn: listingsApi.getFavoriteIds, enabled: !!myId });

  const id = listing?.id ?? '';
  const isFavorite = !!ids?.includes(id);
  const isOwn = !!myId && listing?.userId === myId;

  const { mutate, isPending } = useMutation({
    mutationFn: (add: boolean) => (add ? listingsApi.favorite(id) : listingsApi.unfavorite(id)),
    // Se marca al tocar, sin esperar a la red; si falla, se vuelve atrás.
    onMutate: async (add) => {
      await queryClient.cancelQueries({ queryKey: IDS_KEY });
      queryClient.setQueryData<string[]>(IDS_KEY, (prev = []) =>
        add ? [...prev.filter((x) => x !== id), id] : prev.filter((x) => x !== id),
      );
    },
    onError: (_error, add) => {
      queryClient.setQueryData<string[]>(IDS_KEY, (prev = []) =>
        add ? prev.filter((x) => x !== id) : [...prev, id],
      );
      Alert.alert(t('mobile.common.error'), t('mobile.listingDetail.favoriteFailed'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: IDS_KEY });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  return {
    isFavorite,
    isOwn,
    // Lo propio no se guarda en favoritos (la API tampoco lo acepta).
    canFavorite: !isOwn || isFavorite,
    toggle: () =>
      requireAuth(async () => {
        if (isPending) return;
        // Si la lista aún no llegó (o falló), se pide ahora para saber si toca añadir o quitar.
        const current = ids ?? (await refetch()).data;
        if (!current) {
          Alert.alert(t('mobile.common.error'), t('mobile.listingDetail.favoriteFailed'));
          return;
        }
        mutate(!current.includes(id));
      }),
  };
}
