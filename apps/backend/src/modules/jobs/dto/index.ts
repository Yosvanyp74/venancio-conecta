import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotIn,
  Matches,
  Max,
  Min,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { JobStatus, JobType } from '@prisma/client';

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Trabajo por días (tipo DAILY): lo publica una persona en su nombre, sin negocio. */
export class CreateDayJobDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  description: string;

  @ApiProperty({ example: '2027-01-10', description: 'Primer día de trabajo' })
  @Matches(DAY)
  startDate: string;

  @ApiProperty({ example: '2027-01-14', description: 'Último día de trabajo' })
  @Matches(DAY)
  endDate: string;

  @ApiProperty({ description: 'Personas que hacen falta' })
  @IsInt()
  @Min(1)
  @Max(200)
  positions: number;

  @ApiPropertyOptional({ description: 'Pago por persona y día; null o sin valor = a convenir' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(99999)
  dailyPay?: number | null;

  @ApiProperty({ description: 'Solo la localidad: la dirección exacta se da por el chat' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  location: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  includesMeals?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  includesTransport?: boolean;
}

export class CreateJobDto {
  @ApiProperty()
  @IsString()
  businessId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: JobType })
  @IsEnum(JobType)
  @IsNotIn([JobType.DAILY]) // los trabajos por días van por POST /jobs/day
  type: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  salaryMin?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  salaryMax?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salaryCurrency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salaryPeriod?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isRemote?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirements?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  responsibilities?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  benefits?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  positions?: number;
}

export class UpdateJobDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(JobType)
  @IsNotIn([JobType.DAILY])
  type?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  salaryMin?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  salaryMax?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salaryCurrency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salaryPeriod?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isRemote?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirements?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  responsibilities?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  benefits?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  positions?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'CLOSED', 'PAUSED', 'FILLED'] })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: string;
}

export class ApplyJobDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverLetter?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resumeUrl?: string;
}

export class UpdateApplicationStatusDto {
  @ApiProperty({ enum: ['ACCEPTED', 'REJECTED', 'INTERVIEW'] })
  @IsEnum(['ACCEPTED', 'REJECTED', 'INTERVIEW'])
  status: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
