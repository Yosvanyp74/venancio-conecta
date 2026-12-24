import Constants from 'expo-constants';
import { API_PORT, devHostFrom } from './devHost';

// En desarrollo la API corre en el mismo Mac que Metro: se usa su IP, que cambia con la red.
// EXPO_PUBLIC_API_URL solo hace falta para apuntar a otro servidor (o en un build).
const devHost = __DEV__ ? devHostFrom(Constants.expoConfig?.hostUri) : null;
if (__DEV__ && !devHost && !process.env.EXPO_PUBLIC_API_URL) {
  console.warn('[api] No se pudo deducir la IP del Mac (¿modo túnel?). Define EXPO_PUBLIC_API_URL en apps/mobile/.env');
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${devHost ?? 'localhost'}:${API_PORT}/api`;
// Ciudad activa (multi-ciudad): se envía al backend en la cabecera X-City
export const CITY_SLUG = process.env.EXPO_PUBLIC_CITY || 'venancio-aires';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || API_URL.replace(/\/api\/?$/, '');

/** Dirección de una de nuestras webs que da el servidor: en desarrollo viene con «localhost», que en el teléfono no es el Mac. */
export const webUrl = (url: string) => (devHost ? url.replace('//localhost:', `//${devHost}:`) : url);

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
