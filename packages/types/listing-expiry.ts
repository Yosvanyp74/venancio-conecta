import type { Listing } from './catalog';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Desde cuándo se ofrece renovar. */
const RENEW_FROM_DAYS = 7;

/** `expired`: ya no se lista. `expiring`: le queda una semana o menos. Solo tiene sentido en anuncios activos. */
export function listingExpiry(listing: Pick<Listing, 'status' | 'expiresAt'>, now = new Date()): { state: 'ok' | 'expiring' | 'expired'; days: number } {
  if (listing.status !== 'ACTIVE' || !listing.expiresAt) return { state: 'ok', days: Infinity };
  const left = new Date(listing.expiresAt).getTime() - now.getTime();
  const days = Math.max(0, Math.ceil(left / DAY_MS));
  return { state: left <= 0 ? 'expired' : days <= RENEW_FROM_DAYS ? 'expiring' : 'ok', days };
}
