import apiClient from './client';
import type { PublicProfile } from '@/types';

export const usersApi = {
  getProfile: async () => {
    const { data } = await apiClient.get('/users/profile/me');
    return data;
  },

  getById: async (id: string): Promise<PublicProfile> => {
    const { data } = await apiClient.get(`/users/${id}`);
    return data;
  },

  updateProfile: async (payload: Record<string, any>) => {
    const { data } = await apiClient.patch('/users/profile', payload);
    return data;
  },

  changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
    const { data } = await apiClient.patch('/users/password', payload);
    return data;
  },

  getMyListings: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/listings/mine', { params });
    return data;
  },

  getFavorites: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/listings/favorites', { params });
    return data;
  },

  getUserById: async (id: string) => {
    const { data } = await apiClient.get(`/users/${id}`);
    return data;
  },
};
