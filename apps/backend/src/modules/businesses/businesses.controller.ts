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
  Headers,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto, UpdateBusinessDto, VerifyBusinessDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { RolesGuard } from '../../common/guards';
import { CurrentUser, Roles, Public } from '../../common/decorators';
import { resolveLanguage } from '../../common/utils/language';
import { VerifiedEmailGuard } from '../mail/verified-email.guard';

@ApiTags('Businesses')
@Controller('businesses')
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, VerifiedEmailGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear negocio' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateBusinessDto) {
    return this.businessesService.create(userId, dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar negocios' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'city', required: false })
  @ApiQuery({ name: 'plan', required: false })
  @ApiQuery({ name: 'isFeatured', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'openNow', required: false, description: '`true`: solo los abiertos en este momento' })
  @ApiQuery({ name: 'lang', required: false })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('city') city?: string,
    @Query('plan') plan?: string,
    @Query('isFeatured') isFeatured?: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
    @Query('categoryId') categoryId?: string,
    @Query('openNow') openNow?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.businessesService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      { search, status, type, city, plan, isFeatured: isFeatured === 'true' ? true : isFeatured === 'false' ? false : undefined, categoryId, openNow: openNow === 'true' },
      language,
    );
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis negocios' })
  findMine(@CurrentUser('id') userId: string) {
    return this.businessesService.findMine(userId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Obtener negocio por ID' })
  @ApiQuery({ name: 'lang', required: false })
  findById(
    @Param('id') id: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.businessesService.findById(id, language);
  }

  @Get('slug/:slug')
  @Public()
  @ApiOperation({ summary: 'Obtener negocio por slug' })
  @ApiQuery({ name: 'lang', required: false })
  findBySlug(
    @Param('slug') slug: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.businessesService.findBySlug(slug, language);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar negocio' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
    @Body() dto: UpdateBusinessDto,
  ) {
    return this.businessesService.update(id, userId, userRole, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar negocio (soft delete)' })
  remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.businessesService.remove(id, userId, userRole);
  }

  @Post(':id/follow')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Seguir negocio' })
  follow(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.businessesService.follow(id, userId);
  }

  @Delete(':id/follow')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dejar de seguir negocio' })
  unfollow(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.businessesService.unfollow(id, userId);
  }

  @Patch(':id/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verificar/rechazar negocio (Admin)' })
  verify(@Param('id') id: string, @Body() dto: VerifyBusinessDto) {
    return this.businessesService.verify(id, dto);
  }

  @Get(':id/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Estadísticas del negocio' })
  getStats(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.businessesService.getStats(id, userId, userRole);
  }
}
