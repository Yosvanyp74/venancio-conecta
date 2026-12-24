import apiClient from './client';
import type { AdBanner, BannerPlacement } from '../types';

export const adsApi = {
  banner: (placement: BannerPlacement) =>
    apiClient.get<{ banner: AdBanner | null }>('/ads/banner', { params: { placement } }).then((r) => r.data.banner),
  /** Recuento para el anunciante: si falla, no hay nada que contarle a quien mira. */
  track: (id: string, kind: 'view' | 'click') => {
    apiClient.post(`/ads/banner/${id}/${kind}`).catch((error) => console.warn('[ads]', error));
  },
};
