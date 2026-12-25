import apiClient from './client';
import type { AdminBanner, AdminHighlight, AdminPayment, AdminSubscription, BannerPlacement, MonetizationSettings, SubscriptionPlan, AnalyticsData, TeamInvitation, CreatedInvitation, DashboardStats, User, Business, Listing, Report, Review, Category, PaginatedResponse } from '@/types';

// El backend devuelve `status`, `emailVerified` y `phoneVerified`; la UI usa banderas booleanas.
/** Los días van como AAAA-MM-DD. */
export interface SaveBanner {
  title: string;
  image: string;
  placement: BannerPlacement;
  link: string | null;
  businessId: string | null;
  cityId: string | null;
  firstDay: string;
  lastDay: string;
  isActive: boolean;
}

function normalizeUser(u: any): User {
  return {
    ...u,
    isActive: u.status !== undefined ? u.status === 'ACTIVE' : u.isActive,
    isEmailVerified: u.emailVerified ?? u.isEmailVerified,
    isPhoneVerified: u.phoneVerified ?? u.isPhoneVerified,
  };
}

function normalizeBusiness(b: any): Business {
  return {
    ...b,
    ownerId: b.userId,
    owner: b.user,
    isActive: b.status !== 'SUSPENDED' && b.status !== 'REJECTED',
  };
}

// El backend guarda un id por tipo de entidad; la UI espera (entityType, entityId).
function normalizeReport(r: any): Report {
  const entity: [string, string | null | undefined][] = [
    ['LISTING', r.listingId],
    ['USER', r.userId],
    ['BUSINESS', r.businessId],
    ['REVIEW', r.reviewId],
    ['MESSAGE', r.messageId],
  ];
  const [entityType, entityId] = entity.find(([, id]) => !!id) ?? ['', ''];
  return { ...r, entityType, entityId: entityId ?? '', resolvedById: r.resolvedBy };
}

