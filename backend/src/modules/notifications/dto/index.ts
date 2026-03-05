import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateNotificationDto {
  @ApiProperty()
  @IsUUID()
  userId: string;

  @ApiProperty({
    enum: [
      'NEW_MESSAGE', 'LISTING_UPDATE', 'LISTING_SOLD', 'NEW_REVIEW',
      'NEW_FOLLOWER', 'EVENT_REMINDER', 'JOB_APPLICATION', 'COUPON_AVAILABLE',
      'SYSTEM_ANNOUNCEMENT', 'BUSINESS_VERIFIED', 'PAYMENT_SUCCESS',
      'PAYMENT_FAILED', 'REPORT_RESOLVED',
    ],
  })
  @IsString()
  type: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  data?: Record<string, any>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  actionUrl?: string;
}
