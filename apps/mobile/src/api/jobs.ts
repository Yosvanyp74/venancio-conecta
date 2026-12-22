import apiClient from './client';
import type { DayJobApplicant, DayJobRequest, Job, PaginatedResponse } from '../types';

export const jobsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Job>>('/jobs', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Job>(`/jobs/${id}`).then((r) => r.data),

  apply: (id: string, data: { coverLetter?: string; resumeUrl?: string }) =>
    apiClient.post(`/jobs/${id}/apply`, data).then((r) => r.data),

  getMyApplication: (id: string) =>
    apiClient.get<{ status: string | null }>(`/jobs/${id}/my-application`).then((r) => r.data),
};

/** Trabajos por días: los publica cualquier persona, sin negocio. */
export const dayJobsApi = {
  mine: () => apiClient.get<Job[]>('/jobs/mine').then((r) => r.data),
  create: (data: DayJobRequest) => apiClient.post<Job>('/jobs/day', data).then((r) => r.data),
  update: (id: string, data: DayJobRequest) => apiClient.patch<Job>(`/jobs/day/${id}`, data).then((r) => r.data),
  close: (id: string) => apiClient.post<Job>(`/jobs/day/${id}/close`).then((r) => r.data),
  reopen: (id: string) => apiClient.post<Job>(`/jobs/day/${id}/reopen`).then((r) => r.data),
  applicants: (id: string) =>
    apiClient.get<PaginatedResponse<DayJobApplicant>>(`/jobs/${id}/applications`, { params: { limit: 100 } }).then((r) => r.data),
  answer: (applicationId: string, status: 'ACCEPTED' | 'REJECTED') =>
    apiClient.patch(`/jobs/applications/${applicationId}/status`, { status }).then((r) => r.data),
};
