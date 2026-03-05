import apiClient from './client';
import type { SearchResults, Category } from '@/types';

export const searchApi = {
  global: async (params: Record<string, string | number>): Promise<SearchResults> => {
    const res = await apiClient.get('/search', { params });
    return res.data;
  },

  suggestions: async (q: string): Promise<string[]> => {
    const res = await apiClient.get('/search/suggestions', { params: { q } });
    return res.data;
  },

  trending: async (): Promise<string[]> => {
    const res = await apiClient.get('/search/trending');
    return res.data;
  },
};

export const categoriesApi = {
  getAll: async (params?: { lang?: string }): Promise<Category[]> => {
    const res = await apiClient.get('/categories', { params });
    return res.data;
  },

  getTree: async (params?: { lang?: string }): Promise<Category[]> => {
    const res = await apiClient.get('/categories/tree', { params });
    return res.data;
  },
};

export const uploadsApi = {
  uploadImage: async (file: File, folder = 'listings'): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post(`/uploads/image?folder=${folder}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  uploadImages: async (files: File[], folder = 'listings'): Promise<{ urls: string[] }> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const res = await apiClient.post(`/uploads/images?folder=${folder}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
