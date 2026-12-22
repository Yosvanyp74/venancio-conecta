import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import {
  BusRouteDto,
  CreateBusRouteDto,
  CreateDutyDto,
  CreatePharmacyDto,
  CreateUsefulPhoneDto,
  PharmacyDto,
  UsefulPhoneDto,
} from './dto';
import { UtilitiesService } from './utilities.service';

@ApiTags('Utilities')
@Controller('utilities')
export class UtilitiesController {
  constructor(private readonly utilities: UtilitiesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Utilidad pública de la ciudad: farmacias de guardia, ómnibus y teléfonos' })
  findPublic() {
    return this.utilities.findPublic();
  }

  @Get('admin/:cityId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Todos los datos de una ciudad (Admin)' })
  findAdmin(@Param('cityId') cityId: string) {
    return this.utilities.findAdmin(cityId);
  }

  @Post('pharmacies')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear farmacia (Admin)' })
  createPharmacy(@Body() dto: CreatePharmacyDto) {
    return this.utilities.createPharmacy(dto);
  }

  @Patch('pharmacies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar farmacia (Admin)' })
  updatePharmacy(@Param('id') id: string, @Body() dto: PharmacyDto) {
    return this.utilities.updatePharmacy(id, dto);
  }

  @Delete('pharmacies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar farmacia (Admin)' })
  removePharmacy(@Param('id') id: string) {
    return this.utilities.removePharmacy(id);
  }

  @Post('bus-routes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear línea de ómnibus (Admin)' })
  createRoute(@Body() dto: CreateBusRouteDto) {
    return this.utilities.createRoute(dto);
  }

  @Patch('bus-routes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar línea de ómnibus (Admin)' })
  updateRoute(@Param('id') id: string, @Body() dto: BusRouteDto) {
    return this.utilities.updateRoute(id, dto);
  }

  @Delete('bus-routes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar línea de ómnibus (Admin)' })
  removeRoute(@Param('id') id: string) {
    return this.utilities.removeRoute(id);
  }

  @Post('phones')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear teléfono útil (Admin)' })
  createPhone(@Body() dto: CreateUsefulPhoneDto) {
    return this.utilities.createPhone(dto);
  }

  @Patch('phones/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar teléfono útil (Admin)' })
  updatePhone(@Param('id') id: string, @Body() dto: UsefulPhoneDto) {
    return this.utilities.updatePhone(id, dto);
  }

  @Delete('phones/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar teléfono útil (Admin)' })
  removePhone(@Param('id') id: string) {
    return this.utilities.removePhone(id);
  }

  @Post('duties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear una guardia o una serie (Admin)' })
  createDuties(@Body() dto: CreateDutyDto) {
    return this.utilities.createDuties(dto);
  }

  @Delete('duties/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar guardia (Admin)' })
  removeDuty(@Param('id') id: string) {
    return this.utilities.removeDuty(id);
  }
}
