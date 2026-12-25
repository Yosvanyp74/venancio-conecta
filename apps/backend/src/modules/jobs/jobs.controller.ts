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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { CreateDayJobDto, CreateJobDto, UpdateJobDto, ApplyJobDto, UpdateApplicationStatusDto } from './dto';
import { JwtAuthGuard, ViewerGuard } from '../../common/guards';
import { CurrentUser, Public } from '../../common/decorators';
import { VerifiedEmailGuard } from '../mail/verified-email.guard';

@ApiTags('Jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear empleo' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateJobDto) {
    return this.jobsService.create(userId, dto);
  }

  @Post('day')
  @UseGuards(JwtAuthGuard, VerifiedEmailGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publicar un trabajo por días (cualquier persona, sin negocio)' })
  createDayJob(@CurrentUser('id') userId: string, @Body() dto: CreateDayJobDto) {
    return this.jobsService.createDayJob(userId, dto);
  }

  @Patch('day/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Editar un trabajo por días (lo vuelve a publicar)' })
  updateDayJob(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() dto: CreateDayJobDto) {
    return this.jobsService.updateDayJob(id, userId, dto);
  }

  @Post('day/:id/close')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cerrar un trabajo por días' })
  closeDayJob(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.jobsService.setDayJobOpen(id, userId, false);
  }

  @Post('day/:id/reopen')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reabrir un trabajo por días' })
  reopenDayJob(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.jobsService.setDayJobOpen(id, userId, true);
  }

  @Get()
  @Public()
  @UseGuards(ViewerGuard)
  @ApiOperation({ summary: 'Buscar empleos' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'location', required: false })
  @ApiQuery({ name: 'isRemote', required: false })
  @ApiQuery({ name: 'businessId', required: false })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('location') location?: string,
    @Query('isRemote') isRemote?: string,
    @Query('businessId') businessId?: string,
    @CurrentUser('id') viewerId?: string,
  ) {
    return this.jobsService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      {
        search,
        type,
        location,
        isRemote: isRemote === 'true' ? true : isRemote === 'false' ? false : undefined,
        businessId,
      },
      viewerId,
    );
  }

  @Get('manage/:businessId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Empleos del negocio en cualquier estado (dueño, panel del comerciante)' })
  @ApiQuery({ name: 'status', required: false })
  findForOwner(
    @Param('businessId') businessId: string,
    @CurrentUser() user: { id: string; role: string },
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.jobsService.findForOwner(businessId, user, status, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Get('my-applications')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis aplicaciones de empleo' })
  getMyApplications(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.jobsService.getMyApplications(userId, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trabajos por días que publiqué' })
  findMine(@CurrentUser('id') userId: string) {
    return this.jobsService.findMine(userId);
  }

  @Get(':id/my-application')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mi respuesta a este empleo' })
  getMyApplication(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.jobsService.getMyApplication(id, userId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Obtener empleo por ID' })
  findById(@Param('id') id: string) {
    return this.jobsService.findById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar empleo' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobsService.update(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar empleo' })
  remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.jobsService.remove(id, userId, userRole);
  }

  @Post(':id/apply')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Aplicar a empleo' })
  apply(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ApplyJobDto,
  ) {
    return this.jobsService.apply(id, userId, dto);
  }

  @Get(':id/applications')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ver aplicaciones de un empleo (dueño)' })
  getApplications(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.jobsService.getApplications(id, userId, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Patch('applications/:applicationId/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar estado de aplicación' })
  updateApplicationStatus(
    @Param('applicationId') applicationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.jobsService.updateApplicationStatus(applicationId, userId, dto);
  }
}
