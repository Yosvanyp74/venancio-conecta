import apiClient from './client';
import type { PublicUtilities } from '@/types';

export const utilitiesApi = {
  get: async (): Promise<PublicUtilities> => (await apiClient.get('/utilities')).data,
};
