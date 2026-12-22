import apiClient from './client';
import type { DayJobApplicant, DayJobRequest, Job, PaginatedResponse } from '@/types';

export const jobsApi = {
  getAll: async (params?: Record<string, string | number>): Promise<PaginatedResponse<Job>> => {
    const res = await apiClient.get('/jobs', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Job> => {
    const res = await apiClient.get(`/jobs/${id}`);
    return res.data;
  },

  apply: async (id: string, data: { coverLetter?: string; resumeUrl?: string }): Promise<void> => {
    await apiClient.post(`/jobs/${id}/apply`, data);
  },

  getMyApplication: async (id: string): Promise<{ status: string | null }> => (await apiClient.get(`/jobs/${id}/my-application`)).data,
};

/** Trabajos por días: los publica cualquier persona, sin negocio. */
export const dayJobsApi = {
  mine: async (): Promise<Job[]> => (await apiClient.get('/jobs/mine')).data,
  create: async (data: DayJobRequest): Promise<Job> => (await apiClient.post('/jobs/day', data)).data,
  update: async (id: string, data: DayJobRequest): Promise<Job> => (await apiClient.patch(`/jobs/day/${id}`, data)).data,
  setOpen: async (id: string, open: boolean): Promise<Job> => (await apiClient.post(`/jobs/day/${id}/${open ? 'reopen' : 'close'}`)).data,
  applicants: async (id: string): Promise<PaginatedResponse<DayJobApplicant>> =>
    (await apiClient.get(`/jobs/${id}/applications`, { params: { limit: 100 } })).data,
  answer: async (applicationId: string, status: 'ACCEPTED' | 'REJECTED'): Promise<void> => {
    await apiClient.patch(`/jobs/applications/${applicationId}/status`, { status });
  },
};
