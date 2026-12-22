import apiClient from './client';

export const uploadsApi = {
  uploadImage: (formData: FormData, folder: 'listings' | 'profiles' = 'listings') =>
    apiClient.post<{ url: string }>('/uploads/image', formData, { params: { folder } }).then((r) => r.data),

  uploadImages: (formData: FormData) =>
    apiClient.post<{ urls: string[] }>('/uploads/images', formData).then((r) => r.data),

  uploadDocument: (formData: FormData) =>
    apiClient.post<{ url: string }>('/uploads/document', formData).then((r) => r.data),

  deleteFile: (fileUrl: string) =>
    apiClient.delete('/uploads', { data: { fileUrl } }).then((r) => r.data),
};
