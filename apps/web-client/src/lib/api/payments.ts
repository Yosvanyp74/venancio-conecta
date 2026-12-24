import apiClient from './client';
import type { OpenedPayment, PayInput, Payment } from '@/types';

export const paymentsApi = {
  highlight: async (listingId: string, days: number): Promise<OpenedPayment> => (await apiClient.post('/payments/highlight', { listingId, days })).data,
  pay: async (id: string, input: PayInput): Promise<Payment> => (await apiClient.post(`/payments/${id}/pay`, input)).data,
  get: async (id: string): Promise<Payment> => (await apiClient.get(`/payments/${id}`)).data,
};
