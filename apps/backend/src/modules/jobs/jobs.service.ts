import { textSearch } from '../../common/utils/text-search';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { CitiesService } from '../cities/cities.service';
import { PrismaService } from '../../prisma/prisma.service';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { NotificationsService } from '../notifications/notifications.service';
import { addDaysToKey, dayKeyInTz, DEFAULT_TIMEZONE, startOfZonedDay } from '../../common/utils/timezone';
import { notExpired } from '../../common/utils/not-expired';
import { AlertsService } from '../alerts/alerts.service';
import { HighlightsService } from '../monetization/highlights.service';
import { pinnedPage } from '../../common/utils/pinned-page';
import { answerNotice, applicationNotice, businessAnswerNotice, interestNotice } from './job-notices';
import { CreateDayJobDto, CreateJobDto, UpdateJobDto, ApplyJobDto, UpdateApplicationStatusDto } from './dto';

/** Trabajos por días abiertos a la vez por persona: frena el abuso sin estorbar a quien contrata. */
const MAX_OPEN_DAY_JOBS = 3;
const MAX_DAY_JOB_DAYS = 180;
const DAY_MS = 24 * 60 * 60 * 1000;
const HALF_DAY = DAY_MS / 2;

const authorSelect = { select: { id: true, firstName: true, lastName: true, avatar: true, createdAt: true } } as const;

