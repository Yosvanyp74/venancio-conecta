import apiClient from './client';

export const REPORT_TYPES = ['SCAM', 'MISLEADING', 'INAPPROPRIATE', 'SPAM', 'OTHER'] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const reportsApi = {
  create: (data: { type: ReportType; reason: string; description?: string; jobId: string }) =>
    apiClient.post('/reports', data).then((r) => r.data),
};
