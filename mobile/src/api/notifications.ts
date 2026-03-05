import apiClient from './client';
import type { Notification } from '../types';

export const notificationsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<Notification[]>('/notifications', { params }).then((r) => r.data),

  getUnread: () =>
    apiClient.get<Notification[]>('/notifications/unread').then((r) => r.data),

  markAsRead: (id: string) =>
    apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),

  markAllAsRead: () =>
    apiClient.patch('/notifications/read-all').then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/notifications/${id}`).then((r) => r.data),
};
