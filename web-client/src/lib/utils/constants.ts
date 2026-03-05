export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Venancio Conecta';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export const LISTING_TYPES = [
  { value: 'PRODUCT', label: 'Producto' },
  { value: 'SERVICE', label: 'Servicio' },
  { value: 'VEHICLE', label: 'Vehículo' },
  { value: 'PROPERTY', label: 'Inmueble' },
] as const;

export const JOB_TYPES = [
  { value: 'FULL_TIME', label: 'Tiempo completo' },
  { value: 'PART_TIME', label: 'Medio tiempo' },
  { value: 'FREELANCE', label: 'Freelance' },
  { value: 'INTERNSHIP', label: 'Pasantía' },
  { value: 'TEMPORARY', label: 'Temporal' },
] as const;

export const CONDITIONS = [
  { value: 'NEW', label: 'Nuevo' },
  { value: 'LIKE_NEW', label: 'Como nuevo' },
  { value: 'GOOD', label: 'Bueno' },
  { value: 'FAIR', label: 'Regular' },
  { value: 'POOR', label: 'Para reparar' },
] as const;

export const DEFAULT_PAGE_SIZE = 20;
