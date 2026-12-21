import apiClient from './client';
import type { Event, PaginatedResponse } from '@/types';

export const eventsApi = {
  getAll: async (params?: Record<string, string | number>): Promise<PaginatedResponse<Event>> => {
    const res = await apiClient.get('/events', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Event> => {
    const res = await apiClient.get(`/events/${id}`);
    return res.data;
  },

  rsvp: async (id: string, status: string): Promise<void> => {
    await apiClient.post(`/events/${id}/rsvp`, { status });
  },
};
