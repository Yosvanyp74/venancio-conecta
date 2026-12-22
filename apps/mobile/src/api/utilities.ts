import apiClient from './client';
import type { PublicUtilities } from '@/types';
import { CITY_SLUG } from '@/utils/constants';
import { storage } from '@/utils/storage';

const KEY = `utilities:${CITY_SLUG}`;

export type StoredUtilities = PublicUtilities & {
  /** Cuándo se descargó. */
  savedAt: string;
  /** true si la API no respondió y es la última copia guardada en el teléfono. */
  offline: boolean;
};

export const utilitiesApi = {
  /** Con internet, lo último (y se guarda); sin internet, la copia del teléfono si la hay. */
  get: async (): Promise<StoredUtilities> => {
    try {
      const { data } = await apiClient.get<PublicUtilities>('/utilities');
      const saved = { ...data, savedAt: new Date().toISOString() };
      await storage.setItem(KEY, saved);
      return { ...saved, offline: false };
    } catch (error) {
      const saved = await storage.getItem<Omit<StoredUtilities, 'offline'>>(KEY);
      if (!saved) throw error;
      console.warn('[utilidad] sin respuesta de la API, se usa la copia guardada', error);
      return { ...saved, offline: true };
    }
  },
};
