import {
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
import { CreateJobDto, UpdateJobDto, ApplyJobDto, UpdateApplicationStatusDto } from './dto';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cities: CitiesService,
  ) {}

  async create(userId: string, dto: CreateJobDto) {
    // Verificar que el usuario sea dueño del negocio
    const business = await this.prisma.business.findUnique({
      where: { id: dto.businessId },
    });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (business.userId !== userId) throw new ForbiddenException('No eres dueño de este negocio');

    return this.prisma.job.create({
      data: dto as any,
      include: {
        business: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  /** Panel del comerciante: todos los empleos del negocio (el listado público solo muestra ACTIVE). */
  async findForOwner(businessId: string, user: { id: string; role: string }, status?: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) {
    await getOwnedBusiness(this.prisma, businessId, user);
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;
    const where: any = { businessId, ...(status ? { status } : {}) };
    const [data, total] = await Promise.all([
      this.prisma.job.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.job.count({ where }),
    ]);
    const totalPages = Math.ceil(total / take);
    return { data, meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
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
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where: any = {};
    const cityId = await this.cities.cityFilterId();
    if (cityId) where.business = { cityId };

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters?.type) where.type = filters.type;
    if (filters?.location) where.location = { contains: filters.location, mode: 'insensitive' };
    if (filters?.isRemote !== undefined) where.isRemote = filters.isRemote;
    if (filters?.businessId) where.businessId = filters.businessId;
    if (filters?.status) where.status = filters.status;
    else where.status = 'ACTIVE';

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          business: { select: { id: true, name: true, slug: true, logo: true, city: true } },
          _count: { select: { applications: true } },
        },
      }),
      this.prisma.job.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: jobs,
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
    if (job.business.userId !== userId) throw new ForbiddenException('No tienes permisos para editar este empleo');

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
    if (job.business.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos para eliminar este empleo');
    }

    await this.prisma.job.delete({ where: { id } });
    return { message: 'Empleo eliminado correctamente' };
  }

  async apply(jobId: string, userId: string, dto: ApplyJobDto) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (job.status !== 'ACTIVE') throw new ConflictException('Este empleo ya no está activo');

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

    return application;
  }

  async getApplications(jobId: string, userId: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT): Promise<PaginatedResult<any>> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { business: { select: { userId: true } } },
    });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (job.business.userId !== userId) throw new ForbiddenException('No tienes permisos para ver las aplicaciones');

    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const [applications, total] = await Promise.all([
      this.prisma.jobApplication.findMany({
        where: { jobId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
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
      include: { job: { include: { business: { select: { userId: true } } } } },
    });
    if (!application) throw new NotFoundException('Aplicación no encontrada');
    if (application.job.business.userId !== userId) {
      throw new ForbiddenException('No tienes permisos para actualizar esta aplicación');
    }

    return this.prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status: dto.status, employerNotes: dto.notes },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });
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
