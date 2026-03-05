import apiClient from './client';
import type { DashboardStats, User, Business, Listing, Report, Review, Category, PaginatedResponse } from '@/types';

export const adminApi = {
  // Dashboard
  getStats: async (): Promise<DashboardStats> => {
    const res = await apiClient.get('/admin/stats');
    return res.data;
  },

  // Users
  getUsers: async (params?: Record<string, unknown>): Promise<PaginatedResponse<User>> => {
    const res = await apiClient.get('/admin/users', { params });
    return res.data;
  },
  getUser: async (id: string): Promise<User> => {
    const res = await apiClient.get(`/admin/users/${id}`);
    return res.data;
  },
  updateUser: async (id: string, data: Partial<User>): Promise<User> => {
    const res = await apiClient.patch(`/admin/users/${id}`, data);
    return res.data;
  },
  suspendUser: async (id: string, reason: string): Promise<void> => {
    await apiClient.post(`/admin/users/${id}/suspend`, { reason });
  },
  activateUser: async (id: string): Promise<void> => {
    await apiClient.post(`/admin/users/${id}/activate`);
  },

  // Businesses
  getBusinesses: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Business>> => {
    const res = await apiClient.get('/admin/businesses', { params });
    return res.data;
  },
  getBusiness: async (id: string): Promise<Business> => {
    const res = await apiClient.get(`/admin/businesses/${id}`);
    return res.data;
  },
  verifyBusiness: async (id: string): Promise<void> => {
    await apiClient.post(`/admin/businesses/${id}/verify`);
  },
  rejectBusiness: async (id: string, reason: string): Promise<void> => {
    await apiClient.post(`/admin/businesses/${id}/reject`, { reason });
  },

  // Listings
  getListings: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Listing>> => {
    const res = await apiClient.get('/admin/listings', { params });
    return res.data;
  },
  getListing: async (id: string): Promise<Listing> => {
    const res = await apiClient.get(`/admin/listings/${id}`);
    return res.data;
  },
  approveListing: async (id: string): Promise<void> => {
    await apiClient.post(`/admin/listings/${id}/approve`);
  },
  rejectListing: async (id: string, reason: string): Promise<void> => {
    await apiClient.post(`/admin/listings/${id}/reject`, { reason });
  },

  // Reports
  getReports: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Report>> => {
    const res = await apiClient.get('/admin/reports', { params });
    return res.data;
  },
  resolveReport: async (id: string, data: { resolution: string; action: string }): Promise<void> => {
    await apiClient.post(`/admin/reports/${id}/resolve`, data);
  },
  dismissReport: async (id: string): Promise<void> => {
    await apiClient.post(`/admin/reports/${id}/dismiss`);
  },

  // Reviews
  getReviews: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Review>> => {
    const res = await apiClient.get('/admin/reviews', { params });
    return res.data;
  },
  deleteReview: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/reviews/${id}`);
  },

  // Categories
  getCategories: async (params?: { lang?: string }): Promise<Category[]> => {
    const res = await apiClient.get('/categories', { params });
    return res.data;
  },
  createCategory: async (data: Partial<Category>): Promise<Category> => {
    const res = await apiClient.post('/categories', data);
    return res.data;
  },
  updateCategory: async (id: string, data: Partial<Category>): Promise<Category> => {
    const res = await apiClient.patch(`/categories/${id}`, data);
    return res.data;
  },
  deleteCategory: async (id: string): Promise<void> => {
    await apiClient.delete(`/categories/${id}`);
  },
};
