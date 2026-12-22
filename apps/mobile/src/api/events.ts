import apiClient from './client';
import type { Event, MyRsvp, PaginatedResponse } from '../types';

export const eventsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Event>>('/events', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Event>(`/events/${id}`).then((r) => r.data),

  create: (data: Record<string, unknown>) =>
    apiClient.post<Event>('/events', data).then((r) => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch<Event>(`/events/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/events/${id}`).then((r) => r.data),

  getMyRsvp: (id: string) =>
    apiClient.get<MyRsvp>(`/events/${id}/rsvp`).then((r) => r.data),

  rsvp: (id: string, status: string) =>
    apiClient.post(`/events/${id}/rsvp`, { status }).then((r) => r.data),

  cancelRsvp: (id: string) =>
    apiClient.delete(`/events/${id}/rsvp`).then((r) => r.data),

  getAttendees: (id: string) =>
    apiClient.get(`/events/${id}/attendees`).then((r) => r.data),
};
