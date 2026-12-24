import apiClient from './client';
import type { AdBanner, BannerPlacement, HighlightOptions } from '@/types';

export const adsApi = {
  banner: async (placement: BannerPlacement): Promise<AdBanner | null> => (await apiClient.get('/ads/banner', { params: { placement } })).data.banner,
  /** Recuento para el anunciante: si falla, no hay nada que contarle a quien mira. */
  track: (id: string, kind: 'view' | 'click') => {
    apiClient.post(`/ads/banner/${id}/${kind}`).catch((error) => console.warn('[ads]', error));
  },
  highlightOptions: async (): Promise<HighlightOptions> => (await apiClient.get('/ads/highlights/options')).data,
};