export const adminApi = {
  // Dashboard
  getStats: async (): Promise<DashboardStats> => {
    const { data } = await apiClient.get('/admin/dashboard');
    return {
      totalUsers: data.users.total,
      activeUsers: data.users.active,
      totalBusinesses: data.businesses.total,
      verifiedBusinesses: data.businesses.verified,
      pendingBusinesses: data.businesses.pending,
      totalListings: data.listings.total,
      activeListings: data.listings.active,
      pendingListings: data.listings.pending,
      totalEvents: data.events.total,
      totalJobs: data.jobs.total,
      totalReports: data.reports.total,
      pendingReports: data.reports.pending,
      newUsersToday: data.users.newToday,
      newUsersThisMonth: data.users.newLast30Days,
      totalCoupons: data.coupons.total,
      totalRevenue: Number(data.revenue.total) || 0,
    };
  },

  getAnalytics: async (period: 'week' | 'month' | 'year' = 'year'): Promise<AnalyticsData> => {
    const res = await apiClient.get('/admin/analytics', { params: { period } });
    return res.data;
  },

  // Users
  getUsers: async (params?: Record<string, unknown>): Promise<PaginatedResponse<User>> => {
    const res = await apiClient.get('/admin/users', { params });
    return { ...res.data, data: (res.data.data ?? []).map(normalizeUser) };
  },
  getUser: async (id: string): Promise<User> => {
    const res = await apiClient.get(`/users/${id}`);
    return normalizeUser(res.data);
  },
  updateUserRole: async (id: string, role: User['role']): Promise<void> => {
    await apiClient.patch(`/admin/users/${id}/role`, { role });
  },
  suspendUser: async (id: string, reason: string): Promise<void> => {
    await apiClient.patch(`/admin/users/${id}/status`, { status: 'SUSPENDED', reason });
  },
  activateUser: async (id: string): Promise<void> => {
    await apiClient.patch(`/admin/users/${id}/status`, { status: 'ACTIVE' });
  },

  // Equipo
  getInvitations: async (): Promise<TeamInvitation[]> => {
    const res = await apiClient.get('/admin/team/invitations');
    return res.data;
  },
  createInvitation: async (email: string, role: 'ADMIN' | 'MODERATOR'): Promise<CreatedInvitation> => {
    const res = await apiClient.post('/admin/team/invitations', { email, role });
    return res.data;
  },
  revokeInvitation: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/team/invitations/${id}`);
  },

  // Ajustes y caché
  getSettings: async <T>(key: string): Promise<T | null> => {
    try {
      const res = await apiClient.get(`/admin/config/${key}`);
      return res.data.value as T;
    } catch (err: any) {
      if (err?.response?.status === 404) return null;
      throw err;
    }
  },
  saveSettings: async (key: string, value: unknown): Promise<void> => {
    await apiClient.post('/admin/config', { key, value });
  },
  clearCache: async (): Promise<void> => {
    await apiClient.post('/admin/cache/clear');
  },

  // Monetización
  getMonetization: async (): Promise<MonetizationSettings> => (await apiClient.get('/monetization/admin')).data,
  saveMonetization: async (settings: Omit<MonetizationSettings, 'plansActivatedAt' | 'payments'>): Promise<MonetizationSettings> =>
    (await apiClient.put('/monetization/admin', settings)).data,
  assignPlan: async (businessId: string, plan: SubscriptionPlan, lastDay?: string): Promise<Pick<Business, 'plan' | 'planExpiresAt'>> =>
    (await apiClient.put(`/monetization/admin/businesses/${businessId}/plan`, { plan, lastDay: lastDay || null })).data,

  // Publicidad
  getHighlights: async (filter?: { listingId?: string; jobId?: string }): Promise<AdminHighlight[]> =>
    (await apiClient.get('/ads/admin/highlights', { params: filter })).data,
  createHighlight: async (data: { listingId?: string; jobId?: string; days: number }): Promise<void> => {
    await apiClient.post('/ads/admin/highlights', data);
  },
  deleteHighlight: async (id: string): Promise<void> => {
    await apiClient.delete(`/ads/admin/highlights/${id}`);
  },
  getBanners: async (): Promise<AdminBanner[]> => (await apiClient.get('/ads/admin/banners')).data,
  saveBanner: async (data: SaveBanner, id?: string): Promise<void> => {
    await (id ? apiClient.put(`/ads/admin/banners/${id}`, data) : apiClient.post('/ads/admin/banners', data));
  },
  deleteBanner: async (id: string): Promise<void> => {
    await apiClient.delete(`/ads/admin/banners/${id}`);
  },
  uploadBannerImage: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post('/uploads/image', form, { params: { folder: 'banners' }, headers: { 'Content-Type': 'multipart/form-data' } });
    return data.url;
  },

  reviewBanner: async (id: string, decision: 'APPROVED' | 'REJECTED', reason?: string): Promise<void> => {
    await apiClient.post(`/payments/admin/banners/${id}/review`, { decision, reason });
  },

  // Pagos
  getPayments: async (params: { status?: string; page: number }): Promise<{ data: AdminPayment[]; totalPages: number }> =>
    (await apiClient.get('/payments/admin', { params })).data,
  refundPayment: async (id: string): Promise<void> => {
    await apiClient.post(`/payments/admin/${id}/refund`);
  },
  getSubscriptions: async (): Promise<AdminSubscription[]> => (await apiClient.get('/payments/admin/subscriptions')).data,
  cancelSubscription: async (businessId: string): Promise<void> => {
    await apiClient.post(`/payments/admin/subscriptions/${businessId}/cancel`);
  },

  // Businesses
  getBusinesses: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Business>> => {
    const res = await apiClient.get('/admin/businesses', { params });
    return { ...res.data, data: (res.data.data ?? []).map(normalizeBusiness) };
  },
  getBusiness: async (id: string): Promise<Business> => {
    const res = await apiClient.get(`/admin/businesses/${id}`);
    return normalizeBusiness(res.data);
  },
  verifyBusiness: async (id: string): Promise<void> => {
    await apiClient.patch(`/businesses/${id}/verify`, { status: 'VERIFIED' });
  },
  rejectBusiness: async (id: string, reason: string): Promise<void> => {
    await apiClient.patch(`/businesses/${id}/verify`, { status: 'REJECTED', rejectionReason: reason });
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
    await apiClient.patch(`/admin/listings/${id}/approve`);
  },
  rejectListing: async (id: string, reason: string): Promise<void> => {
    await apiClient.patch(`/admin/listings/${id}/reject`, { reason });
  },

  // Reports
  getReports: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Report>> => {
    const res = await apiClient.get('/reports', { params });
    return { ...res.data, data: (res.data.data ?? []).map(normalizeReport) };
  },
  resolveReport: async (id: string, data: { resolution: string }): Promise<void> => {
    await apiClient.patch(`/reports/${id}/resolve`, { resolution: data.resolution });
  },
  dismissReport: async (id: string): Promise<void> => {
    await apiClient.patch(`/reports/${id}/dismiss`);
  },

  deleteListing: async (id: string): Promise<void> => {
    await apiClient.delete(`/listings/${id}`);
  },
  deleteJob: async (id: string): Promise<void> => {
    await apiClient.delete(`/jobs/${id}`);
  },

  // Reviews
  getReviews: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Review>> => {
    const res = await apiClient.get('/admin/reviews', { params });
    return res.data;
  },
  deleteReview: async (id: string): Promise<void> => {
    await apiClient.delete(`/reviews/${id}`);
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
