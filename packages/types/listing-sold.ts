import type { Listing } from './catalog';

/** Cómo se llama en pantalla el estado SOLD: un inmueble en alquiler queda alquilado, no vendido. */
export const soldKind = (listing: Pick<Listing, 'attributes'>): 'sold' | 'rented' =>
  (listing.attributes as Record<string, unknown> | null | undefined)?.operation === 'RENT' ? 'rented' : 'sold';

/** Un servicio no se vende de una vez: solo se borra. */
export const canMarkSold = (listing: Pick<Listing, 'status' | 'type'>) => listing.status === 'ACTIVE' && listing.type !== 'SERVICE';
