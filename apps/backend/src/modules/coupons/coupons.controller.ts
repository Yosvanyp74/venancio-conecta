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
import { CouponsService } from './coupons.service';
import { CreateCouponDto, UpdateCouponDto, RedeemCouponDto } from './dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser, Public } from '../../common/decorators';

@ApiTags('Coupons')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear cupón' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCouponDto) {
    return this.couponsService.create(userId, dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar cupones' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiQuery({ name: 'active', required: false })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('businessId') businessId?: string,
    @Query('active') active?: string,
  ) {
    return this.couponsService.findAll(
      page ? +page : undefined,
      limit ? +limit : undefined,
      { search, type, businessId, active: active === 'true' },
    );
  }

  @Get('manage/:businessId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cupones del negocio en cualquier estado (dueño, panel del comerciante)' })
  @ApiQuery({ name: 'status', required: false })
  findForOwner(
    @Param('businessId') businessId: string,
    @CurrentUser() user: { id: string; role: string },
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.couponsService.findForOwner(businessId, user, status, page ? +page : undefined, limit ? +limit : undefined);
  }

  @Get('code/:code')
  @Public()
  @ApiOperation({ summary: 'Buscar cupón por código' })
  findByCode(@Param('code') code: string) {
    return this.couponsService.findByCode(code);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Obtener cupón por ID' })
  findById(@Param('id') id: string) {
    return this.couponsService.findById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar cupón' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateCouponDto,
  ) {
    return this.couponsService.update(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar cupón' })
  remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.couponsService.remove(id, userId, userRole);
  }

  @Post('redeem')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Canjear cupón por código' })
  redeem(@CurrentUser('id') userId: string, @Body() dto: RedeemCouponDto) {
    return this.couponsService.redeem(dto.code, userId);
  }
}
