import type { ListingStatus, ListingType } from './enums';
import type { Money } from './common';
import type { Business } from './business';
import type { UserSummary, User } from './users';

export interface Category {
  id: string;
  /** Nombre ya localizado por el backend (según Accept-Language / idioma pedido). */
  name: string;
  nameEs?: string;
  namePt?: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  image?: string | null;
  color?: string | null;
  parentId?: string | null;
  level?: number;
  order: number;
  isActive: boolean;
  isVisible?: boolean;
  /** Anuncios activos, incluidas las subcategorías (en `GET /categories`). */
  listingsCount?: number;
  createdAt?: string;
  updatedAt?: string;
  children?: Category[];
  parent?: Category;
  _count?: { listings: number };
}

export interface ListingImage {
  id: string;
  listingId?: string;
  url: string;
  thumbnail?: string | null;
  order: number;
  caption?: string | null;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  type: ListingType;
  price: Money;
  originalPrice?: Money | null;
  currency: string;
  isNegotiable: boolean;
  userId: string;
  businessId?: string | null;
  location?: string | null;
  city?: string | null;
  state?: string | null;
  /** Uno de `CityInfo.neighborhoods`. */
  neighborhood?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: ListingStatus;
  rejectionReason?: string | null;
  isFeatured: boolean;
  /** Hasta cuándo está destacado. */
  featuredUntil?: string | null;
  views: number;
  favoritesCount: number;
  shares?: number;
  attributes?: Record<string, unknown> | null;
  condition?: string | null;
  quantity: number;
  publishedAt?: string | null;
  /** Después de esta fecha deja de listarse; se renueva con POST /listings/:id/renew. */
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  // Relaciones (cuando el endpoint las incluye)
  category?: Category;
  user?: UserSummary & Partial<Pick<User, 'averageRating'>>;
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'logo'>;
  images?: ListingImage[];
  isFavorited?: boolean;
}

export interface CreateListingRequest {
  title: string;
  description: string;
  categoryId: string;
  type: ListingType;
  price?: number;
  originalPrice?: number;
  currency?: string;
  isNegotiable?: boolean;
  businessId?: string;
  location?: string;
  address?: string;
  city?: string;
  state?: string;
  neighborhood?: string;
  latitude?: number;
  longitude?: number;
  condition?: string;
  quantity?: number;
  attributes?: Record<string, unknown>;
  tags?: string[];
  images?: string[];
}

/** `imageUrls`: todas las fotos que quedan, en orden. `null` vacía el dato. */
export type UpdateListingRequest = Partial<Omit<CreateListingRequest, 'city' | 'state' | 'neighborhood' | 'condition' | 'images'>> & {
  city?: string | null;
  state?: string | null;
  neighborhood?: string | null;
  condition?: string | null;
  imageUrls?: string[];
  status?: 'ACTIVE' | 'SOLD';
};
