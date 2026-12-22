import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsObject,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateNotificationDto {
  @ApiProperty()
  @IsString()
  userId: string;

  @ApiProperty({
    enum: [
      'ALERT_MATCH', 'NEW_MESSAGE', 'LISTING_UPDATE', 'LISTING_SOLD', 'NEW_REVIEW',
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

export class RegisterDeviceDto {
  @ApiProperty({ example: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ enum: ['ios', 'android'] })
  @IsIn(['ios', 'android'])
  platform: 'ios' | 'android';

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  deviceInfo?: Record<string, any>;
}

export class UnregisterDeviceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token: string;
}
