import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf, ValidateNested,
} from 'class-validator';
import { FEATURE_STATES, PLAN_IDS } from '../monetization.config';
import type { FeatureState, PlanConfig } from '../monetization.config';

class FeaturesDto {
  @IsIn(FEATURE_STATES)
  plans: FeatureState;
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

  @IsArray() @ArrayMaxSize(50) @ArrayUnique() @IsEmail({}, { each: true })
  testEmails: string[];

  @ValidateNested() @Type(() => CompanyDto)
  company: CompanyDto;

  @IsArray() @ArrayMaxSize(PLAN_IDS.length) @ArrayUnique((p: PlanConfigDto) => p.plan) @ValidateNested({ each: true }) @Type(() => PlanConfigDto)
  plans: PlanConfigDto[];
}

export class AssignPlanDto {
  @IsIn(PLAN_IDS)
  plan: PlanConfig['plan'];

  /** Último día incluido, en la hora de la ciudad. Sin fecha, no vence. */
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  lastDay?: string | null;
}
