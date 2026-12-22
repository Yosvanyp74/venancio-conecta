import apiClient from './client';
import type { CityInfo } from '../types';

export const citiesApi = {
  current: () => apiClient.get<CityInfo>('/cities/current').then((r) => r.data),
};
