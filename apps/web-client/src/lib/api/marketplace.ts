import apiClient from './client';
import type { CreateOrderRequest, Order, PaginatedResponse, Product, ProductHit } from '@/types';

export const productsApi = {
  byBusiness: async (businessId: string): Promise<PaginatedResponse<Product>> =>
    (await apiClient.get('/products', { params: { businessId, limit: 100 } })).data,
  /** Productos rebajados de la ciudad (con precio anterior). */
  onSale: async (limit: number): Promise<PaginatedResponse<ProductHit>> =>
    (await apiClient.get('/products', { params: { onSale: 'true', limit } })).data,
};

export const ordersApi = {
  create: async (data: CreateOrderRequest): Promise<Order> => (await apiClient.post('/orders', data)).data,
  mine: async (page = 1): Promise<PaginatedResponse<Order>> =>
    (await apiClient.get('/orders/mine', { params: { page, limit: 20 } })).data,
  get: async (id: string): Promise<Order> => (await apiClient.get(`/orders/${id}`)).data,
  cancel: async (id: string, reason?: string): Promise<Order> =>
    (await apiClient.patch(`/orders/${id}/cancel`, { reason })).data,
};

// Mensaje del backend (p. ej. "Stock insuficiente para ..."), si lo hay.
export function apiErrorMessage(error: unknown): string | undefined {
  const message = (error as any)?.response?.data?.message;
  if (Array.isArray(message)) return message.join('. ');
  return typeof message === 'string' ? message : undefined;
}
