export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Venancio Conecta';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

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
  { value: 'TEMPORARY' },
] as const;

export const CONDITIONS = [
  { value: 'NEW' },
  { value: 'LIKE_NEW' },
  { value: 'GOOD' },
  { value: 'FAIR' },
  { value: 'POOR' },
] as const;

export const DEFAULT_PAGE_SIZE = 20;
