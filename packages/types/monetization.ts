import type { SubscriptionPlan } from './enums';

/** off: nadie lo ve · test: solo las cuentas de prueba · on: todos. */
export type FeatureState = 'off' | 'test' | 'on';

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
  features: { plans: FeatureState };
  plansActivatedAt: string | null;
  graceDays: number;
  testEmails: string[];
  company: { legalName: string; cnpj: string; address: string; email: string };
  plans: PlanConfig[];
}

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
