import { IsEmail, IsIn, IsInt, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { BANNER_PLACEMENTS } from '../monetization/monetization.config';
import type { BannerPlacement } from '../monetization/monetization.config';

/** Uno de los dos: `listingId` o `jobId`. */
export class PayHighlightDto {
  @IsOptional() @IsString()
  listingId?: string;

  @IsOptional() @IsString()
  jobId?: string;

  /** Una de las duraciones con precio. */
  @IsInt() @Min(1) @Max(365)
  days: number;
}

export class PayBannerDto {
  @IsString()
  businessId: string;

  @IsString() @MinLength(2) @MaxLength(80)
  title: string;

  @IsString() @Matches(/^\/uploads\/banners\/[\w.-]+$/)
  image: string;

  @ValidateIf((o) => !!o.link) @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500)
  link?: string | null;

  @IsIn(BANNER_PLACEMENTS)
  placement: BannerPlacement;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  firstDay: string;

  @IsInt() @Min(1) @Max(12)
  weeks: number;
}

/** Cómo se paga. El número de la tarjeta nunca llega aquí: el formulario de Mercado Pago lo cambia por un `token` de un solo uso. */
export class PayDto {
  @IsIn(['PIX', 'CARD'])
  method: 'PIX' | 'CARD';

  @ValidateIf((o) => o.method === 'CARD') @IsString() @Matches(/^[\w-]{8,128}$/)
  token?: string;

  @ValidateIf((o) => o.method === 'CARD') @IsString() @Matches(/^[a-z_]{2,30}$/)
  paymentMethodId?: string;

  @ValidateIf((o) => o.method === 'CARD') @IsIn(['credit_card', 'debit_card'])
  paymentTypeId?: 'credit_card' | 'debit_card';

  /** CPF o CNPJ del titular, solo dígitos. No se guarda. */
  @ValidateIf((o) => o.method === 'CARD') @Matches(/^(\d{11}|\d{14})$/)
  document?: string;
}

const PAID_PLANS = ['BASIC', 'PREMIUM', 'ENTERPRISE'] as const;

export class PayPlanDto {
  @IsString()
  businessId: string;

  @IsIn(PAID_PLANS)
  plan: (typeof PAID_PLANS)[number];
}

export class SubscribePlanDto extends PayPlanDto {
  /** Correo de la cuenta de Mercado Pago con la que se va a pagar. */
  @IsEmail() @MaxLength(160)
  payerEmail: string;
}

export class ListPaymentsDto {
  @IsOptional() @IsIn(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'PROBLEM'])
  status?: string;

  @IsOptional() @IsInt() @Min(1)
  page?: number;
}

export class ReviewBannerDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision: 'APPROVED' | 'REJECTED';

  /** Se le dice al comercio. */
  @ValidateIf((o) => o.decision === 'REJECTED') @IsString() @MinLength(3) @MaxLength(300)
  reason?: string;
}