/** Quien manda en el empleo: el dueño del negocio o la persona que lo publicó. */
const ownerOf = (job: { userId: string | null; business?: { userId: string } | null }) =>
  job.business?.userId ?? job.userId;

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
    private readonly notifications: NotificationsService,
    private readonly alerts: AlertsService,
    private readonly highlights: HighlightsService,
  ) {}

  async create(userId: string, dto: CreateJobDto) {
    // Verificar que el usuario sea dueño del negocio
    const business = await this.prisma.business.findUnique({
      where: { id: dto.businessId },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId !== userId) throw new ForbiddenException('No eres dueño de este negocio');

    const job = await this.prisma.job.create({
      data: dto as any,
      include: {
        business: { select: { id: true, name: true, slug: true } },
      },
    });
    void this.alerts.notifyNewJob(job.id);
    return job;
  }

  /** Trabajo por días de una persona. */
  async createDayJob(userId: string, dto: CreateDayJobDto) {
    const cityId = (await this.cities.cityIdForCreate()) ?? null;
    const data = await this.dayJobData(dto, cityId);
    await this.checkOpenLimit(userId);
    const job = await this.prisma.job.create({
      data: { ...data, type: 'DAILY', userId, cityId, publishedAt: new Date() },
      include: { user: authorSelect },
    });
    void this.alerts.notifyNewJob(job.id);
    return job;
  }

  /** Corrige un trabajo por días. Si ya había vencido o estaba cerrado, con fechas nuevas vuelve a publicarse. */
  async updateDayJob(id: string, userId: string, dto: CreateDayJobDto) {
    const job = await this.getOwnDayJob(id, userId);
    const data = await this.dayJobData(dto, job.cityId, job.startDate);
    await this.checkOpenLimit(userId, id);
    return this.prisma.job.update({ where: { id }, data: { ...data, status: 'ACTIVE' }, include: { user: authorSelect } });
  }

  async setDayJobOpen(id: string, userId: string, open: boolean) {
    const job = await this.getOwnDayJob(id, userId);
    if (open) {
      if (job.expiresAt && job.expiresAt <= new Date()) {
        throw new BadRequestException('Las fechas ya pasaron: edítalo con fechas nuevas');
      }
      await this.checkOpenLimit(userId, id);
    }
    return this.prisma.job.update({ where: { id }, data: { status: open ? 'ACTIVE' : 'CLOSED' } });
  }

  /** Trabajos por días que publicó el usuario, en cualquier estado. */
  async findMine(userId: string) {
    const jobs = await this.prisma.job.findMany({
      where: { userId, type: 'DAILY' },
      orderBy: { createdAt: 'desc' },
      take: MAX_LIMIT,
      include: { _count: { select: { applications: true } } },
    });
    return this.highlights.mark(jobs, await this.highlights.active('job', userId));
  }

  /** Respuesta del usuario a este empleo (null si no se ha postulado). */
  async getMyApplication(jobId: string, userId: string) {
    const application = await this.prisma.jobApplication.findUnique({
      where: { jobId_userId: { jobId, userId } },
      select: { status: true },
    });
    return { status: application?.status ?? null };
  }

  private async getOwnDayJob(id: string, userId: string) {
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job || job.type !== 'DAILY') throw new NotFoundException('Trabajo no encontrado');
    if (job.userId !== userId) throw new ForbiddenException('No tienes permisos para editar este trabajo');
    return job;
  }

  private async checkOpenLimit(userId: string, exceptId?: string) {
    const open = await this.prisma.job.count({
      where: { userId, type: 'DAILY', status: 'ACTIVE', ...notExpired(), ...(exceptId ? { id: { not: exceptId } } : {}) },
    });
    if (open >= MAX_OPEN_DAY_JOBS) {
      throw new BadRequestException(`Puedes tener ${MAX_OPEN_DAY_JOBS} trabajos abiertos a la vez. Cierra uno para publicar otro.`);
    }
  }

  private async dayJobData(dto: CreateDayJobDto, cityId: string | null, previousStart?: Date | null) {
    const city = cityId ? await this.prisma.city.findUnique({ where: { id: cityId }, select: { timezone: true } }) : null;
    const tz = city?.timezone ?? DEFAULT_TIMEZONE;
    const today = dayKeyInTz(new Date(), tz);
    // Al corregir un trabajo ya empezado se admite su mismo primer día.
    const sameStart = !!previousStart && dayKeyInTz(previousStart, tz) === dto.startDate;
    if ((dto.startDate < today && !sameStart) || dto.endDate < today) throw new BadRequestException('Las fechas ya pasaron');
    if (dto.endDate < dto.startDate) throw new BadRequestException('El último día no puede ser anterior al primero');
    const first = startOfZonedDay(dto.startDate, tz);
    const last = startOfZonedDay(dto.endDate, tz);
    if (last.getTime() - first.getTime() > MAX_DAY_JOB_DAYS * DAY_MS) {
      throw new BadRequestException(`El trabajo puede durar como máximo ${MAX_DAY_JOB_DAYS} días`);
    }
    return {
      title: dto.title.trim(),
      description: dto.description.trim(),
      location: dto.location.trim(),
      positions: dto.positions,
      salaryMin: dto.dailyPay ?? null,
      salaryPeriod: 'DAY',
      includesMeals: dto.includesMeals ?? false,
      includesTransport: dto.includesTransport ?? false,
      // A mediodía: así es el mismo día aunque el teléfono esté en otra zona horaria.
      startDate: new Date(first.getTime() + HALF_DAY),
      endDate: new Date(last.getTime() + HALF_DAY),
      expiresAt: startOfZonedDay(addDaysToKey(dto.endDate, 1), tz),
    };
  }

  /** Panel del comerciante: todos los empleos del negocio (el listado público solo muestra ACTIVE). */
  async findForOwner(businessId: string, user: { id: string; role: string }, status?: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    await getOwnedBusiness(this.prisma, businessId, user);
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;
    const where: any = { businessId, ...(status ? { status } : {}) };
    const [featured, jobs, total] = await Promise.all([
      this.highlights.active('job', user.id),
      this.prisma.job.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.job.count({ where }),
    ]);
    const totalPages = Math.ceil(total / take);
    return {
      data: this.highlights.mark(jobs, featured),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    filters?: {
      search?: string;
      type?: string;
      location?: string;
      isRemote?: boolean;
      businessId?: string;
      status?: string;
    },
    viewerId?: string,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = { AND: [notExpired()] };
    const cityId = await this.cities.cityFilterId();
    // La ciudad es la del negocio o, en los trabajos por días, la del propio empleo.
    if (cityId) where.AND.push({ OR: [{ business: { cityId } }, { cityId }] });

    if (filters?.search) {
      where.id = await textSearch(this.prisma, 'jobs', filters.search);
    }
    if (filters?.type) where.type = filters.type;
    if (filters?.location) where.location = { contains: filters.location, mode: 'insensitive' };
    if (filters?.isRemote !== undefined) where.isRemote = filters.isRemote;
    if (filters?.businessId) where.businessId = filters.businessId;
    if (filters?.status) where.status = filters.status;
    else where.status = 'ACTIVE';

    const featured = await this.highlights.active('job', viewerId);
    const [jobs, total] = await Promise.all([
      pinnedPage({
        pinnedIds: [...featured.keys()],
        where,
        skip,
        take,
        count: (w) => this.prisma.job.count({ where: w }),
        find: (w, s, n) =>
          this.prisma.job.findMany({
            where: w,
            skip: s,
            take: n,
            orderBy: { createdAt: 'desc' },
            include: {
              business: { select: { id: true, name: true, slug: true, logo: true, city: true } },
              user: authorSelect,
              _count: { select: { applications: true } },
            },
          }),
      }),
      this.prisma.job.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: this.highlights.mark(jobs, featured),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findById(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        business: {
          select: { id: true, name: true, slug: true, userId: true, logo: true, city: true },
        },
        user: authorSelect,
        _count: { select: { applications: true } },
      },
    });

    if (!job) throw new NotFoundException('Empleo no encontrado');

    await this.prisma.job.update({ where: { id }, data: { views: { increment: 1 } } });

    return job;
  }

  async update(id: string, userId: string, dto: UpdateJobDto) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { business: { select: { userId: true } } },
    });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (job.type === 'DAILY') throw new BadRequestException('Los trabajos por días se editan en /jobs/day/:id');
    if (ownerOf(job) !== userId) throw new ForbiddenException('No tienes permisos para editar este empleo');

    return this.prisma.job.update({
      where: { id },
      data: dto as any,
      include: { business: { select: { id: true, name: true } } },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { business: { select: { userId: true } } },
    });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (ownerOf(job) !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para eliminar este empleo');
    }

    await this.prisma.job.delete({ where: { id } });
    return { message: 'Empleo eliminado correctamente' };
  }

  async apply(jobId: string, userId: string, dto: ApplyJobDto) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: {
        business: { select: { userId: true, user: { select: { language: true } } } },
        user: { select: { language: true } },
      },
    });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (job.status !== 'ACTIVE' || (job.expiresAt && job.expiresAt <= new Date())) {
      throw new ConflictException('Este empleo ya no está activo');
    }
    if (ownerOf(job) === userId) throw new BadRequestException('No puedes postularte a tu propio empleo');

    const existing = await this.prisma.jobApplication.findUnique({
      where: { jobId_userId: { jobId, userId } },
    });
    if (existing) throw new ConflictException('Ya aplicaste a este empleo');

    const application = await this.prisma.jobApplication.create({
      data: {
        jobId,
        userId,
        coverLetter: dto.coverLetter,
        resumeUrl: dto.resumeUrl,
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // Incrementar contador
    await this.prisma.job.update({ where: { id: jobId }, data: { applicationsCount: { increment: 1 } } });

    const name = `${application.user.firstName} ${application.user.lastName}`.trim();
    if (job.business) {
      await this.notify(job.business.userId, applicationNotice(job.title, name, job.business.user.language), {
        jobId,
        jobTitle: job.title,
        audience: 'business',
      });
    } else if (job.userId) {
      await this.notify(job.userId, interestNotice(job.title, name, job.user?.language), {
        jobId,
        jobTitle: job.title,
        audience: 'owner',
      });
    }

    return application;
  }

  /** El aviso acompaña a algo ya guardado: si falla, no debe tumbar la operación. */
  private async notify(userId: string, text: { title: string; message: string }, data: Record<string, unknown>) {
    try {
      await this.notifications.create({ userId, type: 'JOB_APPLICATION', ...text, data } as any);
    } catch (error) {
      this.logger.error(`No se pudo avisar a ${userId}`, error as Error);
    }
  }

  async getApplications(jobId: string, userId: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT): Promise<PaginatedResult<any>> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { business: { select: { userId: true } } },
    });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (ownerOf(job) !== userId) throw new ForbiddenException('No tienes permisos para ver las aplicaciones');

    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const [applications, total] = await Promise.all([
      this.prisma.jobApplication.findMany({
        where: { jobId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
              // Entre particulares el contacto es por el chat: no se da ni el correo ni el teléfono.
              ...(job.type === 'DAILY' ? {} : { email: true, phone: true }),
            },
          },
        },
      }),
      this.prisma.jobApplication.count({ where: { jobId } }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: applications,
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async updateApplicationStatus(applicationId: string, userId: string, dto: UpdateApplicationStatusDto) {
    const application = await this.prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: { job: { include: { business: { select: { userId: true, name: true } } } }, user: { select: { language: true } } },
    });
    if (!application) throw new NotFoundException('Aplicación no encontrada');
    if (ownerOf(application.job) !== userId) {
      throw new ForbiddenException('No tienes permisos para actualizar esta aplicación');
    }

    const updated = await this.prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status: dto.status, employerNotes: dto.notes },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    const { job } = application;
    if (application.status !== dto.status) {
      if (job.type === 'DAILY' && dto.status === 'ACCEPTED') {
        const accepted = await this.prisma.jobApplication.count({ where: { jobId: job.id, status: 'ACCEPTED' } });
        // Con todas las personas, deja de mostrarse solo.
        if (accepted >= job.positions) {
          await this.prisma.job.updateMany({ where: { id: job.id, status: 'ACTIVE' }, data: { status: 'FILLED' } });
        }
      }
      const { language } = application.user;
      const text = job.business
        ? businessAnswerNotice(dto.status, job.title, job.business.name, language)
        : answerNotice(dto.status, job.title, language);
      if (text) await this.notify(application.userId, text, { jobId: job.id, jobTitle: job.title, audience: 'applicant' });
    }
    return updated;
  }

  async getMyApplications(userId: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const [applications, total] = await Promise.all([
      this.prisma.jobApplication.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          job: {
            include: {
              business: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      }),
      this.prisma.jobApplication.count({ where: { userId } }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: applications,
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }
}
