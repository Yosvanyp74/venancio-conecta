// Prisma serializa los Decimal como string: los importes llegan como `number | string`.
export type Money = number | string;

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** Solo en los listados del panel del comerciante. */
  hasNext?: boolean;
  hasPrev?: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface OpeningDay {
  open: string;
  close: string;
  closed?: boolean;
}

export type OpeningHours = Record<string, OpeningDay>;

export const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

/** Lo calcula el servidor con la hora de la ciudad. No tiene en cuenta los feriados. */
export interface OpenStatus {
  isOpen: boolean;
  /** Instante en que deja de valer; `null` si no cierra nunca. */
  changesAt: string | null;
  time: string | null;
  day: 'today' | 'tomorrow' | WeekDay | null;
}
