import apiClient from './client';
import type { Notification } from '@/types';

export const notificationsApi = {
  getAll: async (page = 1): Promise<{ data: Notification[]; meta: any }> => {
    const res = await apiClient.get('/notifications', { params: { page } });
    return res.data;
  },

  getUnread: async (): Promise<{ notifications: Notification[]; unreadCount: number }> => {
    const res = await apiClient.get('/notifications/unread');
    return res.data;
  },

  markAsRead: async (id: string): Promise<void> => {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.patch('/notifications/read-all');
  },
};
