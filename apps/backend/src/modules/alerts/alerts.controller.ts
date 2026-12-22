import { Body, Controller, Delete, Get, Headers, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators';
import { JwtAuthGuard } from '../../common/guards';
import { resolveLanguage } from '../../common/utils/language';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto';

@ApiTags('Alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Mis alertas' })
  findMine(@CurrentUser('id') userId: string, @Headers('accept-language') acceptLanguage?: string) {
    return this.alerts.findMine(userId, resolveLanguage(undefined, acceptLanguage));
  }

  @Post()
  @ApiOperation({ summary: 'Crear una alerta de empleos o anuncios' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateAlertDto) {
    return this.alerts.create(userId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una alerta' })
  remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.alerts.remove(id, userId);
  }
}
