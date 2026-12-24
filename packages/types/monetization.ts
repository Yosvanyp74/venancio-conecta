import type { Business } from './business';
import type { Job } from './content';
import type { SubscriptionPlan } from './enums';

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
  testEmails: string[];
  company: { legalName: string; cnpj: string; address: string; email: string };
  plans: PlanConfig[];
  highlightPrices: HighlightPrices;
  /** Por semana. */
  bannerPrices: Record<BannerPlacement, number>;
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
export type HighlightOptions = { enabled: false } | { enabled: true; prices: HighlightPrices; contactEmail: string | null };

/** `GET /ads/business/:businessId`: página «Publicidad» del comerciante. `prices: null` = modo gratis. */
export type BusinessAds =
  | { enabled: false }
  | {
      enabled: true;
      highlights: { prices: HighlightPrices | null; jobs: (Pick<Job, 'id' | 'title'> & { featuredUntil: string })[] } | null;
      banners: { prices: Record<BannerPlacement, number> | null; items: BannerResult[] } | null;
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
      contactEmail: string | null;
    };
