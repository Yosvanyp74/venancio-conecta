import type { Business } from './business';
import type { Job } from './content';
import type { Money } from './common';
import type { PaymentMethod, PaymentStatus, SubscriptionPlan, SubscriptionStatus } from './enums';

/** off: nadie lo ve · test: solo las cuentas de prueba · free: todos, sin precios · on: todos, de pago. */
export type FeatureState = 'off' | 'test' | 'free' | 'on';

export type MonetizationFeature = 'plans' | 'highlights' | 'banners';

export const BANNER_PLACEMENTS = ['HOME', 'LISTINGS', 'JOBS'] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];

export interface HighlightPrice {
  days: number;
  price: number;
}
export interface HighlightPrices {
  listing: HighlightPrice[];
  job: HighlightPrice[];
}

/** `null` = sin límite. */
export interface PlanConfig {
  plan: SubscriptionPlan;
  price: number;
  maxProducts: number | null;
  maxCoupons: number | null;
  onlineOrders: boolean;
  available: boolean;
}

/** Lo que gestiona la administración (`/monetization/admin`). */
export interface MonetizationSettings {
  /** `plans` no admite `free`. */
  features: Record<MonetizationFeature, FeatureState>;
  plansActivatedAt: string | null;
  graceDays: number;
  /** Precios y pago de los planes también en la app móvil. */
  mobilePlans: boolean;
  /** Lo mismo con los destacados y los banners. */
  mobileAds: boolean;
  testEmails: string[];
  company: { legalName: string; cnpj: string; address: string; email: string };
  plans: PlanConfig[];
  highlightPrices: HighlightPrices;
  /** Por semana. */
  bannerPrices: Record<BannerPlacement, number>;
  /** Mercado Pago: si hay credenciales en el servidor y si se pueden comprobar sus avisos. Solo lectura. */
  payments: { connected: boolean; webhook: boolean };
}

/** `GET /ads/banner`: lo que se muestra. Sin `link`, lleva a la ficha del negocio. */
export interface AdBanner {
  id: string;
  title: string;
  image: string;
  link: string | null;
  businessId: string | null;
}

export interface BannerResult {
  id: string;
  title: string;
  image: string;
  placement: BannerPlacement;
  startDate: string;
  endDate: string;
  isActive: boolean;
  impressions: number;
  clicks: number;
  /** Los que paga un comercio esperan aprobación. */
  review: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectReason: string | null;
  weeks: number | null;
}

export interface AdminBanner extends BannerResult {
  link: string | null;
  businessId: string | null;
  business: Pick<Business, 'id' | 'name'> | null;
  targetCities: string[];
}

export interface AdminHighlight {
  id: string;
  startsAt: string;
  endsAt: string;
  listing: { id: string; title: string } | null;
  job: { id: string; title: string } | null;
}

/** `GET /ads/highlights/options`: precios para destacar algo propio. */
export type HighlightOptions = { enabled: false } | { enabled: true; prices: HighlightPrices; onlinePayment: boolean; mobile: boolean; contactEmail: string | null };

/** `GET /ads/business/:businessId`: página «Publicidad» del comerciante. `prices: null` = modo gratis. */
export type BusinessAds =
  | { enabled: false }
  | {
      enabled: true;
      highlights: { prices: HighlightPrices | null; jobs: (Pick<Job, 'id' | 'title'> & { featuredUntil: string })[] } | null;
      banners: { prices: Record<BannerPlacement, number> | null; items: BannerResult[] } | null;
      /** Se paga aquí mismo; si no, escribiendo a `contactEmail`. */
      onlinePayment: boolean;
      /** En la app móvil se ven los precios y se puede pagar. */
      mobile: boolean;
      contactEmail: string | null;
    };

/** Plan de un negocio para su dueño (`/monetization/plans/:businessId`). */
export type BusinessPlan =
  | { enabled: false }
  | {
      enabled: true;
      /** Los planes solo están encendidos para cuentas de prueba. */
      test: boolean;
      plan: SubscriptionPlan;
      expiresAt: string | null;
      /** Hasta esta fecha no se aplica ningún límite. */
      graceUntil: string | null;
      usage: { products: number; coupons: number };
      limits: PlanConfig;
      plans: PlanConfig[];
      /** Renovación automática; `PENDING` = aún sin autorizar en Mercado Pago. */
      subscription: { plan: SubscriptionPlan; status: SubscriptionStatus; price: Money; nextBillingDate: string | null; checkoutUrl: string | null } | null;
      onlinePayment: boolean;
      /** En la app móvil se ven los precios y se puede pagar. */
      mobile: boolean;
      contactEmail: string | null;
    };

/** `GET /monetization/plans`: en la app móvil, para quien aún no tiene negocio. */
export type PlanOffer = { enabled: false } | { enabled: true; plans: PlanConfig[] };

export type PaymentType = 'HIGHLIGHT' | 'BANNER' | 'PLAN';

/** Al contratar (`POST /payments/highlight|banner|plan`). Se paga en `/payments/[id]`. */
export interface OpenedPayment {
  id: string;
}

/** `POST /payments/:id/app-link`: página de pago que se abre dentro de la app; su clave dura 2 horas. */
export interface PaymentAppLink {
  url: string;
}

/** `POST /payments/:id/pay`. De la tarjeta solo viaja el `token` que da el formulario de Mercado Pago. */
export type PayInput =
  | { method: 'PIX' }
  | { method: 'CARD'; token: string; paymentMethodId: string; paymentTypeId: string; document: string };

/** `GET /payments/:id` */
export interface Payment {
  id: string;
  type: PaymentType;
  status: PaymentStatus;
  description: string | null;
  amount: Money;
  method: PaymentMethod;
  businessId: string | null;
  createdAt: string;
  paidAt: string | null;
  refundedAt: string | null;
  /** Pix por pagar: `code` es el «copia e cola» e `image`, el QR (PNG en base64). */
  pix: { code: string; image: string | null; expiresAt: string } | null;
  /** Tarjeta en revisión: aún no hay resultado. */
  processing: boolean;
  /** El último intento no se aprobó; se puede volver a intentar. */
  rejected: boolean;
  /** Todavía se puede pagar. */
  payable: boolean;
  /** Clave pública de Mercado Pago para el formulario de tarjeta; sin ella solo se ofrece Pix. */
  cardKey: string | null;
  /** Solo al abrirlo con la clave de la app. */
  payerEmail?: string;
}

export interface AdminPayment extends Payment {
  /** Cobrado y sin entregar; el sistema sigue intentando devolverlo. */
  problem: string | null;
  externalId: string | null;
  user: { id: string; firstName: string; lastName: string };
  business: Pick<Business, 'id' | 'name'> | null;
}

export interface AdminSubscription {
  id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  price: Money;
  nextBillingDate: string | null;
  business: Pick<Business, 'id' | 'name'>;
}
