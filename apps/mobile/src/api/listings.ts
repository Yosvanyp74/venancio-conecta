import apiClient from './client';
import type {
  Listing, ListingFieldsMap, PaginatedResponse, CreateListingRequest, UpdateListingRequest, VehicleCatalog, VehicleKind,
} from '../types';

export const listingsApi = {
  getAll: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Listing>>('/listings', { params }).then((r) => r.data),

  getMine: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Listing>>('/listings/mine', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Listing>(`/listings/${id}`).then((r) => r.data),

  getFields: () => apiClient.get<ListingFieldsMap>('/listings/fields').then((r) => r.data),

  getVehicles: (kind: VehicleKind) => apiClient.get<VehicleCatalog>(`/listings/vehicles/${kind}`).then((r) => r.data),

  create: (data: CreateListingRequest) =>
    apiClient.post<Listing>('/listings', data).then((r) => r.data),

  update: (id: string, data: UpdateListingRequest) =>
    apiClient.patch<Listing>(`/listings/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/listings/${id}`).then((r) => r.data),

  renew: (id: string) =>
    apiClient.post<Pick<Listing, 'id' | 'status' | 'expiresAt'>>(`/listings/${id}/renew`).then((r) => r.data),

  favorite: (id: string) =>
    apiClient.post(`/listings/${id}/favorite`).then((r) => r.data),

  unfavorite: (id: string) =>
    apiClient.delete(`/listings/${id}/favorite`).then((r) => r.data),

  getFavoriteIds: () =>
    apiClient.get<string[]>('/listings/favorites/ids').then((r) => r.data),

  getFavorites: (params?: Record<string, unknown>) =>
    apiClient.get<PaginatedResponse<Listing>>('/listings/favorites', { params }).then((r) => r.data),
};
