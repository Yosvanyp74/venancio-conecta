import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import {
  CreateBannerDto,
  UpdateBannerDto,
  UpsertConfigDto,
  UpdateUserStatusDto,
  UpdateUserRoleDto,
  CreateTeamInvitationDto,
} from './dto';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { Roles, CurrentUser } from '../../common/decorators';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ---- Dashboard ----
  @Get('dashboard')
  @ApiOperation({ summary: 'Estadísticas del dashboard' })
  getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Analíticas' })
  getAnalytics(@Query('period') period?: 'week' | 'month' | 'year') {
    return this.adminService.getAnalytics(period);
  }

  // ---- User Management ----
  @Get('users')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Listar usuarios (admin)' })
  getUsers(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.getUsers(
      page ? +page : undefined,
      limit ? +limit : undefined,
      search,
      role,
      status,
    );
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Cambiar status de usuario' })
  updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.updateUserStatus(id, dto, adminId);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Cambiar rol de usuario' })
  updateUserRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.updateUserRole(id, dto, adminId);
  }

  // ---- Content Moderation ----
  @Get('pending/businesses')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Negocios pendientes de verificación' })
  getPendingBusinesses(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getPendingBusinesses(
      page ? +page : undefined,
      limit ? +limit : undefined,
    );
  }

  @Get('pending/listings')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Publicaciones pendientes de aprobación' })
  getPendingListings(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getPendingListings(
      page ? +page : undefined,
      limit ? +limit : undefined,
    );
  }

  @Patch('listings/:id/approve')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Aprobar publicación' })
  approveListing(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.approveListing(id, adminId);
  }

  @Patch('listings/:id/reject')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Rechazar publicación' })
  rejectListing(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body('reason') reason?: string,
  ) {
    return this.adminService.rejectListing(id, adminId, reason);
  }

  @Get('businesses')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Listar negocios (todos los estados)' })
  listBusinesses(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('cityId') cityId?: string,
  ) {
    return this.adminService.listBusinesses(page ? +page : undefined, limit ? +limit : undefined, search, status, cityId);
  }

  @Get('businesses/:id')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Detalle de negocio' })
  getBusiness(@Param('id') id: string) {
    return this.adminService.getBusiness(id);
  }

  @Get('listings')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Listar publicaciones (todos los estados)' })
  listListings(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.listListings(page ? +page : undefined, limit ? +limit : undefined, search, status);
  }

  @Get('listings/:id')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Detalle de publicación' })
  getListing(@Param('id') id: string) {
    return this.adminService.getListing(id);
  }

  @Get('reviews')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Listar reseñas' })
  listReviews(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listReviews(page ? +page : undefined, limit ? +limit : undefined, search);
  }

  // ---- Banners ----
  @Get('banners')
  @ApiOperation({ summary: 'Listar banners' })
  getBanners(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getBanners(
      page ? +page : undefined,
      limit ? +limit : undefined,
    );
  }

  @Post('banners')
  @ApiOperation({ summary: 'Crear banner' })
  createBanner(
    @Body() dto: CreateBannerDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.createBanner(dto, adminId);
  }

  @Patch('banners/:id')
  @ApiOperation({ summary: 'Actualizar banner' })
  updateBanner(@Param('id') id: string, @Body() dto: UpdateBannerDto) {
    return this.adminService.updateBanner(id, dto);
  }

  @Delete('banners/:id')
  @ApiOperation({ summary: 'Eliminar banner' })
  deleteBanner(@Param('id') id: string) {
    return this.adminService.deleteBanner(id);
  }

  @Post('banners/:id/impression')
  @ApiOperation({ summary: 'Registrar impresión de banner' })
  trackImpression(@Param('id') id: string) {
    return this.adminService.trackBannerImpression(id);
  }

  @Post('banners/:id/click')
  @ApiOperation({ summary: 'Registrar click en banner' })
  trackClick(@Param('id') id: string) {
    return this.adminService.trackBannerClick(id);
  }

  // ---- Team invitations ----
  @Post('team/invitations')
  @ApiOperation({ summary: 'Invitar a un miembro del equipo (devuelve el enlace de registro)' })
  createInvitation(
    @Body() dto: CreateTeamInvitationDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.createInvitation(dto, adminId);
  }

  @Get('team/invitations')
  @ApiOperation({ summary: 'Invitaciones pendientes' })
  listInvitations() {
    return this.adminService.listInvitations();
  }

  @Delete('team/invitations/:id')
  @ApiOperation({ summary: 'Revocar una invitación' })
  revokeInvitation(@Param('id') id: string) {
    return this.adminService.revokeInvitation(id);
  }

  // ---- Cache ----
  @Post('cache/clear')
  @ApiOperation({ summary: 'Limpiar la caché de la aplicación' })
  clearCache() {
    return this.adminService.clearCache();
  }

  // ---- System Config ----
  @Get('config')
  @ApiOperation({ summary: 'Listar configuraciones' })
  getConfigs() {
    return this.adminService.getConfigs();
  }

  @Get('config/:key')
  @ApiOperation({ summary: 'Obtener configuración por key' })
  getConfig(@Param('key') key: string) {
    return this.adminService.getConfig(key);
  }

  @Post('config')
  @ApiOperation({ summary: 'Crear/actualizar configuración' })
  upsertConfig(
    @Body() dto: UpsertConfigDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.upsertConfig(dto, adminId);
  }

  @Delete('config/:key')
  @ApiOperation({ summary: 'Eliminar configuración' })
  deleteConfig(@Param('key') key: string) {
    return this.adminService.deleteConfig(key);
  }

  // ---- Activity Logs ----
  @Get('activity-logs')
  @ApiOperation({ summary: 'Listar logs de actividad' })
  getActivityLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: string,
  ) {
    return this.adminService.getActivityLogs(
      page ? +page : undefined,
      limit ? +limit : undefined,
      userId,
      action,
    );
  }
}
