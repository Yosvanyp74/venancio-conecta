import apiClient from './client';

export const uploadsApi = {
  uploadImage: (formData: FormData) =>
    apiClient.post<{ url: string }>('/uploads/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  uploadImages: (formData: FormData) =>
    apiClient.post<{ urls: string[] }>('/uploads/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  uploadDocument: (formData: FormData) =>
    apiClient.post<{ url: string }>('/uploads/document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  deleteFile: (fileUrl: string) =>
    apiClient.delete('/uploads', { data: { fileUrl } }).then((r) => r.data),
};
