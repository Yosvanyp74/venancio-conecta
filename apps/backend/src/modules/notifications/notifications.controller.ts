import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  Delete,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { PushService } from './push.service';
import { RegisterDeviceDto, UnregisterDeviceDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly pushService: PushService,
  ) {}

  @Post('devices')
  @ApiOperation({ summary: 'Registrar el dispositivo para recibir notificaciones push' })
  registerDevice(@CurrentUser('id') userId: string, @Body() dto: RegisterDeviceDto) {
    return this.pushService.registerDevice(userId, dto.token, dto.platform, dto.deviceInfo);
  }

  @Delete('devices')
  @ApiOperation({ summary: 'Dejar de recibir push en este dispositivo (al cerrar sesión)' })
  unregisterDevice(@CurrentUser('id') userId: string, @Body() dto: UnregisterDeviceDto) {
    return this.pushService.unregisterDevice(userId, dto.token);
  }

  @Get()
  @ApiOperation({ summary: 'Listar notificaciones' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationsService.findAll(userId, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Get('unread')
  @ApiOperation({ summary: 'Notificaciones no leídas' })
  getUnread(@CurrentUser('id') userId: string) {
    return this.notificationsService.getUnread(userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Marcar como leída' })
  markAsRead(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.notificationsService.markAsRead(id, userId);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Marcar todas como leídas' })
  markAllAsRead(@CurrentUser('id') userId: string) {
    return this.notificationsService.markAllAsRead(userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar notificación' })
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.notificationsService.remove(id, userId);
  }
}
