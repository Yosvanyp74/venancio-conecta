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
  coverImage?: string;
  bio?: string;
  city?: string;
  state?: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR' | 'BUSINESS';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'BANNED';

// ===============================
// Auth Types
// ===============================
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  inviteToken?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

// ===============================
// Listing Types
// ===============================
export interface Listing {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  type: ListingType;
  price: number;
  originalPrice?: number;
  currency: string;
  isNegotiable: boolean;
  userId: string;
  businessId?: string;
  location?: string;
  city?: string;
  state?: string;
  status: ListingStatus;
  isFeatured: boolean;
  isBoosted: boolean;
  views: number;
  favoritesCount: number;
  condition?: string;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  category?: Category;
  images?: ListingImage[];
  business?: Pick<Business, 'id' | 'name' | 'logo'> & { slug?: string };
}

export type ListingType = 'PRODUCT' | 'SERVICE' | 'VEHICLE' | 'PROPERTY' | 'JOB';
export type ListingStatus = 'DRAFT' | 'ACTIVE' | 'SOLD' | 'INACTIVE' | 'PENDING_APPROVAL' | 'REJECTED';

export interface ListingImage {
  id: string;
  url: string;
  order: number;
}

export interface CreateListingRequest {
  title: string;
  description: string;
  categoryId: string;
  type: ListingType;
  price: number;
  originalPrice?: number;
  currency?: string;
  isNegotiable?: boolean;
  businessId?: string;
  location?: string;
  city?: string;
  state?: string;
  condition?: string;
  quantity?: number;
  images?: string[];
}

// ===============================
// Business Types
// ===============================
export interface Business {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description?: string;
  businessType: string;
  logo?: string;
  coverImage?: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  status: string;
  verifiedAt?: string;
  averageRating: number;
  totalReviews: number;
  totalFollowers: number;
  views: number;
  createdAt: string;
  // Marketplace (pedidos online)
  acceptsOrders?: boolean;
  hasDelivery?: boolean;
  hasPickup?: boolean;
  deliveryFee?: number | string | null;
  minOrderValue?: number | string | null;
  preparationMinutes?: number | null;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  images?: { id: string; url: string }[];
  _count?: { reviews: number; followers: number; listings: number };
}

// ===============================
// Category Types
// ===============================
export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  parentId?: string;
  order: number;
  isActive: boolean;
  children?: Category[];
}

// ===============================
// Event Types
// ===============================
export interface Event {
  id: string;
  businessId?: string;
  title: string;
  description: string;
  type: string;
  coverImage?: string;
  location: string;
  address?: string;
  isOnline: boolean;
  onlineLink?: string;
  startDate: string;
  endDate: string;
  maxAttendees?: number;
  currentAttendees: number;
  price?: number | string;
  isFree: boolean;
  status: string;
  business?: Pick<Business, 'id' | 'name' | 'logo'> & { slug?: string };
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
  salaryMin?: number | string;
  salaryMax?: number | string;
  salaryCurrency?: string;
  salaryPeriod?: string;
  showSalary?: boolean;
  location: string;
  isRemote: boolean;
  requirements?: string[];
  responsibilities?: string[];
  benefits?: string[];
  status: string;
  positions?: number;
  createdAt: string;
  business?: Pick<Business, 'id' | 'name' | 'logo'> & { slug?: string };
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
  discountValue: number | string;
  maxDiscount?: number | string;
  minPurchase?: number | string;
  maxUsage?: number;
  currentUsage: number;
  startDate: string;
  endDate: string;
  status: string;
  terms?: string;
  business?: Pick<Business, 'id' | 'name' | 'logo'> & { slug?: string };
}

// ===============================
// Review Types
// ===============================
export interface Review {
  id: string;
  businessId: string;
  userId: string;
  rating: number;
  comment?: string;
  images?: string[];
  createdAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  response?: string;
  responseDate?: string;
}

// ===============================
// Message Types
// ===============================
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type: string;
  mediaUrl?: string;
  isRead: boolean;
  createdAt: string;
  sender?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
}

export interface Conversation {
  id: string;
  otherUser: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  lastMessage: string;
  lastMessageDate: string;
  unreadCount: number;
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
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
}

// ===============================
// Common Types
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

export interface SearchResults {
  results: {
    listings?: { data: Listing[]; total: number };
    businesses?: { data: Business[]; total: number };
    events?: { data: Event[]; total: number };
    jobs?: { data: Job[]; total: number };
  };
  total: number;
}

// ===============================
// Marketplace Types
// ===============================
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';
export type OrderType = 'DELIVERY' | 'PICKUP';
export type OrderPaymentMethod = 'CASH' | 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD';

export interface Product {
  id: string;
  businessId: string;
  name: string;
  description?: string | null;
  section?: string | null;
  price: number | string;
  compareAtPrice?: number | string | null;
  unit: string;
  stock: number;
  trackStock: boolean;
  images: string[];
  isFeatured: boolean;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  productName: string;
  productImage?: string | null;
  unitPrice: number | string;
  quantity: number;
  subtotal: number | string;
  notes?: string | null;
}

export interface Order {
  id: string;
  number: number;
  type: OrderType;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number | string;
  deliveryFee: number | string;
  discount: number | string;
  total: number | string;
  deliveryAddress?: string | null;
  customerNotes?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  preparingAt?: string | null;
  readyAt?: string | null;
  outForDeliveryAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  items: OrderItem[];
  coupon?: { code: string } | null;
  business: { id: string; name: string; slug: string; logo?: string | null; phone: string; whatsapp?: string | null; address?: string };
}

export interface CreateOrderRequest {
  businessId: string;
  type: OrderType;
  paymentMethod: OrderPaymentMethod;
  items: { productId: string; quantity: number; notes?: string }[];
  deliveryAddress?: string;
  customerPhone?: string;
  customerNotes?: string;
  couponCode?: string;
}
