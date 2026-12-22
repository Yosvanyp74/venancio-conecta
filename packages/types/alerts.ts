import type { Money } from './common';

export type AlertKind = 'JOB' | 'LISTING';

/** «Avísame cuando publiquen…» (GET/POST /alerts). */
export interface SavedAlert {
  id: string;
  kind: AlertKind;
  /** Sin palabra: cualquier empleo, o cualquier anuncio de la categoría. */
  keyword?: string | null;
  categoryId?: string | null;
  category?: { id: string; name: string } | null;
  maxPrice?: Money | null;
  /** Solo empleos: únicamente trabajos por días. */
  dailyOnly: boolean;
  createdAt: string;
}

export interface CreateAlertRequest {
  kind: AlertKind;
  keyword?: string;
  categoryId?: string;
  maxPrice?: number;
  dailyOnly?: boolean;
}
