// ============================================
// ENUMS (matching Prisma schema exactly)
// ============================================

export enum UserRole {
  USER = 'USER',
  BUSINESS = 'BUSINESS',
  MODERATOR = 'MODERATOR',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  BANNED = 'BANNED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
}

export enum ListingStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  SOLD = 'SOLD',
  INACTIVE = 'INACTIVE',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  REJECTED = 'REJECTED',
}

export enum ListingType {
  PRODUCT = 'PRODUCT',
  SERVICE = 'SERVICE',
  VEHICLE = 'VEHICLE',
  PROPERTY = 'PROPERTY',
  JOB = 'JOB',
}

export enum BusinessStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  SUSPENDED = 'SUSPENDED',
  REJECTED = 'REJECTED',
}

export enum BusinessType {
  RESTAURANT = 'RESTAURANT',
  RETAIL = 'RETAIL',
  SERVICE = 'SERVICE',
  PROFESSIONAL = 'PROFESSIONAL',
  ENTERTAINMENT = 'ENTERTAINMENT',
  HEALTH = 'HEALTH',
  EDUCATION = 'EDUCATION',
  OTHER = 'OTHER',
}

export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum EventType {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
  BUSINESS = 'BUSINESS',
}

export enum JobType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  FREELANCE = 'FREELANCE',
  CONTRACT = 'CONTRACT',
  INTERNSHIP = 'INTERNSHIP',
}

export enum JobStatus {
  ACTIVE = 'ACTIVE',
  FILLED = 'FILLED',
  CLOSED = 'CLOSED',
  EXPIRED = 'EXPIRED',
}

export enum CouponType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED_AMOUNT = 'FIXED_AMOUNT',
  FREE_SHIPPING = 'FREE_SHIPPING',
  BUY_X_GET_Y = 'BUY_X_GET_Y',
}

export enum CouponStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  USED = 'USED',
  DISABLED = 'DISABLED',
}

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  AUDIO = 'AUDIO',
  DOCUMENT = 'DOCUMENT',
  LOCATION = 'LOCATION',
}

export enum NotificationType {
  NEW_MESSAGE = 'NEW_MESSAGE',
  LISTING_UPDATE = 'LISTING_UPDATE',
  LISTING_SOLD = 'LISTING_SOLD',
  NEW_REVIEW = 'NEW_REVIEW',
  NEW_FOLLOWER = 'NEW_FOLLOWER',
  EVENT_REMINDER = 'EVENT_REMINDER',
  JOB_APPLICATION = 'JOB_APPLICATION',
  COUPON_AVAILABLE = 'COUPON_AVAILABLE',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
}

export enum ReportType {
  SPAM = 'SPAM',
  INAPPROPRIATE = 'INAPPROPRIATE',
  SCAM = 'SCAM',
  DUPLICATE = 'DUPLICATE',
  MISLEADING = 'MISLEADING',
  OTHER = 'OTHER',
}

export enum ReportStatus {
  PENDING = 'PENDING',
  UNDER_REVIEW = 'UNDER_REVIEW',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

// ============================================
// MODELS (matching Prisma schema exactly)
// ============================================

export interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  phone?: string;
  phoneVerified: boolean;
  avatar?: string;
  coverImage?: string;
  bio?: string;
  city?: string;
  state?: string;
  country: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  role: UserRole;
  status: UserStatus;
  language: string;
  timezone: string;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  totalListings: number;
  totalSales: number;
  totalPurchases: number;
  averageRating: number;
  totalReviews: number;
  lastLoginAt?: string;
  lastActiveAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description?: string;
  businessType: BusinessType;
  logo?: string;
  coverImage?: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  facebook?: string;
  instagram?: string;
  twitter?: string;
  tiktok?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
  openingHours?: Record<string, { open: string; close: string }>;
  status: BusinessStatus;
  verifiedAt?: string;
  rejectionReason?: string;
  plan: string;
  // Marketplace (pedidos online)
  acceptsOrders?: boolean;
  hasDelivery?: boolean;
  hasPickup?: boolean;
  deliveryFee?: number | string | null;
  minOrderValue?: number | string | null;
  preparationMinutes?: number | null;
  views: number;
  averageRating: number;
  totalReviews: number;
  totalFollowers: number;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  // Relations (when included)
  owner?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  categories?: Category[];
  images?: BusinessImage[];
  _count?: { followers: number; listings: number; reviews: number };
}

