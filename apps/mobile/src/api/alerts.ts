import apiClient from './client';
import type { CreateAlertRequest, SavedAlert } from '../types';

export const alertsApi = {
  mine: () => apiClient.get<SavedAlert[]>('/alerts').then((r) => r.data),
  create: (data: CreateAlertRequest) => apiClient.post<SavedAlert>('/alerts', data).then((r) => r.data),
  remove: (id: string) => apiClient.delete(`/alerts/${id}`).then((r) => r.data),
};
