// Tipos del panel del comerciante (espejo de las respuestas del backend).
// Prisma serializa los Decimal como string: por eso muchos importes son `number | string`.
export type Money = number | string;

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';
export type OrderType = 'DELIVERY' | 'PICKUP';
export type PaymentMethod = 'CASH' | 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'MERCADOPAGO' | 'STRIPE' | 'BANK_TRANSFER';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type ProductUnit = 'UN' | 'KG' | 'G' | 'L' | 'ML' | 'PCT' | 'CX';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  avatar?: string | null;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface OpeningDay {
  open: string;
  close: string;
  closed?: boolean;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  businessType: string;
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
  state: string;
  status: 'PENDING' | 'VERIFIED' | 'SUSPENDED' | 'REJECTED';
  rejectionReason?: string | null;
  plan: string;
  openingHours?: Record<string, OpeningDay> | null;
  acceptsOrders: boolean;
  hasDelivery: boolean;
  hasPickup: boolean;
  deliveryFee?: Money | null;
  minOrderValue?: Money | null;
  deliveryRadiusKm?: number | null;
  preparationMinutes?: number | null;
  views: number;
  averageRating: number;
  totalReviews: number;
  totalFollowers: number;
  totalOrders: number;
  cityRef?: { id: string; name: string; slug: string } | null;
  _count?: { products: number; orders: number; followers: number; reviews: number };
}

export interface Product {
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
  order: number;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  productName: string;
  productImage?: string | null;
  unitPrice: Money;
  quantity: number;
  subtotal: Money;
  notes?: string | null;
}

export interface Order {
  id: string;
  number: number;
  businessId: string;
  userId: string;
  type: OrderType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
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
  confirmedAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  items: OrderItem[];
  coupon?: { id: string; code: string; title: string } | null;
  business: { id: string; name: string; slug: string; phone: string; whatsapp?: string | null };
  user: { id: string; firstName: string; lastName: string; email: string; phone?: string | null };
  nextStatuses: OrderStatus[];
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface Summary {
  business: Pick<Business, 'id' | 'name' | 'status' | 'acceptsOrders' | 'views' | 'averageRating' | 'totalReviews' | 'totalFollowers' | 'totalOrders'>;
  orders: {
    pending: number;
    active: number;
    todayCount: number;
    todayRevenue: number;
    last30Count: number;
    last30Revenue: number;
    averageTicket: number;
  };
  products: { active: number; lowStock: number };
  series: { date: string; orders: number; revenue: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
}

export type CouponType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'BUY_X_GET_Y';

export interface Coupon {
  id: string;
  businessId: string;
  title: string;
  description?: string | null;
  code: string;
  type: CouponType;
  discountValue: Money;
  minPurchase?: Money | null;
  maxDiscount?: Money | null;
  maxUsage?: number | null;
  maxUsagePerUser: number;
  currentUsage: number;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'USED' | 'DISABLED';
}

export type JobType = 'FULL_TIME' | 'PART_TIME' | 'FREELANCE' | 'CONTRACT' | 'INTERNSHIP';

export interface Job {
  id: string;
  businessId: string;
  title: string;
  description: string;
  type: JobType;
  location: string;
  isRemote: boolean;
  salaryMin?: Money | null;
  salaryMax?: Money | null;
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
