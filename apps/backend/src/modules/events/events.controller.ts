import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseEnumPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto, UpdateEventDto, RsvpEventDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser, Public } from '../../common/decorators';

const EVENT_PERIODS = { upcoming: 'upcoming', past: 'past', cancelled: 'cancelled' } as const;

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear evento' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateEventDto) {
    return this.eventsService.create(userId, dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar eventos' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiQuery({ name: 'upcoming', required: false, description: 'true: solo los que no han terminado' })
  @ApiQuery({ name: 'startsBefore', required: false, description: 'Fecha ISO límite de inicio' })
  @ApiQuery({ name: 'isFree', required: false })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('businessId') businessId?: string,
    @Query('upcoming') upcoming?: string,
    @Query('startsBefore') startsBefore?: string,
    @Query('isFree') isFree?: string,
  ) {
    const before = startsBefore ? new Date(startsBefore) : undefined;
    if (before && Number.isNaN(before.getTime())) throw new BadRequestException('startsBefore no es una fecha válida');
    return this.eventsService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      {
        search,
        type,
        businessId,
        upcoming: upcoming === 'true',
        startsBefore: before,
        isFree: isFree === 'true' ? true : isFree === 'false' ? false : undefined,
      },
    );
  }

  @Get('manage/:businessId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eventos del negocio (dueño, panel del comerciante)' })
  @ApiQuery({ name: 'period', required: false, enum: ['upcoming', 'past', 'cancelled'] })
  findForOwner(
    @Param('businessId') businessId: string,
    @CurrentUser() user: { id: string; role: string },
    @Query('period', new ParseEnumPipe(EVENT_PERIODS, { optional: true })) period?: keyof typeof EVENT_PERIODS,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.eventsService.findForOwner(businessId, user, period, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Obtener evento por ID' })
  findById(@Param('id') id: string) {
    return this.eventsService.findById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar evento' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
    @Body() dto: UpdateEventDto,
  ) {
    return this.eventsService.update(id, userId, userRole, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar evento' })
  remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.eventsService.remove(id, userId, userRole);
  }

  @Get(':id/rsvp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mi respuesta a este evento (status null si no hay)' })
  getMyRsvp(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.eventsService.getMyRsvp(id, userId);
  }

  @Post(':id/rsvp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Confirmar asistencia (RSVP)' })
  rsvp(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: RsvpEventDto,
  ) {
    return this.eventsService.rsvp(id, userId, dto);
  }

  @Delete(':id/rsvp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancelar RSVP' })
  cancelRsvp(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.eventsService.cancelRsvp(id, userId);
  }

  @Get(':id/attendees')
  @Public()
  @ApiOperation({ summary: 'Ver asistentes del evento' })
  getAttendees(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.eventsService.getAttendees(id, page ? +page : undefined, limit ? +limit : undefined);
  }
}
