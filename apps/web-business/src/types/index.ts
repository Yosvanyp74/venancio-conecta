// Los tipos de dominio viven en shared/types (fuente única para las cuatro apps).
import type { MerchantJobApplication, MerchantOrder, MerchantSummary, PaginatedResponse } from '@shared/types';

export * from '@shared/types';

// Nombres que ya usaba el panel (la API del comerciante siempre incluye cliente y transiciones).
export type Order = MerchantOrder;
export type JobApplication = MerchantJobApplication;
export type Paginated<T> = PaginatedResponse<T>;
export type Summary = MerchantSummary;
