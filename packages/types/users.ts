import type { UserRole, UserStatus } from './enums';

export interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  /** Solo en `GET /auth/me`. `required`: hay que confirmar el correo para publicar. */
  emailVerification?: 'none' | 'optional' | 'required';
  firstName: string;
  lastName: string;
  phone?: string | null;
  phoneVerified: boolean;
  avatar?: string | null;
  coverImage?: string | null;
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  /** Barrio propio: el primero que se ofrece al filtrar anuncios. */
  neighborhood?: string | null;
  country?: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  role: UserRole;
  status: UserStatus;
  language?: string;
  timezone?: string;
  notificationsEnabled?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  totalListings?: number;
  totalSales?: number;
  totalPurchases?: number;
  averageRating?: number;
  totalReviews?: number;
  lastLoginAt?: string | null;
  lastActiveAt?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Solo en los listados del admin. */
  _count?: { listings?: number; reviews?: number; sentMessages?: number };
}

/** Datos mínimos de un usuario embebidos en otras respuestas. */
export type UserSummary = Pick<User, 'id' | 'firstName' | 'lastName' | 'avatar'>;

/** Lo que ve cualquiera de otra persona en `GET /users/:id` (sin contacto ni datos de la cuenta). */
export type PublicProfile = Pick<
  User,
  | 'id' | 'firstName' | 'lastName' | 'avatar' | 'coverImage' | 'bio' | 'city' | 'state' | 'country'
  | 'totalListings' | 'totalSales' | 'averageRating' | 'totalReviews' | 'createdAt'
>;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  city?: string;
  state?: string;
  /** Token de invitación al equipo (admin). */
  inviteToken?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  bio?: string;
  city?: string;
  state?: string;
  neighborhood?: string | null;
  address?: string;
  latitude?: number;
  longitude?: number;
  language?: string;
  timezone?: string;
  notificationsEnabled?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
}
