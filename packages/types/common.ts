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
