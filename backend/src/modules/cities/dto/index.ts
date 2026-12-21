import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logo?: string;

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

export class UpdateCityDto extends PartialType(CreateCityDto) {}
