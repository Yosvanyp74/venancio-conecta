import apiClient from './client';
import type { CityInfo } from '@/types';

export const citiesApi = {
  current: async (): Promise<CityInfo> => (await apiClient.get('/cities/current')).data,
};
