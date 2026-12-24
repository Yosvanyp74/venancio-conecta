import apiClient from './client';
import type {
  AuthResponse,
  Business,
  BusinessAds,
  BannerPlacement,
  BusinessPlan,
  Coupon,
  Event,
  EventPeriod,
  Job,
  JobApplication,
  Order,
  OrderStatus,
  OpenedPayment,
  PayInput,
  Paginated,
  Payment,
  Product,
  SubscriptionPlan,
  Summary,
  User,
} from '@/types';

export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> =>
    (await apiClient.post('/auth/login', { email, password })).data,
  me: async (): Promise<User> => (await apiClient.get('/auth/me')).data,
  setLanguage: async (language: 'pt' | 'es') => {
    await apiClient.patch('/users/profile', { language });
  },
  logout: async () => {
    await apiClient.post('/auth/logout');
  },
};

export const businessApi = {
  mine: async (): Promise<Business[]> => (await apiClient.get('/businesses/mine')).data,
  update: async (id: string, data: Partial<Business> & Record<string, unknown>): Promise<Business> =>
    (await apiClient.patch(`/businesses/${id}`, data)).data,
};

export const planApi = {
  get: async (businessId: string): Promise<BusinessPlan> => (await apiClient.get(`/monetization/plans/${businessId}`)).data,
  ads: async (businessId: string): Promise<BusinessAds> => (await apiClient.get(`/ads/business/${businessId}`)).data,
};

export const paymentsApi = {
  highlight: async (jobId: string, days: number): Promise<OpenedPayment> => (await apiClient.post('/payments/highlight', { jobId, days })).data,
  banner: async (data: {
    businessId: string; title: string; image: string; link: string | null; placement: BannerPlacement; firstDay: string; weeks: number;
  }): Promise<OpenedPayment> => (await apiClient.post('/payments/banner', data)).data,
  plan: async (businessId: string, plan: SubscriptionPlan): Promise<OpenedPayment> => (await apiClient.post('/payments/plan', { businessId, plan })).data,
  subscribe: async (businessId: string, plan: SubscriptionPlan, payerEmail: string): Promise<{ checkoutUrl: string }> =>
    (await apiClient.post('/payments/subscription', { businessId, plan, payerEmail })).data,
  cancelSubscription: async (businessId: string) => {
    await apiClient.post(`/payments/subscription/${businessId}/cancel`);
  },
  history: async (businessId: string): Promise<Payment[]> => (await apiClient.get(`/payments/business/${businessId}`)).data,
  pay: async (id: string, input: PayInput): Promise<Payment> => (await apiClient.post(`/payments/${id}/pay`, input)).data,
  get: async (id: string): Promise<Payment> => (await apiClient.get(`/payments/${id}`)).data,
};

export const ordersApi = {
  summary: async (businessId: string): Promise<Summary> =>
    (await apiClient.get(`/orders/business/${businessId}/summary`)).data,
  list: async (
    businessId: string,
    params: { status?: OrderStatus; active?: boolean; page?: number; limit?: number },
  ): Promise<Paginated<Order>> => (await apiClient.get(`/orders/business/${businessId}`, { params })).data,
  get: async (id: string): Promise<Order> => (await apiClient.get(`/orders/${id}`)).data,
  updateStatus: async (
    id: string,
    body: { status: OrderStatus; internalNotes?: string; cancelReason?: string },
  ): Promise<Order> => (await apiClient.patch(`/orders/${id}/status`, body)).data,
};

export type ProductInput = Omit<Product, 'id' | 'businessId' | 'order' | 'price' | 'compareAtPrice'> & {
  price: number;
  compareAtPrice?: number | null;
};

export const productsApi = {
  list: async (businessId: string, search?: string): Promise<Product[]> =>
    (await apiClient.get(`/products/manage/${businessId}`, { params: { search: search || undefined } })).data,
  create: async (businessId: string, data: ProductInput): Promise<Product> =>
    (await apiClient.post('/products', { ...data, businessId })).data,
  update: async (id: string, data: Partial<ProductInput>): Promise<Product> =>
    (await apiClient.patch(`/products/${id}`, data)).data,
  adjustStock: async (id: string, delta: number): Promise<Product> =>
    (await apiClient.patch(`/products/${id}/stock`, { delta })).data,
  remove: async (id: string) => {
    await apiClient.delete(`/products/${id}`);
  },
};

export const uploadsApi = {
  image: async (file: File, folder: 'products' | 'businesses' | 'events' | 'banners' = 'products'): Promise<string> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post('/uploads/image', form, {
      params: { folder },
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.url;
  },
};

export const couponsApi = {
  list: async (businessId: string, status?: string): Promise<Paginated<Coupon>> =>
    (await apiClient.get(`/coupons/manage/${businessId}`, { params: { status: status || undefined, limit: 100 } })).data,
  create: async (data: Record<string, unknown>): Promise<Coupon> => (await apiClient.post('/coupons', data)).data,
  update: async (id: string, data: Record<string, unknown>): Promise<Coupon> =>
    (await apiClient.patch(`/coupons/${id}`, data)).data,
  remove: async (id: string) => {
    await apiClient.delete(`/coupons/${id}`);
  },
};

export const eventsApi = {
  list: async (businessId: string, period: EventPeriod): Promise<Paginated<Event>> =>
    (await apiClient.get(`/events/manage/${businessId}`, { params: { period, limit: 100 } })).data,
  create: async (data: Record<string, unknown>): Promise<Event> => (await apiClient.post('/events', data)).data,
  update: async (id: string, data: Record<string, unknown>): Promise<Event> =>
    (await apiClient.patch(`/events/${id}`, data)).data,
};

export const jobsApi = {
  list: async (businessId: string, status?: string): Promise<Paginated<Job>> =>
    (await apiClient.get(`/jobs/manage/${businessId}`, { params: { status: status || undefined, limit: 100 } })).data,
  create: async (data: Record<string, unknown>): Promise<Job> => (await apiClient.post('/jobs', data)).data,
  update: async (id: string, data: Record<string, unknown>): Promise<Job> =>
    (await apiClient.patch(`/jobs/${id}`, data)).data,
  applications: async (jobId: string): Promise<Paginated<JobApplication>> =>
    (await apiClient.get(`/jobs/${jobId}/applications`, { params: { limit: 100 } })).data,
  updateApplication: async (applicationId: string, status: string) => {
    await apiClient.patch(`/jobs/applications/${applicationId}/status`, { status });
  },
};
