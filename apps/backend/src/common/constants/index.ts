/**
 * Constantes globales de la aplicación
 */

// Nombre de la marca (el backend no importa `packages`: el mismo de packages/brand/tokens.js)
export const APP_NAME = 'Pertora';

// Paginación
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

// Cache TTL (segundos)
export const CACHE_TTL = {
  SHORT: 60, // 1 minuto
  MEDIUM: 300, // 5 minutos
  LONG: 3600, // 1 hora
  DAY: 86400, // 1 día
} as const;

// Redis key prefixes
export const REDIS_KEYS = {
  REFRESH_TOKEN: 'refresh_token:',
  PHONE_OTP: 'phone_otp:',
  FEATURED_LISTINGS: 'listings:featured',
  CATEGORIES_ALL: 'categories:all',
  SEARCH_RESULTS: 'search:',
  USER_PROFILE: 'user:profile:',
} as const;

// File upload
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

// Verification
export const PHONE_OTP_TTL = 10 * 60; // 10 minutos
export const PHONE_OTP_EXPIRY = PHONE_OTP_TTL;
export const MAX_LOGIN_ATTEMPTS = 5;

// Security
export const BCRYPT_ROUNDS = 10;

// Cache TTL shortcuts
export const CATEGORIES_CACHE_TTL = CACHE_TTL.LONG; // 1 hora
export const LISTINGS_FEATURED_TTL = CACHE_TTL.MEDIUM; // 5 minutos
