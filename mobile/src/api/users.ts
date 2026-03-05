import apiClient from './client';
import type { UpdateProfileRequest, User } from '../types';

export const usersApi = {
  getProfile: () =>
    apiClient.get<User>('/users/profile/me').then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<User>(`/users/${id}`).then((r) => r.data),

  updateProfile: (data: UpdateProfileRequest) =>
    apiClient.patch<User>('/users/profile', data).then((r) => r.data),

  updateAvatar: (formData: FormData) =>
    apiClient.patch('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.patch('/users/password', data).then((r) => r.data),

  deleteAccount: () =>
    apiClient.delete('/users/account').then((r) => r.data),
};
