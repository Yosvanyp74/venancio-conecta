import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { Public, Roles } from '../../common/decorators';
import { CitiesService } from './cities.service';
import { CreateCityDto, UpdateCityDto } from './dto';

@ApiTags('Cities')
@Controller('cities')
export class CitiesController {
  constructor(private readonly citiesService: CitiesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Ciudades activas' })
  findPublic() {
    return this.citiesService.findPublic();
  }

  @Get('current')
  @Public()
  @ApiOperation({ summary: 'Ciudad de la cabecera X-City o la ciudad por defecto' })
  async current() {
    return (await this.citiesService.currentCity()) ?? (await this.citiesService.getDefaultCity());
  }

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Todas las ciudades con contadores (Admin)' })
  findAllAdmin() {
    return this.citiesService.findAllAdmin();
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Ciudad por slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.citiesService.findBySlug(slug);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear ciudad (Admin)' })
  create(@Body() dto: CreateCityDto) {
    return this.citiesService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar ciudad (Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateCityDto) {
    return this.citiesService.update(id, dto);
  }
}
