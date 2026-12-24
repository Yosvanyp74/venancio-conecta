import { IsOptional, IsString, IsNumber, IsEnum, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum SearchEntity {
  ALL = 'all',
  /** Productos del catálogo de los negocios. */
  PRODUCTS = 'products',
  LISTINGS = 'listings',
  /** Todo lo que se compra: catálogo y anuncios que no son servicios. */
  GOODS = 'goods',
  /** Anuncios de servicios. */
  SERVICES = 'services',
  BUSINESSES = 'businesses',
  EVENTS = 'events',
  JOBS = 'jobs',
}

export class GlobalSearchDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: SearchEntity, default: SearchEntity.ALL })
  @IsOptional()
  @IsEnum(SearchEntity)
  entity?: SearchEntity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  radius?: number; // km

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;
}
