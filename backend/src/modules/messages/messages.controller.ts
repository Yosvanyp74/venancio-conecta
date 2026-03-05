import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';

@ApiTags('Messages')
@Controller('messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @ApiOperation({ summary: 'Enviar mensaje' })
  sendMessage(@CurrentUser('id') userId: string, @Body() dto: SendMessageDto) {
    return this.messagesService.sendMessage(userId, dto);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Listar conversaciones' })
  getConversations(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.messagesService.getConversations(userId, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Contar mensajes no leídos' })
  getUnreadCount(@CurrentUser('id') userId: string) {
    return this.messagesService.getUnreadCount(userId);
  }

  @Get('conversation/:userId')
  @ApiOperation({ summary: 'Obtener conversación con usuario' })
  getConversation(
    @CurrentUser('id') myId: string,
    @Param('userId', ParseUUIDPipe) otherUserId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.messagesService.getConversation(myId, otherUserId, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Marcar mensaje como leído' })
  markAsRead(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.messagesService.markAsRead(id, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar mensaje' })
  deleteMessage(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.messagesService.deleteMessage(id, userId);
  }
}
