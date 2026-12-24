import type { CouponStatus, CouponType, EventStatus, EventType, JobStatus, JobType } from './enums';
import type { Money } from './common';
import type { Business } from './business';
import type { User, UserSummary } from './users';

type BusinessRef = Pick<Business, 'id' | 'name' | 'slug' | 'logo'>;

// ---- Eventos ----
export interface EventRsvp {
  id: string;
  eventId: string;
  userId: string;
  status: string; // 'GOING' | 'INTERESTED' | 'NOT_GOING'
  attendees: number;
  createdAt: string;
}

/** `GET /events/:id/rsvp`: respuesta del usuario actual. */
export interface MyRsvp {
  status: 'GOING' | 'INTERESTED' | 'NOT_GOING' | null;
}

export interface Event {
  id: string;
  businessId?: string | null;
  title: string;
  description: string;
  type: EventType;
  coverImage?: string | null;
  images?: string[];
  location: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isOnline: boolean;
  onlineLink?: string | null;
  startDate: string;
  endDate: string;
  timezone?: string;
  maxAttendees?: number | null;
  currentAttendees: number;
  price?: Money | null;
  isFree: boolean;
  status: EventStatus;
  views?: number;
  shares?: number;
  createdAt?: string;
  updatedAt?: string;
  business?: BusinessRef;
  _count?: { rsvps: number };
}

/** Pestañas de `GET /events/manage/:businessId`. */
export type EventPeriod = 'upcoming' | 'past' | 'cancelled';

// ---- Vagas (empleo) ----
export interface Job {
  id: string;
  /** null en los trabajos por días (DAILY): son de la persona (`user`), no de un negocio. */
  businessId: string | null;
  userId?: string | null;
  title: string;
  description: string;
  type: JobType;
  salaryMin?: Money | null;
  salaryMax?: Money | null;
  salaryCurrency?: string;
  salaryPeriod?: string | null;
  showSalary?: boolean;
  location: string;
  isRemote: boolean;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  status: JobStatus;
  positions?: number;
  /** Solo en DAILY: primer y último día; `salaryMin` es el pago por persona y día (null = a convenir). */
  startDate?: string | null;
  endDate?: string | null;
  includesMeals?: boolean;
  includesTransport?: boolean;
  isFeatured?: boolean;
  featuredUntil?: string | null;
  views?: number;
  applicationsCount?: number;
  publishedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'logo'> & Partial<Pick<Business, 'city' | 'userId'>>;
  user?: Pick<User, 'id' | 'firstName' | 'lastName'> & { avatar?: string | null; createdAt?: string } | null;
  _count?: { applications: number };
}

/** Datos de POST /jobs/day y PATCH /jobs/day/:id. Los días van como AAAA-MM-DD. */
export interface DayJobRequest {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  positions: number;
  dailyPay: number | null;
  location: string;
  includesMeals: boolean;
  includesTransport: boolean;
}

/** Persona interesada en un trabajo por días: sin correo ni teléfono, el contacto es por el chat. */
export type DayJobApplicant = Omit<JobApplication, 'user'> & {
  user: Pick<User, 'id' | 'firstName' | 'lastName'> & { avatar?: string | null };
};

export interface JobApplication {
  id: string;
  jobId?: string;
  userId?: string;
  status: string;
  coverLetter?: string | null;
  resumeUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
  job?: Pick<Job, 'id' | 'title' | 'businessId'> & { business?: Pick<Business, 'name' | 'logo'> };
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'> & Partial<Pick<User, 'avatar' | 'phone'>>;
}

/** Candidatura tal como la devuelve la API del comerciante (siempre con el candidato). */
export type MerchantJobApplication = JobApplication & { user: NonNullable<JobApplication['user']> };

// ---- Cupones ----
export interface Coupon {
  id: string;
  businessId: string;
  title: string;
  description?: string | null;
  code: string;
  type: CouponType;
  discountValue: Money;
  maxDiscount?: Money | null;
  minPurchase?: Money | null;
  image?: string | null;
  maxUsage?: number | null;
  maxUsagePerUser?: number;
  currentUsage: number;
  startDate: string;
  endDate: string;
  status: CouponStatus;
  terms?: string | null;
  createdAt?: string;
  updatedAt?: string;
  business?: BusinessRef;
  _count?: { usages: number };
}

// ---- Reseñas ----
export interface Review {
  id: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  images?: string[];
  userId: string;
  targetUserId?: string | null;
  businessId?: string | null;
  response?: string | null;
  respondedAt?: string | null;
  isVerified?: boolean;
  helpfulCount?: number;
  createdAt: string;
  updatedAt?: string;
  user?: UserSummary;
  targetUser?: Pick<User, 'id' | 'firstName' | 'lastName'>;
  business?: Pick<Business, 'id' | 'name' | 'slug'> & Partial<Pick<Business, 'logo'>>;
}

export interface CreateReviewRequest {
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
  targetUserId?: string;
  businessId?: string;
}
