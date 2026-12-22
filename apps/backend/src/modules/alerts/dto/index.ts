import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateAlertDto {
  @ApiProperty({ enum: ['JOB', 'LISTING'] })
  @IsEnum(['JOB', 'LISTING'])
  kind: 'JOB' | 'LISTING';

  @ApiPropertyOptional({ example: 'vendedor' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  keyword?: string;

  @ApiPropertyOptional({ description: 'Solo anuncios; incluye sus subcategorías' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Solo anuncios' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Solo empleos: únicamente trabajos por días' })
  @IsOptional()
  @IsBoolean()
  dailyOnly?: boolean;
}
