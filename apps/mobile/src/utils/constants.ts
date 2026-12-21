export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001/api';
// Ciudad activa (multi-ciudad): se envía al backend en la cabecera X-City
export const CITY_SLUG = process.env.EXPO_PUBLIC_CITY || 'venancio-aires';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3001';

export const PAGINATION = {
  DEFAULT_LIMIT: 20,
};

export const IMAGE = {
  MAX_COUNT: 10,
  MAX_SIZE_MB: 5,
  QUALITY: 0.8,
  ASPECT_RATIO: [4, 3] as [number, number],
};

export const LISTING_CONDITIONS = [
  { value: 'NEW', label: 'Nuevo' },
  { value: 'LIKE_NEW', label: 'Como nuevo' },
  { value: 'GOOD', label: 'Bueno' },
  { value: 'FAIR', label: 'Regular' },
  { value: 'POOR', label: 'Para repuestos' },
] as const;

export const BUSINESS_TYPES = [
  { value: 'RESTAURANT', label: 'Restaurante' },
  { value: 'RETAIL', label: 'Comercio' },
  { value: 'SERVICE', label: 'Servicios' },
  { value: 'PROFESSIONAL', label: 'Profesional' },
  { value: 'ENTERTAINMENT', label: 'Entretenimiento' },
  { value: 'HEALTH', label: 'Salud' },
  { value: 'EDUCATION', label: 'Educación' },
  { value: 'OTHER', label: 'Otro' },
] as const;

export const JOB_TYPES = [
  { value: 'FULL_TIME', label: 'Tiempo completo' },
  { value: 'PART_TIME', label: 'Medio tiempo' },
  { value: 'FREELANCE', label: 'Freelance' },
  { value: 'CONTRACT', label: 'Contrato' },
  { value: 'INTERNSHIP', label: 'Pasantía' },
] as const;
