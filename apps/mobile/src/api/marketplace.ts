import apiClient from './client';
import type { CreateOrderRequest, Order, PaginatedResponse, Product } from '@/types';

export const productsApi = {
  /** Revalida también carritos antiguos; un 404 queda a cargo de la validación del pedido. */
  cartProducts: async (ids: string[]): Promise<Product[]> => {
    const products = await Promise.all(ids.map(async id => {
      try { return (await apiClient.get<Product>('/products/' + encodeURIComponent(id))).data; }
      catch (error) {
        if ((error as { response?: { status?: number } }).response?.status === 404) return null;
        throw error;
      }
    }));
    return products.filter((p): p is Product => p !== null);
  },
  byBusiness: async (businessId: string): Promise<PaginatedResponse<Product>> =>
    (await apiClient.get('/products', { params: { businessId, limit: 100 } })).data,
};

export const ordersApi = {
  create: async (data: CreateOrderRequest): Promise<Order> => (await apiClient.post('/orders', data)).data,
  mine: async (page = 1): Promise<PaginatedResponse<Order>> =>
    (await apiClient.get('/orders/mine', { params: { page, limit: 20 } })).data,
  get: async (id: string): Promise<Order> => (await apiClient.get(`/orders/${id}`)).data,
  cancel: async (id: string, reason?: string): Promise<Order> =>
    (await apiClient.patch(`/orders/${id}/cancel`, { reason })).data,
};

/** Mensaje de validación del backend (p. ej. stock insuficiente), si lo hay. */
export function apiErrorMessage(error: unknown): string | undefined {
  const message = (error as any)?.response?.data?.message;
  if (Array.isArray(message)) return message.join('. ');
  return typeof message === 'string' ? message : undefined;
}
