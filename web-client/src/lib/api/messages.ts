import apiClient from './client';
import type { Message, Conversation } from '@/types';

export const messagesApi = {
  // El backend devuelve { data: [{ partner, lastMessage: {...}, unreadCount }], meta }.
  getConversations: async (): Promise<Conversation[]> => {
    const res = await apiClient.get('/messages/conversations');
    return (res.data.data ?? []).map((c: any) => ({
      id: c.partner?.id,
      otherUser: c.partner,
      lastMessage: c.lastMessage?.content ?? '',
      lastMessageDate: c.lastMessage?.createdAt,
      unreadCount: c.unreadCount ?? 0,
    }));
  },

  // Orden cronológico (antiguos primero). Leer la conversación ya marca los mensajes como leídos.
  getConversation: async (userId: string, page = 1): Promise<Message[]> => {
    const res = await apiClient.get(`/messages/conversation/${userId}`, { params: { page } });
    return res.data.data ?? [];
  },

  send: async (data: { receiverId: string; content: string; type?: string }): Promise<Message> => {
    const res = await apiClient.post('/messages', data);
    return res.data;
  },

  getUnreadCount: async (): Promise<{ count: number }> => {
    const res = await apiClient.get('/messages/unread-count');
    return res.data;
  },
};
