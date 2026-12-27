import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { BusinessType } from '@prisma/client';

export class StorefrontQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000)
  page?: number;

  @ApiPropertyOptional({ default: 6, maximum: 12 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(12)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: BusinessType })
  @IsOptional() @IsEnum(BusinessType)
  type?: BusinessType;
}
