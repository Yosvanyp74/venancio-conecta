import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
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

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
  ) {}

  async create(userId: string, dto: CreateEventDto) {
    // Si tiene businessId, verificar que el usuario sea dueño
    if (dto.businessId) {
      const business = await this.prisma.business.findUnique({ where: { id: dto.businessId } });
      if (!business) throw new NotFoundException('Negocio no encontrado');
      if (business.userId !== userId) throw new ForbiddenException('No eres dueño de este negocio');
    }

    const { startDate, endDate, ...rest } = dto;
    return this.prisma.event.create({
      data: {
        ...rest,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : new Date(startDate),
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
    if (dto.startDate) data.startDate = new Date(dto.startDate);
    if (dto.endDate) data.endDate = new Date(dto.endDate);

    return this.prisma.event.update({
      where: { id },
      data,
      include: {
        business: { select: { id: true, name: true } },
        _count: { select: { rsvps: true } },
      },
    });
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
