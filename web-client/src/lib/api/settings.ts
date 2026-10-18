import apiClient from './client';

export interface PublicSettings {
  platformName: string;
  platformDescription: string;
  cityName: string;
  cityState: string;
  citySlogan: string;
  contactEmail: string;
  supportPhone: string;
  maxImagesPerListing: number;
}

export const DEFAULT_MAX_IMAGES = 10;

export const settingsApi = {
  getPublic: async (): Promise<PublicSettings> => {
    const res = await apiClient.get('/settings/public');
    return res.data;
  },
};
