import { IsString, IsOptional, IsDefined, IsEmail, IsIn, IsNotEmpty, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// System Config DTOs
export class UpsertConfigDto {
  @ApiProperty()
  @IsString()
  key: string;

  @ApiProperty({ description: 'Valor JSON de la configuración' })
  @IsDefined()
  value: any;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

// User Management DTOs
export class UpdateUserStatusDto {
  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED', 'BANNED', 'PENDING_VERIFICATION'] })
  @IsIn(['ACTIVE', 'SUSPENDED', 'BANNED', 'PENDING_VERIFICATION'])
  status: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateUserRoleDto {
  @ApiProperty({ enum: ['USER', 'BUSINESS', 'MODERATOR', 'ADMIN'] })
  @IsIn(['USER', 'BUSINESS', 'MODERATOR', 'ADMIN'])
  role: string;
}

export class RejectListingDto {
  @ApiProperty({ description: 'Motivo: lo lee el dueño del anuncio' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Escribe el motivo del rechazo' })
  @MaxLength(500)
  reason: string;
}

export class CreateTeamInvitationDto {
  @ApiProperty({ example: 'moderador@venancioconecta.com' })
  @IsEmail({}, { message: 'El email debe ser válido' })
  email: string;

  @ApiProperty({ enum: ['ADMIN', 'MODERATOR'] })
  @IsIn(['ADMIN', 'MODERATOR'])
  role: string;
}
