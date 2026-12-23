import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AccountDeletionService } from './account-deletion.service';
import { UsersService } from './users.service';
import {
  UpdateProfileDto,
  ChangePasswordDto,
  UpdateUserStatusDto,
} from './dto';
import { JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard } from '../../common/guards';
import { CurrentUser, Public, Roles } from '../../common/decorators';
import { UserRole } from '@prisma/client';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly accountDeletion: AccountDeletionService,
  ) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Listar usuarios (admin)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  @ApiQuery({ name: 'status', required: false, type: String })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('status') status?: string,
  ) {
    return this.usersService.findAll(page, limit, search, role, status);
  }

  @Get('profile/me')
  @ApiOperation({ summary: 'Obtener perfil propio' })
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.usersService.getMyProfile(userId);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Actualizar perfil' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Patch('avatar')
  @ApiOperation({ summary: 'Actualizar avatar' })
  async updateAvatar(
    @CurrentUser('id') userId: string,
    @Body('avatarUrl') avatarUrl: string,
  ) {
    return this.usersService.updateAvatar(userId, avatarUrl);
  }

  @Patch('password')
  @ApiOperation({ summary: 'Cambiar contraseña' })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(userId, dto);
  }

  @Delete('account')
  @ApiOperation({ summary: 'Eliminar la cuenta: retira lo publicado y borra los datos personales' })
  async deleteAccount(@CurrentUser('id') userId: string) {
    return this.accountDeletion.deleteAccount(userId);
  }

  @Get(':id')
  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Perfil público de un usuario (completo para él mismo y para administración)' })
  async findById(
    @Param('id') id: string,
    @CurrentUser('id') viewerId?: string,
    @CurrentUser('role') viewerRole?: string,
  ) {
    const user = await this.usersService.findById(id);
    if (viewerId === id || viewerRole === UserRole.ADMIN || viewerRole === UserRole.MODERATOR) return user;
    // Los datos de contacto y de la cuenta no son públicos: para hablar está el chat.
    const { email, phone, role, status, emailVerified, phoneVerified, ...publicProfile } = user;
    return publicProfile;
  }

  @Get(':id/listings')
  @ApiOperation({ summary: 'Listings de un usuario' })
  async getUserListings(
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.usersService.getUserListings(id, page, limit);
  }

  @Get(':id/reviews')
  @ApiOperation({ summary: 'Reviews de un usuario' })
  async getUserReviews(
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.usersService.getUserReviews(id, page, limit);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Cambiar status de usuario (admin)' })
  async updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateUserStatus(id, dto);
  }
}
