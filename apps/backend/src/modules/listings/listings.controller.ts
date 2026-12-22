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
import { ListingsService } from './listings.service';
import { CreateListingDto, UpdateListingDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser, Public } from '../../common/decorators';
import { resolveLanguage } from '../../common/utils/language';

@ApiTags('Listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear publicación' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateListingDto) {
    return this.listingsService.create(userId, dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Buscar/listar publicaciones' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'query', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'minPrice', required: false })
  @ApiQuery({ name: 'maxPrice', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'city', required: false })
  @ApiQuery({ name: 'condition', required: false })
  @ApiQuery({ name: 'sort', required: false })
  @ApiQuery({ name: 'neighborhood', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiQuery({ name: 'lang', required: false })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('query') query?: string,
    @Query('categoryId') categoryId?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('type') type?: string,
    @Query('city') city?: string,
    @Query('condition') condition?: string,
    @Query('sort') sort?: string,
    @Query('userId') userId?: string,
    @Query('businessId') businessId?: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
    @Query('neighborhood') neighborhood?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.listingsService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      {
        query,
        categoryId,
        minPrice: minPrice ? +minPrice : undefined,
        maxPrice: maxPrice ? +maxPrice : undefined,
        type,
        city,
        condition,
        sort,
        userId,
        businessId,
        neighborhood,
      },
      language,
    );
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis publicaciones (todos los estados)' })
  getMine(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    return this.listingsService.getMine(
      userId,
      page ? +page : undefined,
      limit ? +limit : undefined,
      resolveLanguage(lang, acceptLanguage),
    );
  }

  @Get('favorites/ids')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'IDs de mis favoritos (para marcar los corazones)' })
  getMyFavoriteIds(@CurrentUser('id') userId: string) {
    return this.listingsService.getMyFavoriteIds(userId);
  }

  @Get('favorites')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis favoritos' })
  getMyFavorites(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    return this.listingsService.getMyFavorites(
      userId,
      page ? +page : undefined,
      limit ? +limit : undefined,
      resolveLanguage(lang, acceptLanguage),
    );
  }

  @Post(':id/renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Renovar mi publicación (30 días más)' })
  renew(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.listingsService.renew(id, userId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Obtener publicación por ID' })
  @ApiQuery({ name: 'lang', required: false })
  findById(
    @Param('id') id: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.listingsService.findById(id, language);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar publicación' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
    @Body() dto: UpdateListingDto,
  ) {
    return this.listingsService.update(id, userId, userRole, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar publicación' })
  remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.listingsService.remove(id, userId, userRole);
  }

  @Post(':id/favorite')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Agregar a favoritos' })
  favorite(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.listingsService.favorite(id, userId);
  }

  @Delete(':id/favorite')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar de favoritos' })
  unfavorite(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.listingsService.unfavorite(id, userId);
  }

  @Post(':id/boost')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Promover publicación' })
  boost(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.listingsService.boost(id, userId);
  }
}
