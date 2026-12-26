import type { BusinessStatus, BusinessType, SubscriptionPlan } from './enums';
import type { Money, OpeningHours, OpenStatus } from './common';
import type { Category } from './catalog';
import type { User } from './users';

export interface BusinessImage {
  id: string;
  businessId?: string;
  url: string;
  order?: number;
  caption?: string | null;
}

export interface CityRef {
  id: string;
  name: string;
  slug: string;
}

export interface Business {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description?: string | null;
  businessType: BusinessType;
  logo?: string | null;
  coverImage?: string | null;
  phone: string;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  twitter?: string | null;
  tiktok?: string | null;
  address: string;
  city: string;
  state: string;
  country?: string;
  postalCode?: string | null;
  latitude: number;
  longitude: number;
  openingHours?: OpeningHours | null;
  /** `null` si no publicó su horario. */
  openStatus?: OpenStatus | null;
  status: BusinessStatus;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  plan?: SubscriptionPlan;
  planExpiresAt?: string | null;
  // Marketplace (pedidos online)
  acceptsOrders?: boolean;
  hasDelivery?: boolean;
  hasPickup?: boolean;
  deliveryFee?: Money | null;
  minOrderValue?: Money | null;
  deliveryRadiusKm?: number | null;
  preparationMinutes?: number | null;
  totalOrders?: number;
  views: number;
  averageRating: number;
  totalReviews: number;
  totalFollowers: number;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt?: string;
  // Relaciones (cuando el endpoint las incluye)
  owner?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email' | 'avatar'>;
  cityRef?: CityRef | null;
  categories?: Category[];
  images?: BusinessImage[];
  _count?: {
    followers?: number;
    listings?: number;
    reviews?: number;
    events?: number;
    jobs?: number;
    coupons?: number;
    products?: number;
    orders?: number;
  };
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
