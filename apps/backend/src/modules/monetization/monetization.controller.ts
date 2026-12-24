import { Body, Controller, Get, Headers, Param, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/decorators';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { resolveLanguage } from '../../common/utils/language';
import { AssignPlanDto, UpdateMonetizationDto } from './dto';
import { MonetizationService } from './monetization.service';

@ApiTags('Monetization')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('monetization')
export class MonetizationController {
  constructor(private readonly monetization: MonetizationService) {}

  @Get('plans')
  @ApiOperation({ summary: 'Planes que se ofrecen en la app a quien aún no tiene negocio (`enabled: false` si no se venden en ella)' })
  offer(@CurrentUser('id') userId: string) {
    return this.monetization.mobileOffer(userId);
  }

  @Get('plans/:businessId')
  @ApiOperation({ summary: 'Plan, uso y límites de mi negocio (`enabled: false` si los planes están apagados)' })
  plan(@Param('businessId') businessId: string, @CurrentUser() user: { id: string; role: string }) {
    return this.monetization.planForOwner(businessId, user);
  }

  @Get('admin')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Interruptores, planes y datos de la empresa (Admin)' })
  settings() {
    return this.monetization.getForAdmin();
  }

  @Put('admin')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Guardar la monetización (Admin)' })
  update(@Body() dto: UpdateMonetizationDto, @CurrentUser('id') adminId: string, @Headers('accept-language') language?: string) {
    return this.monetization.update(dto, adminId, resolveLanguage(undefined, language));
  }

  @Put('admin/businesses/:id/plan')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Asignar un plan a un negocio (Admin)' })
  assign(
    @Param('id') id: string,
    @Body() dto: AssignPlanDto,
    @CurrentUser('id') adminId: string,
    @Headers('accept-language') language?: string,
  ) {
    return this.monetization.assignPlan(id, dto, adminId, resolveLanguage(undefined, language));
  }
}
