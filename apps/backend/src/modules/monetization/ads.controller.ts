import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseEnumPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Public, Roles } from '../../common/decorators';
import { JwtAuthGuard, RolesGuard, ViewerGuard } from '../../common/guards';
import { resolveLanguage } from '../../common/utils/language';
import { BannersService } from './banners.service';
import { CreateHighlightDto, SaveBannerDto } from './dto';
import { HighlightsService } from './highlights.service';
import { BANNER_PLACEMENTS } from './monetization.config';
import type { BannerPlacement } from './monetization.config';

const PLACEMENT = Object.fromEntries(BANNER_PLACEMENTS.map((p) => [p, p])) as Record<BannerPlacement, BannerPlacement>;

@ApiTags('Ads')
@Controller('ads')
export class AdsController {
  constructor(
    private readonly highlights: HighlightsService,
    private readonly banners: BannersService,
  ) {}

  @Get('banner')
  @Public()
  @UseGuards(ViewerGuard)
  @ApiOperation({ summary: 'Banner para un espacio (`banner: null` si no hay o la función está apagada)' })
  async banner(@Query('placement', new ParseEnumPipe(PLACEMENT)) placement: BannerPlacement, @CurrentUser('id') viewerId?: string) {
    return { banner: await this.banners.pick(placement, viewerId) };
  }

  @Post('banner/:id/view')
  @Public()
  @UseGuards(ViewerGuard)
  @HttpCode(204)
  @ApiOperation({ summary: 'El banner se mostró' })
  view(@Param('id') id: string, @Req() req: Request, @CurrentUser('id') viewerId?: string) {
    return this.banners.track(id, 'view', viewerId ?? req.ip ?? '');
  }

  @Post('banner/:id/click')
  @Public()
  @UseGuards(ViewerGuard)
  @HttpCode(204)
  @ApiOperation({ summary: 'Tocaron el banner' })
  click(@Param('id') id: string, @Req() req: Request, @CurrentUser('id') viewerId?: string) {
    return this.banners.track(id, 'click', viewerId ?? req.ip ?? '');
  }

  @Get('highlights/options')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Precios para destacar (`enabled: false` si está apagado)' })
  options(@CurrentUser('id') userId: string) {
    return this.highlights.options(userId);
  }

  @Get('business/:businessId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publicidad de mi negocio: precios, destacados y banners con sus resultados' })
  business(@Param('businessId') businessId: string, @CurrentUser() user: { id: string; role: string }) {
    return this.highlights.forBusiness(businessId, user);
  }
}

@ApiTags('Ads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('ads/admin')
export class AdsAdminController {
  constructor(
    private readonly highlights: HighlightsService,
    private readonly banners: BannersService,
  ) {}

  @Get('highlights')
  @ApiOperation({ summary: 'Destacados vigentes y programados (Admin)' })
  listHighlights(@Query('listingId') listingId?: string, @Query('jobId') jobId?: string) {
    return this.highlights.listForAdmin({ ...(listingId ? { listingId } : {}), ...(jobId ? { jobId } : {}) });
  }

  @Post('highlights')
  @ApiOperation({ summary: 'Destacar un anuncio o un empleo; si ya lo está, se alarga (Admin)' })
  highlight(@Body() dto: CreateHighlightDto, @CurrentUser('id') adminId: string, @Headers('accept-language') language?: string) {
    return this.highlights.create(dto, adminId, resolveLanguage(undefined, language));
  }

  @Delete('highlights/:id')
  @ApiOperation({ summary: 'Quitar un destacado (Admin)' })
  removeHighlight(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.highlights.remove(id, adminId);
  }

  @Get('banners')
  @ApiOperation({ summary: 'Banners con sus resultados (Admin)' })
  listBanners() {
    return this.banners.listForAdmin();
  }

  @Post('banners')
  @ApiOperation({ summary: 'Crear un banner (Admin)' })
  createBanner(@Body() dto: SaveBannerDto, @Headers('accept-language') language?: string) {
    return this.banners.create(dto, resolveLanguage(undefined, language));
  }

  @Put('banners/:id')
  @ApiOperation({ summary: 'Guardar un banner (Admin)' })
  updateBanner(@Param('id') id: string, @Body() dto: SaveBannerDto, @Headers('accept-language') language?: string) {
    return this.banners.update(id, dto, resolveLanguage(undefined, language));
  }

  @Delete('banners/:id')
  @ApiOperation({ summary: 'Eliminar un banner (Admin)' })
  removeBanner(@Param('id') id: string) {
    return this.banners.remove(id);
  }
}
