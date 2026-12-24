import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested,
} from 'class-validator';
import { BANNER_PLACEMENTS, FEATURE_STATES, PLAN_IDS, PLAN_STATES } from '../monetization.config';
import type { BannerPlacement, FeatureState, PlanConfig, PlanState } from '../monetization.config';

class FeaturesDto {
  @IsIn(PLAN_STATES)
  plans: PlanState;

  @IsIn(FEATURE_STATES)
  highlights: FeatureState;

  @IsIn(FEATURE_STATES)
  banners: FeatureState;
}

class HighlightPriceDto {
  @IsInt() @Min(1) @Max(365)
  days: number;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999)
  price: number;
}

class HighlightPricesDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(6) @ArrayUnique((p: HighlightPriceDto) => p.days) @ValidateNested({ each: true }) @Type(() => HighlightPriceDto)
  listing: HighlightPriceDto[];

  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(6) @ArrayUnique((p: HighlightPriceDto) => p.days) @ValidateNested({ each: true }) @Type(() => HighlightPriceDto)
  job: HighlightPriceDto[];
}

class BannerPricesDto implements Record<BannerPlacement, number> {
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999)
  HOME: number;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999)
  LISTINGS: number;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999)
  JOBS: number;
}

class CompanyDto {
  @IsString() @MaxLength(160)
  legalName: string;

  @IsString() @MaxLength(20)
  cnpj: string;

  @IsString() @MaxLength(240)
  address: string;

  @ValidateIf((o) => o.email !== '') @IsEmail() @MaxLength(160)
  email: string;
}

class PlanConfigDto implements PlanConfig {
  @IsIn(PLAN_IDS)
  plan: PlanConfig['plan'];

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999)
  price: number;

  @ValidateIf((o) => o.maxProducts !== null) @IsInt() @Min(0) @Max(100000)
  maxProducts: number | null;

  @ValidateIf((o) => o.maxCoupons !== null) @IsInt() @Min(0) @Max(100000)
  maxCoupons: number | null;

  @IsBoolean()
  onlineOrders: boolean;

  @IsBoolean()
  available: boolean;
}

export class UpdateMonetizationDto {
  @ValidateNested() @Type(() => FeaturesDto)
  features: FeaturesDto;

  @IsInt() @Min(0) @Max(365)
  graceDays: number;

  @IsBoolean()
  mobilePlans: boolean;

  @IsBoolean()
  mobileAds: boolean;

  @IsArray() @ArrayMaxSize(50) @ArrayUnique() @IsEmail({}, { each: true })
  testEmails: string[];

  @ValidateNested() @Type(() => CompanyDto)
  company: CompanyDto;

  @IsArray() @ArrayMaxSize(PLAN_IDS.length) @ArrayUnique((p: PlanConfigDto) => p.plan) @ValidateNested({ each: true }) @Type(() => PlanConfigDto)
  plans: PlanConfigDto[];

  @ValidateNested() @Type(() => HighlightPricesDto)
  highlightPrices: HighlightPricesDto;

  @ValidateNested() @Type(() => BannerPricesDto)
  bannerPrices: BannerPricesDto;
}

export class AssignPlanDto {
  @IsIn(PLAN_IDS)
  plan: PlanConfig['plan'];

  /** Último día incluido, en la hora de la ciudad. Sin fecha, no vence. */
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  lastDay?: string | null;
}

/** Uno de los dos: `listingId` o `jobId`. */
export class CreateHighlightDto {
  @IsOptional() @IsString()
  listingId?: string;

  @IsOptional() @IsString()
  jobId?: string;

  @IsInt() @Min(1) @Max(365)
  days: number;
}

export class SaveBannerDto {
  @IsString() @MinLength(2) @MaxLength(80)
  title: string;

  /** Ruta de una imagen subida. */
  @IsString() @Matches(/^\/uploads\//)
  image: string;

  @IsIn(BANNER_PLACEMENTS)
  placement: BannerPlacement;

  /** Solo https: también se abre desde el móvil. Vacío = ficha del negocio. */
  @ValidateIf((o) => !!o.link) @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(500)
  link?: string | null;

  @IsOptional() @IsString()
  businessId?: string | null;

  /** Sin ciudad, sale en todas. */
  @IsOptional() @IsString()
  cityId?: string | null;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  firstDay: string;

  /** Incluido. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  lastDay: string;

  @IsBoolean()
  isActive: boolean;
}
