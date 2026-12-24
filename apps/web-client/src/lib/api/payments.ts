import axios from 'axios';
import { API_URL } from '../utils/constants';
import apiClient from './client';
import type { OpenedPayment, PayInput, Payment } from '@/types';

export const paymentsApi = {
  highlight: async (listingId: string, days: number): Promise<OpenedPayment> => (await apiClient.post('/payments/highlight', { listingId, days })).data,
  pay: async (id: string, input: PayInput): Promise<Payment> => (await apiClient.post(`/payments/${id}/pay`, input)).data,
  get: async (id: string): Promise<Payment> => (await apiClient.get(`/payments/${id}`)).data,
};

/** Un pago abierto desde la app móvil: vale su clave, sin sesión. */
export function keyedPaymentsApi(key: string, language: string): Pick<typeof paymentsApi, 'pay' | 'get'> {
  const client = axios.create({ baseURL: `${API_URL}/payments/app`, timeout: 30000, headers: { 'X-Payment-Key': key, 'Accept-Language': language } });
  return {
    pay: async (id, input) => (await client.post(`/${id}/pay`, input)).data,
    get: async (id) => (await client.get(`/${id}`)).data,
  };
}