export interface BusinessImage {
  id: string;
  businessId: string;
  url: string;
  order: number;
  caption?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  color?: string;
  parentId?: string;
  level: number;
  order: number;
  isActive: boolean;
  isVisible: boolean;
  listingsCount: number;
  createdAt: string;
  updatedAt: string;
  children?: Category[];
  parent?: Category;
}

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
  latitude?: number;
  longitude?: number;
  status: ListingStatus;
  rejectionReason?: string;
  isFeatured: boolean;
  isBoosted: boolean;
  views: number;
  favorites: number;
  shares: number;
  attributes?: Record<string, unknown>;
  condition?: string;
  quantity: number;
  publishedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  // Relations (when included)
  category?: Pick<Category, 'id' | 'name' | 'slug' | 'icon'>;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar' | 'averageRating'>;
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'logo'>;
  images?: ListingImage[];
  isFavorited?: boolean;
}

export interface ListingImage {
  id: string;
  listingId: string;
  url: string;
  thumbnail?: string;
  order: number;
  caption?: string;
}

export interface Job {
  id: string;
  businessId: string;
  title: string;
  description: string;
  type: JobType;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency: string;
  salaryPeriod?: string;
  showSalary: boolean;
  location: string;
  isRemote: boolean;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  status: JobStatus;
  positions: number;
  views: number;
  applicationsCount: number;
  publishedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'logo' | 'city'>;
}

export interface JobApplication {
  id: string;
  jobId: string;
  userId: string;
  coverLetter?: string;
  resumeUrl?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  job?: Pick<Job, 'id' | 'title' | 'businessId'> & { business?: Pick<Business, 'name' | 'logo'> };
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar' | 'email'>;
}

export interface Event {
  id: string;
  businessId?: string;
  title: string;
  description: string;
  type: EventType;
  coverImage?: string;
  images: string[];
  location: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  isOnline: boolean;
  onlineLink?: string;
  startDate: string;
  endDate: string;
  timezone: string;
  maxAttendees?: number;
  currentAttendees: number;
  price?: number;
  isFree: boolean;
  status: EventStatus;
  views: number;
  shares: number;
  createdAt: string;
  updatedAt: string;
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'logo'>;
  _count?: { rsvps: number };
  userRsvp?: EventRsvp;
}

export interface EventRsvp {
  id: string;
  eventId: string;
  userId: string;
  status: string; // 'GOING' | 'INTERESTED' | 'NOT_GOING'
  attendees: number;
  createdAt: string;
}

export interface Coupon {
  id: string;
  businessId: string;
  title: string;
  description?: string;
  code: string;
  type: CouponType;
  discountValue: number;
  maxDiscount?: number;
  minPurchase?: number;
  image?: string;
  maxUsage?: number;
  maxUsagePerUser: number;
  currentUsage: number;
  startDate: string;
  endDate: string;
  status: CouponStatus;
  terms?: string;
  createdAt: string;
  updatedAt: string;
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'logo'>;
}

export interface Review {
  id: string;
  rating: number;
  title?: string;
  comment?: string;
  images: string[];
  userId: string;
  targetUserId?: string;
  businessId?: string;
  response?: string;
  respondedAt?: string;
  isVerified: boolean;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  targetUser?: Pick<User, 'id' | 'firstName' | 'lastName'>;
  business?: Pick<Business, 'id' | 'name' | 'slug'>;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  type: MessageType;
  content: string;
  mediaUrl?: string;
  metadata?: Record<string, unknown>;
  listingId?: string;
  isRead: boolean;
  readAt?: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  sender?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  receiver?: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
}

