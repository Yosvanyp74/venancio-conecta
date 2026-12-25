import apiClient from './client';
import type { CreateReportRequest } from '@/types';

export const reportsApi = {
  create: async (data: CreateReportRequest): Promise<void> => {
    await apiClient.post('/reports', data);
  },
};
