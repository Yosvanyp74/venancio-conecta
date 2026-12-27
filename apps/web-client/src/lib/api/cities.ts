import apiClient from './client';
import type { CityInfo } from '@/types';

export const citiesApi = {
  bySlug: async (slug: string): Promise<CityInfo> => (await apiClient.get('/cities/' + encodeURIComponent(slug))).data,
  current: async (): Promise<CityInfo> => (await apiClient.get('/cities/current')).data,
};