export interface Conversation {
  otherUser: Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;
  lastMessage: string;
  lastMessageDate: string;
  unreadCount: number;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  actionUrl?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  type: ReportType;
  listingId?: string;
  userId?: string;
  businessId?: string;
  reviewId?: string;
  messageId?: string;
  reporterId: string;
  reason: string;
  description?: string;
  screenshots: string[];
  status: ReportStatus;
  resolvedBy?: string;
  resolution?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// ============================================
// REQUEST TYPES (from OpenAPI DTOs)
// ============================================

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  city?: string;
  state?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateListingRequest {
  title: string;
  description: string;
  categoryId: string;
  type: ListingType;
  price?: number;
  currency?: string;
  businessId?: string;
  address?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  condition?: string;
  quantity?: number;
  attributes?: Record<string, unknown>;
  tags?: string[];
}

export interface CreateBusinessRequest {
  name: string;
  slug: string;
  description?: string;
  businessType: BusinessType;
  phone: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  facebook?: string;
  instagram?: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  openingHours?: Record<string, unknown>;
  categoryIds?: string[];
}

export interface CreateReviewRequest {
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
  targetUserId?: string;
  businessId?: string;
}

export interface SendMessageRequest {
  receiverId: string;
  content: string;
  type?: MessageType;
  mediaUrl?: string;
  listingId?: string;
}

export interface CreateReportRequest {
  type: string; // 'LISTING' | 'USER' | 'BUSINESS' | 'REVIEW' | 'MESSAGE'
  listingId?: string;
  userId?: string;
  businessId?: string;
  reviewId?: string;
  messageId?: string;
  reason: string;
  description?: string;
  screenshots?: string[];
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  bio?: string;
  city?: string;
  state?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  language?: string;
  timezone?: string;
  notificationsEnabled?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
}

// ============================================
// NAVIGATION TYPES
// ============================================

export type RootStackParamList = {
  Auth: undefined;
  App: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type AppTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  CreateTab: undefined;
  MessagesTab: undefined;
  BusinessTab: undefined;
  ProfileTab: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  Categories: undefined;
  CategoryListings: { categoryId: string; categoryName: string };
  ListingDetail: { id: string };
  BusinessDetail: { id: string };
  EventDetail: { id: string };
  JobDetail: { id: string };
  CouponDetail: { id: string };
  Listings: { categoryId?: string };
  Businesses: undefined;
  Events: undefined;
  Jobs: undefined;
  Coupons: undefined;
  Cart: undefined;
  OrderDetail: { id: string };
};

export type SearchStackParamList = {
  Search: undefined;
  ListingDetail: { id: string };
  BusinessDetail: { id: string };
  Cart: undefined;
  OrderDetail: { id: string };
};

export type MessagesStackParamList = {
  Conversations: undefined;
  Chat: { userId: string; userName: string; userAvatar?: string };
};

export type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  MyListings: undefined;
  Favorites: undefined;
  Settings: undefined;
  Notifications: undefined;
  CreateListing: undefined;
  CreateBusiness: undefined;
  MyOrders: undefined;
  Cart: undefined;
  OrderDetail: { id: string };
};

// ===============================
// Marketplace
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
  productName: string;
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
  cancelReason?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  preparingAt?: string | null;
  readyAt?: string | null;
  outForDeliveryAt?: string | null;
  deliveredAt?: string | null;
  items: OrderItem[];
  coupon?: { code: string } | null;
  business: { id: string; name: string; logo?: string | null; phone: string; whatsapp?: string | null };
}

export interface CreateOrderRequest {
  businessId: string;
  type: OrderType;
  paymentMethod: OrderPaymentMethod;
  items: { productId: string; quantity: number }[];
  deliveryAddress?: string;
  customerPhone?: string;
  customerNotes?: string;
  couponCode?: string;
}
