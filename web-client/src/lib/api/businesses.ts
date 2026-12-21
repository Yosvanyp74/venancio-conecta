import apiClient from './client';
import type { Business, PaginatedResponse } from '@/types';

export const businessesApi = {
  getAll: async (params?: Record<string, string | number>): Promise<PaginatedResponse<Business>> => {
    const res = await apiClient.get('/businesses', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Business> => {
    const res = await apiClient.get(`/businesses/${id}`);
    return res.data;
  },

  getBySlug: async (slug: string): Promise<Business> => {
    const res = await apiClient.get(`/businesses/slug/${encodeURIComponent(slug)}`);
    return res.data;
  },

  /** Abre un negocio por slug (URL amigable) o por id (enlaces antiguos): prueba primero lo más probable y cae en el otro si no existe. */
  getByIdOrSlug: async function (idOrSlug: string): Promise<Business> {
    const looksLikeId = /^c[a-z0-9]{24}$/.test(idOrSlug);
    const attempts = looksLikeId ? [this.getById, this.getBySlug] : [this.getBySlug, this.getById];
    try {
      return await attempts[0](idOrSlug);
    } catch (error) {
      if ((error as { response?: { status?: number } })?.response?.status !== 404) throw error;
      return attempts[1](idOrSlug);
    }
  },

  create: async (data: Record<string, unknown>): Promise<Business> => {
    const res = await apiClient.post('/businesses', data);
    return res.data;
  },

  update: async (id: string, data: Record<string, unknown>): Promise<Business> => {
    const res = await apiClient.patch(`/businesses/${id}`, data);
    return res.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/businesses/${id}`);
  },

  follow: async (id: string): Promise<void> => {
    await apiClient.post(`/businesses/${id}/follow`);
  },

  unfollow: async (id: string): Promise<void> => {
    await apiClient.delete(`/businesses/${id}/follow`);
  },
};
