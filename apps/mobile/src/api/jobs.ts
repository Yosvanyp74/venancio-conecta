import apiClient from './client';
import type { Job, JobApplication, PaginatedResponse } from '../types';

export const jobsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Job>>('/jobs', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Job>(`/jobs/${id}`).then((r) => r.data),

  create: (data: Record<string, unknown>) =>
    apiClient.post<Job>('/jobs', data).then((r) => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch<Job>(`/jobs/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/jobs/${id}`).then((r) => r.data),

  apply: (id: string, data: { coverLetter?: string; resumeUrl?: string }) =>
    apiClient.post(`/jobs/${id}/apply`, data).then((r) => r.data),

  getApplications: (id: string) =>
    apiClient.get<JobApplication[]>(`/jobs/${id}/applications`).then((r) => r.data),

  getMyApplications: () =>
    apiClient.get<JobApplication[]>('/jobs/my-applications').then((r) => r.data),

  updateApplicationStatus: (applicationId: string, data: { status: string; notes?: string }) =>
    apiClient.patch(`/jobs/applications/${applicationId}/status`, data).then((r) => r.data),
};
