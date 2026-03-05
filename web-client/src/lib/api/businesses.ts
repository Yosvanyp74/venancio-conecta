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
