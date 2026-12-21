import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum UploadFolder {
  PROFILES = 'profiles',
  BUSINESSES = 'businesses',
  LISTINGS = 'listings',
  EVENTS = 'events',
  MESSAGES = 'messages',
  BANNERS = 'banners',
  PRODUCTS = 'products',
  DOCUMENTS = 'documents',
}

export class UploadImageDto {
  @ApiProperty({ enum: UploadFolder })
  @IsEnum(UploadFolder)
  folder: UploadFolder;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;
}

export class DeleteFileDto {
  @ApiProperty()
  @IsString()
  fileUrl: string;
}
