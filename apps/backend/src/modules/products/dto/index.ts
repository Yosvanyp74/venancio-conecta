import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { ProductKind, ProductUnit } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @ApiProperty({ enum: ProductKind, description: 'Clasificación del artículo, independiente del negocio' })
  @IsEnum(ProductKind)
  kind: ProductKind;

  @ApiProperty()
  @IsString()
  businessId: string;

  @ApiProperty({ example: 'Erva-mate 1kg' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: 'Bebidas' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  section?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  sku?: string;

  @ApiProperty({ example: 24.9 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999)
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ description: 'Precio anterior (tachado)' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  compareAtPrice?: number;

  @ApiPropertyOptional({ enum: ProductUnit })
  @IsOptional()
  @IsEnum(ProductUnit)
  unit?: ProductUnit;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  stock?: number;

  @ApiPropertyOptional({ description: 'false = no se agota (servicios, por encargo)' })
  @IsOptional()
  @IsBoolean()
  trackStock?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  order?: number;
}

export class UpdateProductDto extends PartialType(OmitType(CreateProductDto, ['businessId', 'kind'] as const)) {
  @ApiPropertyOptional({ enum: ProductKind })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(ProductKind)
  kind?: ProductKind;
}

export class AdjustStockDto {
  @ApiProperty({ description: 'Cantidad a sumar (positiva) o restar (negativa)', example: 5 })
  @IsInt()
  @Type(() => Number)
  delta: number;
}
