import apiClient from './client';
import type { Event, MyRsvp, PaginatedResponse } from '@/types';

export const eventsApi = {
  getAll: async (params?: Record<string, string | number | boolean>): Promise<PaginatedResponse<Event>> => {
    const res = await apiClient.get('/events', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Event> => {
    const res = await apiClient.get(`/events/${id}`);
    return res.data;
  },

  getMyRsvp: async (id: string): Promise<MyRsvp> => {
    const res = await apiClient.get(`/events/${id}/rsvp`);
    return res.data;
  },

  rsvp: async (id: string, status: string): Promise<void> => {
    await apiClient.post(`/events/${id}/rsvp`, { status });
  },
};
