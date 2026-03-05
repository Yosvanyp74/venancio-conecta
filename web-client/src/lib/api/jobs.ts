import apiClient from './client';
import type { Job, PaginatedResponse } from '@/types';

export const jobsApi = {
  getAll: async (params?: Record<string, string | number>): Promise<PaginatedResponse<Job>> => {
    const res = await apiClient.get('/jobs', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Job> => {
    const res = await apiClient.get(`/jobs/${id}`);
    return res.data;
  },

  apply: async (id: string, data: { coverLetter?: string; resume?: string }): Promise<void> => {
    await apiClient.post(`/jobs/${id}/apply`, data);
  },
};
