import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Motivo del reporte (coincide con el enum ReportType de Prisma).
// La entidad reportada se indica con listingId, userId, businessId, reviewId, messageId o jobId.
export enum ReportTypeDto {
  SPAM = 'SPAM',
  INAPPROPRIATE = 'INAPPROPRIATE',
  SCAM = 'SCAM',
  DUPLICATE = 'DUPLICATE',
  MISLEADING = 'MISLEADING',
  OTHER = 'OTHER',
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  jobId?: string;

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
