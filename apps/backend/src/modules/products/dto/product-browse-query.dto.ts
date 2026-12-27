import { Type } from 'class-transformer';
import { ProductKind } from '@prisma/client';
import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { IsEnum, IsIn, IsNumber, IsOptional, Min } from 'class-validator';
import { StorefrontQueryDto } from './storefront-query.dto';

export class ProductBrowseQueryDto extends OmitType(StorefrontQueryDto, ['type'] as const) {
  @ApiPropertyOptional({ enum: ProductKind })
  @IsOptional() @IsEnum(ProductKind)
  kind?: ProductKind;

  @ApiPropertyOptional({ enum: ['newest', 'priceAsc', 'priceDesc'] })
  @IsOptional() @IsIn(['newest', 'priceAsc', 'priceDesc'])
  sort?: 'newest' | 'priceAsc' | 'priceDesc';

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  maxPrice?: number;
}
