import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';

const PHONE = /^[\d\s()+-]{3,25}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LOCAL = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

export class PharmacyDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(PHONE)
  phone?: string | null;
}

export class CreatePharmacyDto extends PharmacyDto {
  @ApiProperty()
  @IsString()
  cityId: string;
}

export class CreateDutyDto {
  @ApiProperty()
  @IsString()
  pharmacyId: string;

  @ApiProperty({ example: '2027-01-10T08:00', description: 'Hora local de la ciudad' })
  @Matches(LOCAL)
  startsAt: string;

  @ApiProperty({ example: '2027-01-11T08:00', description: 'Hora local de la ciudad' })
  @Matches(LOCAL)
  endsAt: string;

  @ApiPropertyOptional({ description: 'Cuántas guardias crear (1 = solo esta)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  times?: number;

  @ApiPropertyOptional({ description: 'Cada cuántos días se repite' })
  @ValidateIf((dto: CreateDutyDto) => (dto.times ?? 1) > 1)
  @IsInt()
  @Min(1)
  @Max(90)
  everyDays?: number;
}

export class BusRouteDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  origin: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  destination: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  company?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(PHONE)
  phone?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string | null;

  @ApiProperty({ type: [String], example: ['07:00', '12:15'] })
  @IsArray()
  @ArrayMaxSize(200)
  @Matches(TIME, { each: true })
  weekdays: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(200)
  @Matches(TIME, { each: true })
  saturdays: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(200)
  @Matches(TIME, { each: true })
  sundays: string[];
}

export class CreateBusRouteDto extends BusRouteDto {
  @ApiProperty()
  @IsString()
  cityId: string;
}

export class UsefulPhoneDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty()
  @Matches(PHONE)
  phone: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999)
  order?: number;
}

export class CreateUsefulPhoneDto extends UsefulPhoneDto {
  @ApiProperty()
  @IsString()
  cityId: string;
}
