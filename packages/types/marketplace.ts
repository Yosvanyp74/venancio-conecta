import type { BusinessType, OrderPaymentMethod, OrderStatus, OrderType, PaymentMethod, PaymentStatus, ProductKind, ProductUnit } from './enums';
import type { Money } from './common';
import type { Business } from './business';

export interface Product {
  kind: ProductKind | null;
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
  isActive?: boolean;
  isFeatured: boolean;
  order?: number;
}

/** Cuerpo para crear/editar un producto desde el panel del comerciante. */
export interface ProductInput {
  kind: ProductKind;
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
  businessId?: string;
  userId?: string;
  type: OrderType;
  status: OrderStatus;
  paymentMethod: PaymentMethod | string;
  paymentStatus: PaymentStatus | string;
  subtotal: Money;
  deliveryFee: Money;
  discount: Money;
  total: Money;
  deliveryAddress?: string | null;
  customerPhone?: string | null;
  customerNotes?: string | null;
  /** Solo visible para el negocio. */
  internalNotes?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  preparingAt?: string | null;
  readyAt?: string | null;
  outForDeliveryAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  items: OrderItem[];
  coupon?: { id?: string; code: string; title?: string } | null;
  business: Pick<Business, 'id' | 'name' | 'phone'> & {
    slug?: string;
    logo?: string | null;
    whatsapp?: string | null;
    address?: string;
  };
  /** Cliente: lo incluye la API del comerciante. */
  user?: { id: string; firstName: string; lastName: string; email: string; phone?: string | null };
  /** Transiciones que el panel puede ofrecer (lo calcula el backend). */
  nextStatuses?: OrderStatus[];
}

/** Pedido tal como lo devuelve la API del comerciante (incluye cliente y transiciones). */
export type MerchantOrder = Order & {
  user: NonNullable<Order['user']>;
  nextStatuses: OrderStatus[];
};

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

export interface MerchantSummary {
  business: Pick<
    Business,
    'id' | 'name' | 'status' | 'acceptsOrders' | 'views' | 'averageRating' | 'totalReviews' | 'totalFollowers' | 'totalOrders'
  >;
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

/** Un comercio con catálogo, sin campos privados de propietario o verificación. */
export type StorefrontBusiness = Pick<Business,
  'id' | 'name' | 'slug' | 'businessType' | 'logo' | 'coverImage' | 'city' | 'state' |
  'openStatus' | 'averageRating' | 'totalReviews' | 'acceptsOrders' |
  'hasPickup' | 'hasDelivery' | 'deliveryFee' | 'preparationMinutes'
>;
export interface BusinessStorefront { business: StorefrontBusiness; products: Product[] }
export interface StorefrontQuery { page?: number; limit?: number; search?: string; type?: BusinessType }

/** Filtros del catálogo de productos disponibles de la ciudad. */
export interface ProductBrowseQuery extends Omit<StorefrontQuery, 'type'> { kind?: ProductKind; onSale?: boolean; minPrice?: number; maxPrice?: number; sort?: 'newest' | 'priceAsc' | 'priceDesc' }
