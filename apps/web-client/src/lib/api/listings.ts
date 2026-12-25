import apiClient from './client';
import type { Listing, ListingFieldsMap, PaginatedResponse, CreateListingRequest, UpdateListingRequest, VehicleCatalog, VehicleKind } from '@/types';

export const listingsApi = {
  getAll: async (params?: Record<string, string | number>): Promise<PaginatedResponse<Listing>> => {
    const res = await apiClient.get('/listings', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Listing> => {
    const res = await apiClient.get(`/listings/${id}`);
    return res.data;
  },

  getFields: async (): Promise<ListingFieldsMap> => {
    const res = await apiClient.get('/listings/fields');
    return res.data;
  },

  getVehicles: async (kind: VehicleKind): Promise<VehicleCatalog> => {
    const res = await apiClient.get(`/listings/vehicles/${kind}`);
    return res.data;
  },

  create: async (data: CreateListingRequest): Promise<Listing> => {
    const res = await apiClient.post('/listings', data);
    return res.data;
  },

  update: async (id: string, data: UpdateListingRequest): Promise<Listing> => {
    const res = await apiClient.patch(`/listings/${id}`, data);
    return res.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/listings/${id}`);
  },

  renew: async (id: string): Promise<Pick<Listing, 'id' | 'expiresAt'>> => {
    const res = await apiClient.post(`/listings/${id}/renew`);
    return res.data;
  },

  getFavoriteIds: async (): Promise<string[]> => {
    const res = await apiClient.get('/listings/favorites/ids');
    return res.data;
  },

  favorite: async (id: string): Promise<void> => {
    await apiClient.post(`/listings/${id}/favorite`);
  },

  unfavorite: async (id: string): Promise<void> => {
    await apiClient.delete(`/listings/${id}/favorite`);
  },

  search: async (params: Record<string, string | number>): Promise<PaginatedResponse<Listing>> => {
    const res = await apiClient.get('/listings/search', { params });
    return res.data;
  },
};
