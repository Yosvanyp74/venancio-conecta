import apiClient from './client';
import type { Notification } from '../types';

export const notificationsApi = {
  // El backend devuelve { data, meta }; las pantallas trabajan con la lista.
  getAll: (params?: Record<string, unknown>) =>
    apiClient
      .get<{ data: Notification[] } | Notification[]>('/notifications', { params })
      .then((r) => (Array.isArray(r.data) ? r.data : (r.data.data ?? []))),

  getUnread: () =>
    apiClient
      .get<{ notifications: Notification[]; unreadCount: number }>('/notifications/unread')
      .then((r) => r.data),

  markAsRead: (id: string) =>
    apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),

  markAllAsRead: () =>
    apiClient.patch('/notifications/read-all').then((r) => r.data),

  // Registro del dispositivo para recibir push (token de Expo).
  registerDevice: (token: string, platform: 'ios' | 'android', deviceInfo?: Record<string, unknown>) =>
    apiClient.post('/notifications/devices', { token, platform, deviceInfo }).then((r) => r.data),

  unregisterDevice: (token: string) =>
    apiClient.delete('/notifications/devices', { data: { token } }).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/notifications/${id}`).then((r) => r.data),
};
