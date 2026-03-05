import apiClient from './client';
import type { Review, PaginatedResponse, CreateReviewRequest } from '../types';

export const reviewsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Review>>('/reviews', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Review>(`/reviews/${id}`).then((r) => r.data),

  create: (data: CreateReviewRequest) =>
    apiClient.post<Review>('/reviews', data).then((r) => r.data),

  update: (id: string, data: Partial<CreateReviewRequest>) =>
    apiClient.patch<Review>(`/reviews/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/reviews/${id}`).then((r) => r.data),

  markHelpful: (id: string) =>
    apiClient.post(`/reviews/${id}/helpful`).then((r) => r.data),

  respond: (id: string, response: string) =>
    apiClient.post(`/reviews/${id}/respond`, { response }).then((r) => r.data),
};
