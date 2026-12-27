import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { CurrentUser, Roles } from '../../common/decorators';
import { OrdersService } from './orders.service';
import { CancelOrderDto, CreateOrderDto, UpdateOrderStatusDto } from './dto';

type AuthUser = { id: string; role: string };

function parseStatus(value?: string): OrderStatus | undefined {
  return value && (Object.values(OrderStatus) as string[]).includes(value) ? (value as OrderStatus) : undefined;
}

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Crear pedido (cliente)', description: 'Solo productos físicos y comida; los artículos SERVICE se solicitan directamente al negocio y se rechazan antes de crear el pedido.' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(userId, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Mis pedidos' })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  findMine(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
  ) {
    return this.ordersService.findMine(userId, page ? +page : undefined, limit ? +limit : undefined, parseStatus(status));
  }

  @Get('admin/all')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Todos los pedidos (Admin)' })
  findAllAdmin(
    @Query('status') status?: string,
    @Query('businessId') businessId?: string,
    @Query('cityId') cityId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ordersService.findAllAdmin({
      status: parseStatus(status),
      businessId,
      cityId,
      search,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Get('business/:businessId')
  @ApiOperation({ summary: 'Pedidos recibidos por un negocio (dueño)' })
  @ApiQuery({ name: 'active', required: false, description: 'true = pendientes y en curso' })
  findForBusiness(
    @Param('businessId') businessId: string,
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('active') active?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ordersService.findForBusiness(businessId, user, {
      status: parseStatus(status),
      active: active === 'true',
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Get('business/:businessId/summary')
  @ApiOperation({ summary: 'Resumen de ventas del negocio (dueño)' })
  summary(@Param('businessId') businessId: string, @CurrentUser() user: AuthUser) {
    return this.ordersService.summary(businessId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un pedido (cliente, negocio o admin)' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.ordersService.findOne(id, user);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancelar mi pedido (solo si sigue pendiente)' })
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: CancelOrderDto) {
    return this.ordersService.cancelByCustomer(id, user, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado (dueño del negocio)' })
  updateStatus(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto, user);
  }
}
