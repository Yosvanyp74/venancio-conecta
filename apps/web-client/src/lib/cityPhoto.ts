import { CITY_SLUG } from './utils/constants';

/**
 * Foto de la portada por ciudad, en `public/cities`. Una ciudad sin foto se queda con el fondo verde.
 * Venâncio Aires: iglesia matriz, de dominio público (commons.wikimedia.org/wiki/File:Igreja_venancio.jpg).
 */
const CITY_PHOTOS: Record<string, string> = {
  'venancio-aires': '/cities/venancio-aires.webp',
};

export const cityPhoto = CITY_PHOTOS[CITY_SLUG];
