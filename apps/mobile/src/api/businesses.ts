import apiClient from './client';
import type {
  Business, PaginatedResponse, CreateBusinessRequest,
} from '../types';

export const businessesApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Business>>('/businesses', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Business>(`/businesses/${id}`).then((r) => r.data),

  getBySlug: (slug: string) =>
    apiClient.get<Business>(`/businesses/slug/${slug}`).then((r) => r.data),

  create: (data: CreateBusinessRequest) =>
    apiClient.post<Business>('/businesses', data).then((r) => r.data),

  update: (id: string, data: Partial<CreateBusinessRequest>) =>
    apiClient.patch<Business>(`/businesses/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/businesses/${id}`).then((r) => r.data),

  follow: (id: string) =>
    apiClient.post(`/businesses/${id}/follow`).then((r) => r.data),

  unfollow: (id: string) =>
    apiClient.delete(`/businesses/${id}/follow`).then((r) => r.data),

  getStats: (id: string) =>
    apiClient.get(`/businesses/${id}/stats`).then((r) => r.data),
};
