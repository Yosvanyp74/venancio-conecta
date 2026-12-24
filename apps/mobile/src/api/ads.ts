import apiClient from './client';
import type { AdBanner, BannerPlacement, HighlightOptions, OpenedPayment } from '../types';

export const adsApi = {
  banner: (placement: BannerPlacement) =>
    apiClient.get<{ banner: AdBanner | null }>('/ads/banner', { params: { placement } }).then((r) => r.data.banner),
  /** Recuento para el anunciante: si falla, no hay nada que contarle a quien mira. */
  track: (id: string, kind: 'view' | 'click') => {
    apiClient.post(`/ads/banner/${id}/${kind}`).catch((error) => console.warn('[ads]', error));
  },
  highlightOptions: () => apiClient.get<HighlightOptions>('/ads/highlights/options').then((r) => r.data),
  /** Abre el pago; se paga en la pantalla `Payment`. */
  buyHighlight: (kind: 'listing' | 'job', id: string, days: number) =>
    apiClient.post<OpenedPayment>('/payments/highlight', { [kind === 'job' ? 'jobId' : 'listingId']: id, days }).then((r) => r.data),
};
