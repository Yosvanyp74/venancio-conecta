import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReportDto, ResolveReportDto } from './dto';
import { DEFAULT_PAGE, DEFAULT_LIMIT } from '../../common/constants';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(reporterId: string, dto: CreateReportDto) {
    if (!dto.listingId && !dto.userId && !dto.businessId && !dto.reviewId && !dto.messageId && !dto.jobId) {
      throw new BadRequestException('Indica qué contenido estás reportando');
    }

    // Prevent self-reporting
    if (dto.userId === reporterId) {
      throw new BadRequestException('No puedes reportarte a ti mismo');
    }

    if (dto.jobId) {
      const job = await this.prisma.job.findUnique({
        where: { id: dto.jobId },
        select: { userId: true, business: { select: { userId: true } } },
      });
      if (!job) throw new NotFoundException('Empleo no encontrado');
      if ((job.business?.userId ?? job.userId) === reporterId) {
        throw new BadRequestException('No puedes reportarte a ti mismo');
      }
    }

    // Check for duplicate reports
    const existingReport = await this.prisma.report.findFirst({
      where: {
        reporterId,
        type: dto.type as any,
        listingId: dto.listingId,
        userId: dto.userId,
        businessId: dto.businessId,
        reviewId: dto.reviewId,
        messageId: dto.messageId,
        jobId: dto.jobId,
        status: 'PENDING' as any,
      },
    });

    if (existingReport) {
      throw new BadRequestException('Ya has reportado este contenido');
    }

    return this.prisma.report.create({
      data: {
        type: dto.type as any,
        reporterId,
        listingId: dto.listingId,
        userId: dto.userId,
        businessId: dto.businessId,
        reviewId: dto.reviewId,
        messageId: dto.messageId,
        jobId: dto.jobId,
        reason: dto.reason,
        description: dto.description,
        screenshots: dto.screenshots || [],
      } as any,
      include: {
        reporter: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    status?: string,
    type?: string,
  ) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;

    const [data, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        include: {
          reporter: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          listing: { select: { id: true, title: true } },
          job: { select: { id: true, title: true } },
          reportedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.report.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const report = await this.prisma.report.findUnique({
      where: { id },
      include: {
        reporter: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        listing: true,
        job: true,
        reportedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
    if (!report) throw new NotFoundException('Reporte no encontrado');
    return report;
  }

  async resolve(id: string, adminId: string, dto: ResolveReportDto) {
    const report = await this.prisma.report.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('Reporte no encontrado');
    if ((report as any).status === 'RESOLVED') {
      throw new BadRequestException('Este reporte ya fue resuelto');
    }

    return this.prisma.report.update({
      where: { id },
      data: {
        status: 'RESOLVED' as any,
        resolution: dto.resolution,
        resolvedBy: adminId,
        resolvedAt: new Date(),
      } as any,
      include: {
        reporter: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async dismiss(id: string, adminId: string) {
    const report = await this.prisma.report.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('Reporte no encontrado');

    return this.prisma.report.update({
      where: { id },
      data: {
        status: 'DISMISSED' as any,
        resolvedBy: adminId,
        resolvedAt: new Date(),
      } as any,
    });
  }

  async getStats() {
    const [total, pending, resolved, dismissed] = await Promise.all([
      this.prisma.report.count(),
      this.prisma.report.count({ where: { status: 'PENDING' as any } }),
      this.prisma.report.count({ where: { status: 'RESOLVED' as any } }),
      this.prisma.report.count({ where: { status: 'DISMISSED' as any } }),
    ]);

    const byType = await this.prisma.report.groupBy({
      by: ['type'],
      _count: { type: true },
    });

    return { total, pending, resolved, dismissed, byType };
  }
}
