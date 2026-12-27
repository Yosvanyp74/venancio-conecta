import { Transform, Type } from 'class-transformer';
import { ProductKind } from '@prisma/client';
import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsIn, IsNumber, IsOptional, Min } from 'class-validator';
import { StorefrontQueryDto } from './storefront-query.dto';

export class ProductBrowseQueryDto extends OmitType(StorefrontQueryDto, ['type'] as const) {
  @ApiPropertyOptional({ enum: ProductKind })
  @IsOptional() @IsEnum(ProductKind)
  kind?: ProductKind;

  @ApiPropertyOptional({ description: 'Solo artículos con precio anterior superior al actual' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === '1' ? true : value === 'false' || value === '0' ? false : value)
  @IsBoolean()
  onSale?: boolean;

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
