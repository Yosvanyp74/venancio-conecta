import { SubscriptionPlan } from '@prisma/client';
import { DAY_MS } from '../listings/listing-expiry';

export const MONETIZATION_KEY = 'monetization.settings';

/** off: nadie lo ve ni se aplica · test: solo las cuentas de prueba · free: todos, sin precios · on: todos, de pago. */
export const FEATURE_STATES = ['off', 'test', 'free', 'on'] as const;
export type FeatureState = (typeof FEATURE_STATES)[number];
/** Los planes no tienen «free»: gratis para todos es tenerlos apagados. */
export const PLAN_STATES = ['off', 'test', 'on'] as const satisfies readonly FeatureState[];
export type PlanState = (typeof PLAN_STATES)[number];

/** Lo que se puede encender. Una función nueva se añade aquí, en el DTO y en `packages/types`. */
export const FEATURES = ['plans', 'highlights', 'banners'] as const;
export type Feature = (typeof FEATURES)[number];

export const BANNER_PLACEMENTS = ['HOME', 'LISTINGS', 'JOBS'] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];

export const PLAN_IDS = ['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] as const satisfies readonly SubscriptionPlan[];

/** `null` = sin límite. Un campo nuevo solo se añade aquí si el servidor lo aplica. */
export interface PlanConfig {
  plan: SubscriptionPlan;
  price: number;
  maxProducts: number | null;
  maxCoupons: number | null;
  onlineOrders: boolean;
  /** Se ofrece a los comercios. Quien ya lo tenga lo conserva aunque se retire. */
  available: boolean;
}

export interface HighlightPrice {
  days: number;
  price: number;
}

export interface CompanyData {
  legalName: string;
  cnpj: string;
  address: string;
  email: string;
}

export interface MonetizationSettings {
  features: Record<Exclude<Feature, 'plans'>, FeatureState> & { plans: PlanState };
  /** Cuándo pasó `plans` a «on»: desde ahí corre el plazo de gracia. */
  plansActivatedAt: string | null;
  graceDays: number;
  /** Precios y pago de los planes también en la app móvil. Aparte, porque Apple y Google ponen condiciones a lo que se cobra en ella. */
  mobilePlans: boolean;
  /** Lo mismo con los destacados y los banners. Apple los nombra en sus normas (3.1.3(g)), así que van con su propio interruptor. */
  mobileAds: boolean;
  testUserIds: string[];
  company: CompanyData;
  plans: PlanConfig[];
  highlightPrices: { listing: HighlightPrice[]; job: HighlightPrice[] };
  /** Por semana. */
  bannerPrices: Record<BannerPlacement, number>;
}

// Precios y límites de docs/negocio. Los pedidos con pago al recibir quedan en todos los planes.
export const DEFAULT_MONETIZATION: MonetizationSettings = {
  features: { plans: 'off', highlights: 'off', banners: 'off' },
  plansActivatedAt: null,
  graceDays: 30,
  mobilePlans: false,
  mobileAds: false,
  testUserIds: [],
  company: { legalName: '', cnpj: '', address: '', email: '' },
  plans: [
    { plan: 'FREE', price: 0, maxProducts: 5, maxCoupons: 1, onlineOrders: true, available: true },
    { plan: 'BASIC', price: 49, maxProducts: 30, maxCoupons: 5, onlineOrders: true, available: true },
    { plan: 'PREMIUM', price: 129, maxProducts: null, maxCoupons: null, onlineOrders: true, available: true },
    // Su ventaja es el pago en línea, que aún no existe: no se ofrece.
    { plan: 'ENTERPRISE', price: 249, maxProducts: null, maxCoupons: null, onlineOrders: true, available: false },
  ],
  highlightPrices: {
    listing: [{ days: 7, price: 15 }, { days: 15, price: 29 }, { days: 30, price: 49 }],
    job: [{ days: 30, price: 49 }],
  },
  bannerPrices: { HOME: 400, LISTINGS: 200, JOBS: 200 },
};

/** Lo guardado puede ser de antes de que existiera alguna función. */
export type StoredMonetization = Partial<Omit<MonetizationSettings, 'features'>> & { features?: Partial<MonetizationSettings['features']> };

export function withDefaults(stored: StoredMonetization | null | undefined): MonetizationSettings {
  const d = DEFAULT_MONETIZATION;
  return {
    ...d,
    ...stored,
    features: { ...d.features, ...stored?.features },
    company: { ...d.company, ...stored?.company },
    highlightPrices: { ...d.highlightPrices, ...stored?.highlightPrices },
    bannerPrices: { ...d.bannerPrices, ...stored?.bannerPrices },
    plans: d.plans.map((p) => ({ ...p, ...stored?.plans?.find((s) => s.plan === p.plan) })),
  };
}

/** CNPJ sin puntuación. Desde julio de 2026 los nuevos pueden llevar letras (menos los dos dígitos finales). */
export const cleanCnpj = (value: string) => value.replace(/[.\-/\s]/g, '').toUpperCase();

export function isValidCnpj(value: string): boolean {
  const cnpj = cleanCnpj(value);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(.)\1+$/.test(cnpj)) return false;
  const digit = (length: number) => {
    let sum = 0;
    for (let i = length - 1, weight = 2; i >= 0; i--, weight = weight === 9 ? 2 : weight + 1) {
      sum += (cnpj.charCodeAt(i) - 48) * weight;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return digit(12) === Number(cnpj[12]) && digit(13) === Number(cnpj[13]);
}

/** El mismo día y hora `months` meses después; si ese mes no lo tiene, el último (31 de enero → 28 de febrero). */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCMonth(result.getUTCMonth() + months);
  if (result.getUTCDate() !== day) result.setUTCDate(0);
  return result;
}

type PlannedBusiness = { userId: string; plan: SubscriptionPlan; planExpiresAt: Date | null; createdAt: Date };

/** Un plan vencido vuelve a ser el gratuito. */
export function currentPlan(business: Pick<PlannedBusiness, 'plan' | 'planExpiresAt'>, now = new Date()): SubscriptionPlan {
  return business.planExpiresAt && business.planExpiresAt <= now ? 'FREE' : business.plan;
}

/** ¿Está encendida para esta persona? Con «test», solo para las cuentas de prueba. */
export function featureApplies(s: MonetizationSettings, feature: Feature, userId?: string | null): boolean {
  const state = s.features[feature];
  return state === 'on' || state === 'free' || (state === 'test' && !!userId && s.testUserIds.includes(userId));
}

/** ¿Se le enseñan precios? En modo gratis no hay nada que contratar. */
export function pricesApply(s: MonetizationSettings, feature: Feature, userId?: string | null): boolean {
  return s.features[feature] !== 'free' && featureApplies(s, feature, userId);
}

/** ¿Hay planes para este negocio? Con «test», solo si su dueño es una cuenta de prueba. */
export function plansApply(s: MonetizationSettings, business: Pick<PlannedBusiness, 'userId'>): boolean {
  return featureApplies(s, 'plans', business.userId);
}

/** Los negocios anteriores a la activación siguen sin límites hasta esta fecha; `null` si ya pasó o no les toca. */
export function graceUntil(s: MonetizationSettings, business: Pick<PlannedBusiness, 'createdAt'>, now = new Date()): Date | null {
  if (s.features.plans !== 'on' || !s.plansActivatedAt) return null;
  const activatedAt = new Date(s.plansActivatedAt);
  const until = new Date(activatedAt.getTime() + s.graceDays * DAY_MS);
  return business.createdAt < activatedAt && now < until ? until : null;
}

/** Límites que hay que aplicar ahora mismo; `null` si no hay ninguno. */
export function activeLimits(s: MonetizationSettings, business: PlannedBusiness, now = new Date()): PlanConfig | null {
  if (!plansApply(s, business) || graceUntil(s, business, now)) return null;
  const plan = currentPlan(business, now);
  return s.plans.find((p) => p.plan === plan)!;
}
