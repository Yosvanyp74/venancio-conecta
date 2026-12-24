import apiClient from './client';
import { prepareImage, type PickedImage } from '../utils/prepareImage';
import type {
  EventPeriod,
  JobApplication,
  MerchantBusiness,
  MerchantCoupon,
  MerchantJob,
  MerchantOrder,
  MerchantProduct,
  MerchantSummary,
  Page,
  ProductInput,
} from '@/types/merchant';
import { webUrl } from '@/utils/constants';
import type { BannerPlacement, BusinessAds, BusinessPlan, Event, OpenedPayment, OrderStatus, PaymentAppLink, PlanOffer, SubscriptionPlan } from '@/types';

export const merchantBusinessApi = {
  mine: async (): Promise<MerchantBusiness[]> => (await apiClient.get('/businesses/mine')).data,
  update: async (id: string, data: Record<string, unknown>): Promise<MerchantBusiness> =>
    (await apiClient.patch(`/businesses/${id}`, data)).data,
};

export const merchantPlanApi = {
  get: async (businessId: string): Promise<BusinessPlan> => (await apiClient.get(`/monetization/plans/${businessId}`)).data,
  /** Para quien aún no tiene negocio. */
  offer: async (): Promise<PlanOffer> => (await apiClient.get('/monetization/plans')).data,
  /** Abre el pago de un mes; se paga en la pantalla `Payment`. */
  buy: async (businessId: string, plan: SubscriptionPlan): Promise<OpenedPayment> => (await apiClient.post('/payments/plan', { businessId, plan })).data,
  cancelRenewal: async (businessId: string): Promise<void> => {
    await apiClient.post(`/payments/subscription/${businessId}/cancel`);
  },
};

export const merchantAdsApi = {
  get: async (businessId: string): Promise<BusinessAds> => (await apiClient.get(`/ads/business/${businessId}`)).data,
  buyBanner: async (data: {
    businessId: string; title: string; image: string; link: string | null; placement: BannerPlacement; firstDay: string; weeks: number;
  }): Promise<OpenedPayment> => (await apiClient.post('/payments/banner', data)).data,
};

/** Página para pagar algo ya abierto (plan, destacado o banner), con una clave temporal. */
export const paymentUrl = async (id: string): Promise<string> => webUrl(((await apiClient.post(`/payments/${id}/app-link`)).data as PaymentAppLink).url);

export const merchantOrdersApi = {
  summary: async (businessId: string): Promise<MerchantSummary> =>
    (await apiClient.get(`/orders/business/${businessId}/summary`)).data,
  list: async (
    businessId: string,
    params: { status?: OrderStatus; active?: boolean; page?: number; limit?: number },
  ): Promise<Page<MerchantOrder>> => (await apiClient.get(`/orders/business/${businessId}`, { params })).data,
  get: async (id: string): Promise<MerchantOrder> => (await apiClient.get(`/orders/${id}`)).data,
  updateStatus: async (
    id: string,
    body: { status: OrderStatus; internalNotes?: string; cancelReason?: string },
  ): Promise<MerchantOrder> => (await apiClient.patch(`/orders/${id}/status`, body)).data,
};

export const merchantProductsApi = {
  list: async (businessId: string): Promise<MerchantProduct[]> =>
    (await apiClient.get(`/products/manage/${businessId}`)).data,
  create: async (businessId: string, data: ProductInput): Promise<MerchantProduct> =>
    (await apiClient.post('/products', { ...data, businessId })).data,
  update: async (id: string, data: Partial<ProductInput>): Promise<MerchantProduct> =>
    (await apiClient.patch(`/products/${id}`, data)).data,
  adjustStock: async (id: string, delta: number): Promise<MerchantProduct> =>
    (await apiClient.patch(`/products/${id}/stock`, { delta })).data,
  remove: async (id: string) => {
    await apiClient.delete(`/products/${id}`);
  },
};

export const merchantCouponsApi = {
  list: async (businessId: string, status: string): Promise<Page<MerchantCoupon>> =>
    (await apiClient.get(`/coupons/manage/${businessId}`, { params: { status, limit: 100 } })).data,
  create: async (data: Record<string, unknown>): Promise<MerchantCoupon> => (await apiClient.post('/coupons', data)).data,
  update: async (id: string, data: Record<string, unknown>): Promise<MerchantCoupon> =>
    (await apiClient.patch(`/coupons/${id}`, data)).data,
  remove: async (id: string) => {
    await apiClient.delete(`/coupons/${id}`);
  },
};

export const merchantJobsApi = {
  list: async (businessId: string, status: string): Promise<Page<MerchantJob>> =>
    (await apiClient.get(`/jobs/manage/${businessId}`, { params: { status, limit: 100 } })).data,
  create: async (data: Record<string, unknown>): Promise<MerchantJob> => (await apiClient.post('/jobs', data)).data,
  update: async (id: string, data: Record<string, unknown>): Promise<MerchantJob> =>
    (await apiClient.patch(`/jobs/${id}`, data)).data,
  applications: async (jobId: string): Promise<Page<JobApplication>> =>
    (await apiClient.get(`/jobs/${jobId}/applications`, { params: { limit: 100 } })).data,
  updateApplication: async (applicationId: string, status: string) => {
    await apiClient.patch(`/jobs/applications/${applicationId}/status`, { status });
  },
};

export const merchantEventsApi = {
  list: async (businessId: string, period: EventPeriod): Promise<Page<Event>> =>
    (await apiClient.get(`/events/manage/${businessId}`, { params: { period, limit: 100 } })).data,
  create: async (data: Record<string, unknown>): Promise<Event> => (await apiClient.post('/events', data)).data,
  update: async (id: string, data: Record<string, unknown>): Promise<Event> =>
    (await apiClient.patch(`/events/${id}`, data)).data,
};

export type MerchantImageFolder = 'products' | 'businesses' | 'events' | 'banners';

/** Sube una imagen local (uri del selector) y devuelve la URL pública. */
export async function uploadMerchantImage(
  asset: PickedImage,
  folder: MerchantImageFolder,
): Promise<string> {
  const form = new FormData();
  form.append('file', (await prepareImage(asset)) as any);
  const { data } = await apiClient.post<{ url: string }>('/uploads/image', form, { params: { folder } });
  return data.url;
}
