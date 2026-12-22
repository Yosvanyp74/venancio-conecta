import apiClient from './client';
import type { PublicProfile, UpdateProfileRequest, User } from '../types';

export const usersApi = {
  getProfile: () =>
    apiClient.get<User>('/users/profile/me').then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<PublicProfile>(`/users/${id}`).then((r) => r.data),

  updateProfile: (data: UpdateProfileRequest) =>
    apiClient.patch<User>('/users/profile', data).then((r) => r.data),

  updateAvatar: (avatarUrl: string) =>
    apiClient.patch<Pick<User, 'id' | 'avatar'>>('/users/avatar', { avatarUrl }).then((r) => r.data),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.patch('/users/password', data).then((r) => r.data),

  deleteAccount: () =>
    apiClient.delete('/users/account').then((r) => r.data),
};
