// ===============================
// User Types
// ===============================
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  role: 'USER' | 'ADMIN' | 'MODERATOR' | 'BUSINESS';
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    listings: number;
    reviews: number;
    sentMessages: number;
  };
}

// ===============================
// Business Types
// ===============================
export interface Business {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description?: string;
  businessType: string;
  logo?: string;
  coverImage?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  status: string;
  verifiedAt?: string;
  averageRating: number;
  totalReviews: number;
  totalFollowers: number;
  isActive: boolean;
  acceptsOrders?: boolean;
  cityRef?: { id: string; name: string; slug: string } | null;
  createdAt: string;
  updatedAt: string;
  owner?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  _count?: {
    listings: number;
    events: number;
    jobs: number;
    coupons: number;
    reviews: number;
  };
}

// ===============================
// Listing Types
// ===============================
export interface Listing {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  type: string;
  price: number;
  currency: string;
  userId: string;
  businessId?: string;
  location?: string;
  city?: string;
  status: string;
  isFeatured: boolean;
  isBoosted: boolean;
  views: number;
  favoritesCount: number;
  condition?: string;
  createdAt: string;
  updatedAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  category?: Category;
  images?: { id: string; url: string; order: number }[];
}

// ===============================
// Category Types
// ===============================
export interface Category {
  id: string;
  name: string;
  nameEs?: string;
  namePt?: string;
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  parentId?: string;
  order: number;
  isActive: boolean;
  _count?: { listings: number };
}

// ===============================
// Event Types
// ===============================
export interface Event {
  id: string;
  businessId: string;
  title: string;
  description: string;
  type: string;
  image?: string;
  startDate: string;
  endDate: string;
  address: string;
  city: string;
  maxCapacity?: number;
  price?: number;
  isFree: boolean;
  isActive: boolean;
  business?: Pick<Business, 'id' | 'name' | 'logo'>;
  _count?: { rsvps: number };
}

// ===============================
// Job Types
// ===============================
export interface Job {
  id: string;
  businessId: string;
  title: string;
  description: string;
  type: string;
  salary?: string;
  salaryMin?: number;
  salaryMax?: number;
  city?: string;
  isRemote: boolean;
  deadline?: string;
  isActive: boolean;
  createdAt: string;
  business?: Pick<Business, 'id' | 'name' | 'logo'>;
}

// ===============================
// Coupon Types
// ===============================
export interface Coupon {
  id: string;
  businessId: string;
  code: string;
  title: string;
  description?: string;
  type: string;
  value: number;
  maxUses?: number;
  currentUses: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  business?: Pick<Business, 'id' | 'name' | 'logo'>;
}

// ===============================
// Review Types
// ===============================
export interface Review {
  id: string;
  userId: string;
  businessId: string;
  rating: number;
  comment?: string;
  isVisible: boolean;
  createdAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  business?: Pick<Business, 'id' | 'name' | 'logo'>;
}

// ===============================
// Report Types
// ===============================
export interface Report {
  id: string;
  reporterId: string;
  entityType: string;
  entityId: string;
  reason: string;
  description?: string;
  status: string;
  resolvedById?: string;
  resolvedAt?: string;
  resolution?: string;
  createdAt: string;
  reporter?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  resolvedBy?: Pick<User, 'id' | 'firstName' | 'lastName'>;
}

// ===============================
// Notification Types
// ===============================
export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

// ===============================
// Stats Types
// ===============================
export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalBusinesses: number;
  verifiedBusinesses: number;
  pendingBusinesses: number;
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  totalEvents: number;
  totalJobs: number;
  totalReports: number;
  pendingReports: number;
  newUsersToday: number;
  newUsersThisMonth: number;
  totalCoupons: number;
  totalRevenue: number;
}

export interface TeamInvitation {
  id: string;
  email: string;
  role: 'ADMIN' | 'MODERATOR';
  expiresAt: string;
  createdAt: string;
}

export interface CreatedInvitation {
  id: string;
  email: string;
  role: 'ADMIN' | 'MODERATOR';
  expiresAt: string;
  inviteUrl: string;
}

export interface MonthlyCount {
  month: number;
  year: number;
  count: number;
}

export interface AnalyticsData {
  period: 'week' | 'month' | 'year';
  registrations: number;
  listings: number;
  userGrowth: MonthlyCount[];
  contentActivity: MonthlyCount[];
  topCategories: { category: { name: string } | null; count: number }[];
  topCities: { city: string | null; _count: { city: number } }[];
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

// ===============================
// Pagination
// ===============================
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ===============================
// Auth
// ===============================
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}
