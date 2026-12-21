import apiClient from './client';

export const usersApi = {
  getProfile: async () => {
    const { data } = await apiClient.get('/users/profile');
    return data;
  },

  updateProfile: async (payload: Record<string, any>) => {
    const { data } = await apiClient.patch('/users/profile', payload);
    return data;
  },

  changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
    const { data } = await apiClient.patch('/users/change-password', payload);
    return data;
  },

  getMyListings: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/users/my-listings', { params });
    return data;
  },

  getFavorites: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/users/favorites', { params });
    return data;
  },

  getUserById: async (id: string) => {
    const { data } = await apiClient.get(`/users/${id}`);
    return data;
  },
};
