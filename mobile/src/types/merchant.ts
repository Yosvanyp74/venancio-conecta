// Tipos del panel del comerciante (espejo de las respuestas del backend, igual que web-business).
// Prisma serializa los Decimal como string: por eso muchos importes son `number | string`.
import type { OrderStatus, OrderType } from './index';

export type Money = number | string;
export type ProductUnit = 'UN' | 'KG' | 'G' | 'L' | 'ML' | 'PCT' | 'CX';
export type CouponType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'BUY_X_GET_Y';
export type JobType = 'FULL_TIME' | 'PART_TIME' | 'FREELANCE' | 'CONTRACT' | 'INTERNSHIP';

export interface OpeningDay {
  open: string;
  close: string;
  closed?: boolean;
}

export interface MerchantBusiness {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo?: string | null;
  coverImage?: string | null;
  phone: string;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  address: string;
  city: string;
  status: 'PENDING' | 'VERIFIED' | 'SUSPENDED' | 'REJECTED';
  rejectionReason?: string | null;
  openingHours?: Record<string, OpeningDay> | null;
  acceptsOrders: boolean;
  hasDelivery: boolean;
  hasPickup: boolean;
  deliveryFee?: Money | null;
  minOrderValue?: Money | null;
  deliveryRadiusKm?: number | null;
  preparationMinutes?: number | null;
}

export interface MerchantProduct {
  id: string;
  businessId: string;
  name: string;
  description?: string | null;
  section?: string | null;
  sku?: string | null;
  price: Money;
  compareAtPrice?: Money | null;
  unit: ProductUnit;
  stock: number;
  trackStock: boolean;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
}

export interface ProductInput {
  name: string;
  description?: string;
  section?: string;
  sku?: string;
  price: number;
  compareAtPrice?: number | null;
  unit: ProductUnit;
  stock: number;
  trackStock: boolean;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
}

export interface MerchantOrder {
  id: string;
  number: number;
  type: OrderType;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: Money;
  deliveryFee: Money;
  discount: Money;
  total: Money;
  deliveryAddress?: string | null;
  customerPhone?: string | null;
  customerNotes?: string | null;
  internalNotes?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  items: { id: string; productName: string; quantity: number; subtotal: Money; notes?: string | null }[];
  coupon?: { code: string } | null;
  user: { id: string; firstName: string; lastName: string; email: string; phone?: string | null };
  nextStatuses: OrderStatus[];
}

export interface MerchantSummary {
  business: { id: string; name: string; status: string; acceptsOrders: boolean; views: number; averageRating: number; totalReviews: number; totalOrders: number };
  orders: { pending: number; active: number; todayCount: number; todayRevenue: number; last30Count: number; last30Revenue: number; averageTicket: number };
  products: { active: number; lowStock: number };
  series: { date: string; orders: number; revenue: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
}

export interface MerchantCoupon {
  id: string;
  title: string;
  code: string;
  type: CouponType;
  discountValue: Money;
  minPurchase?: Money | null;
  maxUsage?: number | null;
  currentUsage: number;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'USED' | 'DISABLED';
}

export interface MerchantJob {
  id: string;
  title: string;
  description: string;
  type: JobType;
  location: string;
  status: 'ACTIVE' | 'FILLED' | 'CLOSED' | 'EXPIRED';
  applicationsCount: number;
  positions: number;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  status: string;
  coverLetter?: string | null;
  resumeUrl?: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; email: string; phone?: string | null };
}

export interface Page<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number; hasNext: boolean };
}

export type MerchantStackParamList = {
  MerchantHome: undefined;
  MerchantOrders: undefined;
  MerchantOrderDetail: { id: string };
  MerchantProducts: undefined;
  MerchantProductForm: { id?: string };
  MerchantCoupons: undefined;
  MerchantCouponForm: undefined;
  MerchantJobs: undefined;
  MerchantJobForm: undefined;
  MerchantApplications: { jobId: string; title: string };
  MerchantSettings: undefined;
};
