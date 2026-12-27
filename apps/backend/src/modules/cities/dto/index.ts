import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  MinLength,
  IsInt,
  Min,
  Max,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { isValidTimeZone } from '../../../common/utils/timezone';

@ValidatorConstraint({ name: 'isTimeZone', async: false })
class IsTimeZoneConstraint implements ValidatorConstraintInterface {
  validate(value: unknown) {
    return typeof value === 'string' && isValidTimeZone(value);
  }
  defaultMessage() {
    return 'timezone debe ser una zona IANA válida (p. ej. America/Sao_Paulo)';
  }
}

export class CreateCityDto {
  @ApiProperty({ example: 'Venâncio Aires' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'venancio-aires' })
  @IsString()
  @Matches(/^[a-z0-9-]{2,80}$/, { message: 'slug solo admite minúsculas, números y guiones' })
  slug: string;

  @ApiProperty({ example: 'RS' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  state: string;

  @ApiPropertyOptional({ example: 'BR' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  longitude?: number;

  @ApiPropertyOptional({ example: 'America/Sao_Paulo' })
  @IsOptional()
  @Validate(IsTimeZoneConstraint)
  timezone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({ nullable: true, description: 'Foto subida al directorio cities; null elimina la foto' })
  @IsOptional()
  @Matches(/^\/uploads\/cities\/[\w.-]+\.webp$/)
  heroImage?: string | null;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, default: 50 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100)
  heroDesktopX?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, default: 50 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100)
  heroDesktopY?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, default: 50 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100)
  heroMobileX?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, default: 50 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100)
  heroMobileY?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 300, default: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(300)
  heroDesktopZoom?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 300, default: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(300)
  heroMobileZoom?: number;

  @ApiPropertyOptional({ type: [String], description: 'Barrios para los anuncios; se guardan sin repetir y en orden' })
  @IsOptional()
  @Transform(({ value }) =>
    Array.isArray(value)
      ? [...new Set(value.map((v) => (typeof v === 'string' ? v.trim() : v)).filter((v) => v !== ''))].sort((a, b) =>
          String(a).localeCompare(String(b), 'pt'),
        )
      : value,
  )
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  neighborhoods?: string[];

  @ApiPropertyOptional({ example: '#2F7D4F' })
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  primaryColor?: string;

  @ApiPropertyOptional({ example: '#E0A23B' })
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  accentColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Ciudad usada cuando el cliente no envía X-City' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasMarketplace?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasListings?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasJobs?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasEvents?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasCoupons?: boolean;
}

export class UpdateCityDto extends PartialType(CreateCityDto, { skipNullProperties: false }) {}
