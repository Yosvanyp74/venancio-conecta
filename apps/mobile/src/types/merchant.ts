// Panel del comerciante en el móvil. Los tipos de dominio vienen de shared/types;
// aquí solo se estrechan los campos que la API del comerciante siempre devuelve.
import type {
  Business,
  Coupon,
  Job,
  MerchantJobApplication,
  MerchantOrder,
  MerchantSummary as SharedMerchantSummary,
  PaginatedResponse,
  Product,
} from '@shared/types';

export type {
  Money,
  OpeningDay,
  ProductInput,
  ProductUnit,
  CouponType,
  JobType,
} from '@shared/types';

export type MerchantBusiness = Business &
  Required<Pick<Business, 'acceptsOrders' | 'hasDelivery' | 'hasPickup'>>;
export type MerchantProduct = Product;
export type MerchantCoupon = Coupon;
export type MerchantSummary = SharedMerchantSummary;
export type { MerchantOrder };
export type MerchantJob = Job & { applicationsCount: number; positions: number };
export type JobApplication = MerchantJobApplication;
export type Page<T> = PaginatedResponse<T>;

export type { EventPeriod } from '@shared/types';

export type MerchantStackParamList = {
  MerchantHome: undefined;
  MerchantPlan: undefined;
  MerchantAds: undefined;
  MerchantBannerForm: undefined;
  Payment: { id: string };
  MerchantOrders: undefined;
  MerchantOrderDetail: { id: string };
  MerchantProducts: undefined;
  MerchantProductForm: { id?: string };
  MerchantCoupons: undefined;
  MerchantCouponForm: undefined;
  MerchantJobs: undefined;
  MerchantJobForm: { job?: MerchantJob } | undefined;
  MerchantApplications: { jobId: string; title: string };
  MerchantEvents: undefined;
  MerchantEventForm: { id?: string } | undefined;
  MerchantSettings: undefined;
};
