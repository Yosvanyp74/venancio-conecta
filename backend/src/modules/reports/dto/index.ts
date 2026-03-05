import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ReportTypeDto {
  LISTING = 'LISTING',
  USER = 'USER',
  BUSINESS = 'BUSINESS',
  REVIEW = 'REVIEW',
  MESSAGE = 'MESSAGE',
}

export class CreateReportDto {
  @ApiProperty({ enum: ReportTypeDto })
  @IsEnum(ReportTypeDto)
  type: ReportTypeDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  listingId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reviewId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  messageId?: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  reason: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  screenshots?: string[];
}

export class ResolveReportDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  resolution: string;
}
