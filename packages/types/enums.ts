// Enums del esquema Prisma (backend/prisma/schema.prisma). Mantener en sincronía.
// Cada enum es un objeto `as const` (valores en runtime) + un tipo unión con el mismo nombre,
// así sirven tanto para `UserRole.ADMIN` como para anotar `role: UserRole`.

function make<const T extends readonly string[]>(values: T) {
  return Object.fromEntries(values.map((v) => [v, v])) as { [K in T[number]]: K };
}

export const UserRole = make(['USER', 'BUSINESS', 'MODERATOR', 'ADMIN'] as const);
export type UserRole = keyof typeof UserRole;

export const UserStatus = make(['ACTIVE', 'SUSPENDED', 'BANNED', 'PENDING_VERIFICATION'] as const);
export type UserStatus = keyof typeof UserStatus;

export const ListingStatus = make(['DRAFT', 'ACTIVE', 'SOLD', 'INACTIVE', 'PENDING_APPROVAL', 'REJECTED'] as const);
export type ListingStatus = keyof typeof ListingStatus;

export const ListingType = make(['PRODUCT', 'SERVICE', 'VEHICLE', 'PROPERTY', 'JOB'] as const);
export type ListingType = keyof typeof ListingType;

export const BusinessStatus = make(['PENDING', 'VERIFIED', 'SUSPENDED', 'REJECTED'] as const);
export type BusinessStatus = keyof typeof BusinessStatus;

export const BusinessType = make([
  'RESTAURANT', 'RETAIL', 'SERVICE', 'PROFESSIONAL', 'ENTERTAINMENT', 'HEALTH', 'EDUCATION', 'OTHER',
] as const);
export type BusinessType = keyof typeof BusinessType;

export const EventStatus = make(['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED'] as const);
export type EventStatus = keyof typeof EventStatus;

export const EventType = make(['PUBLIC', 'PRIVATE', 'BUSINESS'] as const);
export type EventType = keyof typeof EventType;

export const JobType = make(['FULL_TIME', 'PART_TIME', 'FREELANCE', 'CONTRACT', 'INTERNSHIP', 'DAILY'] as const);
export type JobType = keyof typeof JobType;

export const JobStatus = make(['ACTIVE', 'FILLED', 'CLOSED', 'EXPIRED'] as const);
export type JobStatus = keyof typeof JobStatus;

export const CouponType = make(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING', 'BUY_X_GET_Y'] as const);
export type CouponType = keyof typeof CouponType;

export const CouponStatus = make(['ACTIVE', 'EXPIRED', 'USED', 'DISABLED'] as const);
export type CouponStatus = keyof typeof CouponStatus;

export const MessageType = make(['TEXT', 'IMAGE', 'AUDIO', 'DOCUMENT', 'LOCATION'] as const);
export type MessageType = keyof typeof MessageType;

export const NotificationType = make([
  'NEW_MESSAGE', 'LISTING_UPDATE', 'LISTING_SOLD', 'NEW_REVIEW', 'NEW_FOLLOWER', 'EVENT_REMINDER',
  'JOB_APPLICATION', 'COUPON_AVAILABLE', 'SYSTEM_ANNOUNCEMENT', 'NEW_ORDER', 'ORDER_UPDATE',
  'ALERT_MATCH',
] as const);
export type NotificationType = keyof typeof NotificationType;

export const ReportType = make(['SPAM', 'INAPPROPRIATE', 'SCAM', 'DUPLICATE', 'MISLEADING', 'OTHER'] as const);
export type ReportType = keyof typeof ReportType;

export const ReportStatus = make(['PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'] as const);
export type ReportStatus = keyof typeof ReportStatus;

export const PaymentStatus = make(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'] as const);
export type PaymentStatus = keyof typeof PaymentStatus;

export const PaymentMethod = make([
  'CREDIT_CARD', 'DEBIT_CARD', 'PIX', 'MERCADOPAGO', 'STRIPE', 'CASH', 'BANK_TRANSFER',
] as const);
export type PaymentMethod = keyof typeof PaymentMethod;

/** Métodos que acepta hoy el checkout (pago offline). */
export type OrderPaymentMethod = Extract<PaymentMethod, 'CASH' | 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD'>;

export const ProductKind = make(['FOOD', 'GOODS', 'SERVICE'] as const);
export type ProductKind = keyof typeof ProductKind;

export const ProductUnit = make(['UN', 'KG', 'G', 'L', 'ML', 'PCT', 'CX'] as const);
export type ProductUnit = keyof typeof ProductUnit;

export const OrderType = make(['DELIVERY', 'PICKUP'] as const);
export type OrderType = keyof typeof OrderType;

export const OrderStatus = make([
  'PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED',
] as const);
export type OrderStatus = keyof typeof OrderStatus;

export const SubscriptionPlan = make(['FREE', 'BASIC', 'PREMIUM', 'ENTERPRISE'] as const);
export type SubscriptionPlan = keyof typeof SubscriptionPlan;

export const SubscriptionStatus = make(['PENDING', 'ACTIVE', 'PAUSED', 'CANCELLED', 'EXPIRED'] as const);
export type SubscriptionStatus = keyof typeof SubscriptionStatus;
