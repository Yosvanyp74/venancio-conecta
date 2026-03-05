import apiClient from './client';

export const couponsApi = {
  getAll: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/coupons', { params });
    return data;
  },

  getById: async (id: string) => {
    const { data } = await apiClient.get(`/coupons/${id}`);
    return data;
  },

  redeem: async (id: string) => {
    const { data } = await apiClient.post(`/coupons/${id}/redeem`);
    return data;
  },
};
