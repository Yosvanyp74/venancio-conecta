import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Event, Prisma } from '@prisma/client';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { NotificationsService } from '../notifications/notifications.service';
import { notificationLang } from '../orders/order-status';
import { EventChange, eventNotice } from './event-notices';
import { CitiesService } from '../cities/cities.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { eventHasEnded, notEndedWhere } from '../../common/utils/event-time';
import { CreateEventDto, UpdateEventDto, RsvpEventDto } from './dto';

/** Los asistentes se cuentan al momento: la columna `currentAttendees` no se mantiene. */
const withAttendees = <T extends { _count: { rsvps: number } }>(event: T) => ({
  ...event,
  currentAttendees: event._count.rsvps,
});

function checkDates(startDate: Date, endDate: Date) {
  if (endDate < startDate) throw new BadRequestException('El evento no puede terminar antes de empezar');
  return { startDate, endDate };
}

/** Qué hay que avisar a los asistentes tras un cambio; nada si el evento ya pasó o no afecta a su asistencia. */
function noticeFor(before: Event, after: Event): EventChange | null {
  if (eventHasEnded(after)) return null;
  if (before.status !== after.status) {
    if (after.status === 'CANCELLED') return 'cancelled';
    return before.status === 'CANCELLED' && after.status === 'PUBLISHED' ? 'reactivated' : null;
  }
  if (after.status !== 'PUBLISHED') return null;
  const moved =
    before.startDate.getTime() !== after.startDate.getTime() ||
    before.location !== after.location ||
    before.address !== after.address;
  return moved ? 'updated' : null;
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(userId: string, dto: CreateEventDto) {
    // Si tiene businessId, verificar que el usuario sea dueño
    if (dto.businessId) {
      const business = await this.prisma.business.findUnique({ where: { id: dto.businessId } });
      if (!business) throw new NotFoundException('Negocio no encontrado');
      if (business.userId !== userId) throw new ForbiddenException('No eres dueño de este negocio');
    }

    const { startDate, endDate, ...rest } = dto;
    if (!dto.isOnline && !dto.location?.trim()) throw new BadRequestException('Indica el lugar del evento');
    const dates = checkDates(new Date(startDate), new Date(endDate ?? startDate));
    if (eventHasEnded(dates)) throw new BadRequestException('La fecha del evento ya pasó');

    return this.prisma.event.create({
      data: {
        ...rest,
        location: dto.location?.trim() || 'Online',
        ...dates,
        status: 'PUBLISHED',
        cityId: await this.cities.cityIdForCreate(),
      } as any,
      include: {
        business: dto.businessId ? { select: { id: true, name: true, slug: true } } : false,
        _count: { select: { rsvps: true } },
      },
    });
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters?: {
      search?: string;
      type?: string;
      status?: string;
      city?: string;
      businessId?: string;
      upcoming?: boolean;
      startsBefore?: Date;
      isFree?: boolean;
    },
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = {};
    const cityId = await this.cities.cityFilterId();
    if (cityId) where.cityId = cityId;

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters?.type) where.type = filters.type;
    if (filters?.status) where.status = filters.status;
    else where.status = 'PUBLISHED';
    if (filters?.businessId) where.businessId = filters.businessId;
    if (filters?.upcoming) where.AND = [notEndedWhere()];
    if (filters?.startsBefore) where.startDate = { lte: filters.startsBefore };
    if (filters?.isFree !== undefined) where.isFree = filters.isFree;

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'asc' },
        include: {
          business: { select: { id: true, name: true, slug: true, logo: true } },
          _count: { select: { rsvps: { where: { status: 'GOING' } } } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: events.map(withAttendees),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findById(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        business: { select: { id: true, name: true, slug: true, userId: true, logo: true } },
        rsvps: {
          take: 20,
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          },
        },
        _count: { select: { rsvps: { where: { status: 'GOING' } } } },
      },
    });

    if (!event) throw new NotFoundException('Evento no encontrado');
    return withAttendees(event);
  }

  /** Respuesta del usuario a este evento (`null` si aún no respondió). */
  async getMyRsvp(eventId: string, userId: string) {
    const rsvp = await this.prisma.eventRsvp.findUnique({
      where: { eventId_userId: { eventId, userId } },
      select: { status: true },
    });
    return { status: rsvp?.status ?? null };
  }

  async update(id: string, userId: string, userRole: string, dto: UpdateEventDto) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { business: { select: { userId: true } } },
    });
    if (!event) throw new NotFoundException('Evento no encontrado');
    if (event.business?.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para editar este evento');
    }

    const data: any = { ...dto };
    if (dto.startDate || dto.endDate) {
      const start = dto.startDate ? new Date(dto.startDate) : event.startDate;
      // Si solo cambia el inicio, se conserva la duración.
      const end = dto.endDate
        ? new Date(dto.endDate)
        : new Date(start.getTime() + event.endDate.getTime() - event.startDate.getTime());
      Object.assign(data, checkDates(start, end));
    }

    const updated = await this.prisma.event.update({
      where: { id },
      data,
      include: {
        business: { select: { id: true, name: true } },
        _count: { select: { rsvps: { where: { status: 'GOING' } } } },
      },
    });

    const change = noticeFor(event, updated);
    if (change) await this.notifyAttendees(updated, change, userId);
    return withAttendees(updated);
  }

  /** Avisa a quienes van o les interesa. Un aviso fallido no deshace el cambio del evento. */
  private async notifyAttendees(event: Event, change: EventChange, authorId: string) {
    try {
      const rsvps = await this.prisma.eventRsvp.findMany({
        where: { eventId: event.id, status: { in: ['GOING', 'INTERESTED'] }, userId: { not: authorId } },
        select: { userId: true, user: { select: { language: true } } },
      });
      for (const lang of ['pt', 'es'] as const) {
        const userIds = rsvps.filter((r) => notificationLang(r.user.language) === lang).map((r) => r.userId);
        if (userIds.length === 0) continue;
        await this.notifications.createBulk(userIds, {
          type: 'EVENT_REMINDER',
          ...eventNotice(change, event, lang),
          data: { eventId: event.id, change },
          actionUrl: `/events/${event.id}`,
        });
      }
    } catch (error) {
      this.logger.error(`No se pudo avisar a los asistentes del evento ${event.id}`, error as Error);
    }
  }

  /** Panel del comerciante: eventos de su negocio, por periodo. */
  async findForOwner(
    businessId: string,
    user: { id: string; role: string },
    period: 'upcoming' | 'past' | 'cancelled' = 'upcoming',
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
  ): Promise<PaginatedResult<any>> {
    await getOwnedBusiness(this.prisma, businessId, user);
    const take = Math.min(limit, MAX_LIMIT);
    const where: Prisma.EventWhereInput = {
      businessId,
      ...(period === 'cancelled'
        ? { status: 'CANCELLED' }
        : { status: { not: 'CANCELLED' }, ...(period === 'past' ? { NOT: notEndedWhere() } : notEndedWhere()) }),
    };
    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: (page - 1) * take,
        take,
        orderBy: { startDate: period === 'upcoming' ? 'asc' : 'desc' },
        include: { _count: { select: { rsvps: { where: { status: 'GOING' } } } } },
      }),
      this.prisma.event.count({ where }),
    ]);
    const totalPages = Math.ceil(total / take);
    return {
      data: events.map(withAttendees),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async remove(id: string, userId: string, userRole: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { business: { select: { userId: true } } },
    });
    if (!event) throw new NotFoundException('Evento no encontrado');
    if (event.business?.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para eliminar este evento');
    }

    await this.prisma.event.delete({ where: { id } });
    return { message: 'Evento eliminado correctamente' };
  }

  async rsvp(eventId: string, userId: string, dto: RsvpEventDto) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Evento no encontrado');
    if (event.status !== 'PUBLISHED') throw new BadRequestException('Este evento no está disponible');

    if (eventHasEnded(event)) throw new BadRequestException('Este evento ya terminó');

    // Verificar capacidad para GOING
    if (dto.status === 'GOING' && event.maxAttendees) {
      const goingCount = await this.prisma.eventRsvp.count({
        where: { eventId, status: 'GOING', userId: { not: userId } },
      });
      if (goingCount >= event.maxAttendees) {
        throw new ConflictException('El evento ha alcanzado su capacidad máxima');
      }
    }

    const existing = await this.prisma.eventRsvp.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });

    if (existing) {
      return this.prisma.eventRsvp.update({
        where: { eventId_userId: { eventId, userId } },
        data: { status: dto.status || 'GOING' },
      });
    }

    return this.prisma.eventRsvp.create({
      data: {
        eventId,
        userId,
        status: dto.status || 'GOING',
      },
    });
  }

  async cancelRsvp(eventId: string, userId: string) {
    const existing = await this.prisma.eventRsvp.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (!existing) throw new NotFoundException('No tienes RSVP para este evento');

    await this.prisma.eventRsvp.delete({
      where: { eventId_userId: { eventId, userId } },
    });
    return { message: 'RSVP cancelado' };
  }

  async getAttendees(eventId: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const [rsvps, total] = await Promise.all([
      this.prisma.eventRsvp.findMany({
        where: { eventId, status: 'GOING' },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        },
      }),
      this.prisma.eventRsvp.count({ where: { eventId, status: 'GOING' } }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: rsvps,
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }
}
