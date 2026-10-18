import apiClient from './client';

export interface PublicSettings {
  platformName: string;
  platformDescription: string;
  contactEmail: string;
  supportPhone: string;
  maxImagesPerListing: number;
}

export const DEFAULT_MAX_IMAGES = 10;

export const settingsApi = {
  getPublic: () =>
    apiClient.get<PublicSettings>('/settings/public').then((r) => r.data),
};
