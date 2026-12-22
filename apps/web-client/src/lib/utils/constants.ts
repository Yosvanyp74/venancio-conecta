export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Venancio Conecta';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4200/api';
// Ciudad activa (multi-ciudad): se envía al backend en la cabecera X-City
export const CITY_SLUG = process.env.NEXT_PUBLIC_CITY || 'venancio-aires';

export const LISTING_TYPES = [
  { value: 'PRODUCT' },
  { value: 'SERVICE' },
  { value: 'VEHICLE' },
  { value: 'PROPERTY' },
] as const;

export const JOB_TYPES = [
  { value: 'FULL_TIME' },
  { value: 'PART_TIME' },
  { value: 'FREELANCE' },
  { value: 'INTERNSHIP' },
  { value: 'CONTRACT' },
  { value: 'DAILY' },
] as const;

export const CONDITIONS = [
  { value: 'NEW' },
  { value: 'LIKE_NEW' },
  { value: 'GOOD' },
  { value: 'FAIR' },
  { value: 'POOR' },
] as const;

export const DEFAULT_PAGE_SIZE = 20;
