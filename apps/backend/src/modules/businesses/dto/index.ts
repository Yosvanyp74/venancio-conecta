import {
  IsString,
  IsEnum,
  IsOptional,
  IsNumber,
  MinLength,
  MaxLength,
  IsUrl,
  IsObject,
  IsBoolean,
  IsInt,
  Min,
  IsIn,
  IsNotEmpty,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BusinessType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';

export class CreateBusinessDto {
  @ApiProperty({ example: 'Mi Restaurante' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'mi-restaurante' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  slug: string;

  @ApiPropertyOptional({ example: 'El mejor restaurante de la ciudad' })
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({ enum: BusinessType, example: 'RESTAURANT' })
  @IsEnum(BusinessType)
  businessType: BusinessType;

  @ApiProperty({ example: '+5491112345678' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ example: '+5491112345678' })
  @IsString()
  @IsOptional()
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'info@mirestaurante.com' })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: 'https://mirestaurante.com' })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiPropertyOptional({ example: 'https://facebook.com/mirestaurante' })
  @IsString()
  @IsOptional()
  facebook?: string;

  @ApiPropertyOptional({ example: 'https://instagram.com/mirestaurante' })
  @IsString()
  @IsOptional()
  instagram?: string;

  @ApiProperty({ example: 'Calle 123, Centro' })
  @IsString()
  address: string;

  @ApiProperty({ example: 'Buenos Aires' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'Buenos Aires' })
  @IsString()
  state: string;

  @ApiPropertyOptional({ example: '1234' })
  @IsString()
  @IsOptional()
  postalCode?: string;

  @ApiProperty({ example: -34.6037 })
  @IsNumber()
  @Type(() => Number)
  latitude: number;

  @ApiProperty({ example: -58.3816 })
  @IsNumber()
  @Type(() => Number)
  longitude: number;

  @ApiPropertyOptional({ description: 'JSON con horarios de apertura' })
  @IsObject()
  @IsOptional()
  openingHours?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Array de IDs de categorías' })
  @IsOptional()
  categoryIds?: string[];
}

export class UpdateBusinessDto {
  @ApiPropertyOptional({ example: 'Mi Restaurante Actualizado' })
  @IsString()
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: 'mi-restaurante-actualizado' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: BusinessType })
  @IsEnum(BusinessType)
  @IsOptional()
  businessType?: BusinessType;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  website?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  facebook?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  instagram?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  twitter?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  tiktok?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  state?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  postalCode?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  latitude?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  longitude?: number;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  openingHours?: Record<string, any>;

  @ApiPropertyOptional({ description: 'URL del logo (subido con /uploads/image)' })
  @IsString()
  @IsOptional()
  logo?: string;

  @ApiPropertyOptional({ description: 'URL de la portada' })
  @IsString()
  @IsOptional()
  coverImage?: string;

  // --- Marketplace (pedidos online) ---
  @ApiPropertyOptional({ description: 'Acepta pedidos online' })
  @IsBoolean()
  @IsOptional()
  acceptsOrders?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  hasDelivery?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  hasPickup?: boolean;

  @ApiPropertyOptional({ example: 5 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  deliveryFee?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  minOrderValue?: number;

  @ApiPropertyOptional({ example: 5 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  deliveryRadiusKm?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  preparationMinutes?: number;

  @ApiPropertyOptional()
  @IsOptional()
  categoryIds?: string[];
}

export class VerifyBusinessDto {
  @ApiProperty({ enum: ['VERIFIED', 'REJECTED'] })
  @IsIn(['VERIFIED', 'REJECTED'])
  status: 'VERIFIED' | 'REJECTED';

  @ApiPropertyOptional({ example: 'Documentos inválidos', description: 'Obligatorio al rechazar: lo lee el dueño' })
  @ValidateIf((o) => o.status === 'REJECTED')
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Escribe el motivo del rechazo' })
  @MaxLength(500)
  rejectionReason?: string;
}
