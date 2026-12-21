import apiClient from './client';
import type { Coupon, PaginatedResponse } from '../types';

export const couponsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Coupon>>('/coupons', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Coupon>(`/coupons/${id}`).then((r) => r.data),

  getByCode: (code: string) =>
    apiClient.get<Coupon>(`/coupons/code/${code}`).then((r) => r.data),

  redeem: (code: string) =>
    apiClient.post('/coupons/redeem', { code }).then((r) => r.data),
};
