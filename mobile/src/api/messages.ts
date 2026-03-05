import apiClient from './client';
import type { Message, Conversation, SendMessageRequest } from '../types';

export const messagesApi = {
  getConversations: () =>
    apiClient.get<Conversation[]>('/messages/conversations').then((r) => r.data),

  getConversation: (userId: string, params?: Record<string, unknown>) =>
    apiClient.get<Message[]>(`/messages/conversation/${userId}`, { params }).then((r) => r.data),

  send: (data: SendMessageRequest) =>
    apiClient.post<Message>('/messages', data).then((r) => r.data),

  markAsRead: (id: string) =>
    apiClient.patch(`/messages/${id}/read`).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/messages/${id}`).then((r) => r.data),

  getUnreadCount: () =>
    apiClient.get<{ count: number }>('/messages/unread-count').then((r) => r.data),
};
