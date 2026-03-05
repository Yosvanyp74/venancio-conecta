import apiClient from './client';
import type { Category } from '../types';

export const categoriesApi = {
  getAll: () =>
    apiClient.get<Category[]>('/categories').then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Category>(`/categories/${id}`).then((r) => r.data),

  getBySlug: (slug: string) =>
    apiClient.get<Category>(`/categories/slug/${slug}`).then((r) => r.data),

  getTree: () =>
    apiClient.get<Category[]>('/categories/tree').then((r) => r.data),
};
