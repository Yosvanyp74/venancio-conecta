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
