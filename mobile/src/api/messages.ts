import apiClient from './client';
import type { Message, Conversation, SendMessageRequest } from '../types';

export const messagesApi = {
  // El backend devuelve { data: [{ partner, lastMessage: {...}, unreadCount }], meta }.
  getConversations: () =>
    apiClient.get('/messages/conversations').then((r): Conversation[] =>
      (r.data.data ?? []).map((c: any) => ({
        otherUser: c.partner,
        lastMessage: c.lastMessage?.content ?? '',
        lastMessageDate: c.lastMessage?.createdAt,
        unreadCount: c.unreadCount ?? 0,
      })),
    ),

  // La lista del chat está invertida (más nuevo primero); el backend responde en orden cronológico.
  // Leer la conversación ya marca los mensajes como leídos.
  getConversation: (userId: string, params?: Record<string, unknown>) =>
    apiClient
      .get('/messages/conversation/' + userId, { params })
      .then((r): Message[] => [...(r.data.data ?? [])].reverse()),

  send: (data: SendMessageRequest) =>
    apiClient.post<Message>('/messages', data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/messages/${id}`).then((r) => r.data),

  getUnreadCount: () =>
    apiClient.get<{ count: number }>('/messages/unread-count').then((r) => r.data),
};
