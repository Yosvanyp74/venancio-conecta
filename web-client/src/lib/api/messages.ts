import apiClient from './client';
import type { Message, Conversation } from '@/types';

export const messagesApi = {
  getConversations: async (): Promise<Conversation[]> => {
    const res = await apiClient.get('/messages/conversations');
    return res.data;
  },

  getConversation: async (userId: string, page = 1): Promise<Message[]> => {
    const res = await apiClient.get(`/messages/conversation/${userId}`, { params: { page } });
    return res.data;
  },

  send: async (data: { receiverId: string; content: string; type?: string }): Promise<Message> => {
    const res = await apiClient.post('/messages', data);
    return res.data;
  },

  markAsRead: async (senderId: string): Promise<void> => {
    await apiClient.patch(`/messages/${senderId}/read`);
  },

  getUnreadCount: async (): Promise<{ count: number }> => {
    const res = await apiClient.get('/messages/unread-count');
    return res.data;
  },
};
