import { ProductBrowseQueryDto } from './dto/product-browse-query.dto';
import { StorefrontQueryDto } from './dto/storefront-query.dto';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser, Public } from '../../common/decorators';
import { ProductsService } from './products.service';
import { AdjustStockDto, CreateProductDto, UpdateProductDto } from './dto';

type AuthUser = { id: string; role: string };

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Catálogo público (filtrar por negocio, sección o texto)' })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiQuery({ name: 'section', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'featured', required: false })
  @ApiQuery({ name: 'onSale', required: false, description: 'true: solo los rebajados, con existencias' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findPublic(
    @Query('businessId') businessId?: string,
    @Query('section') section?: string,
    @Query('search') search?: string,
    @Query('featured') featured?: string,
    @Query('onSale') onSale?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.productsService.findPublic(page ? +page : undefined, limit ? +limit : undefined, {
      businessId,
      section,
      search,
      featured: featured === 'true',
      onSale: onSale === 'true',
    });
  }

  @Get('browse')
  @Public()
  @ApiOperation({ summary: 'Shopping: productos disponibles de negocios aprobados de la ciudad' })
  browse(@Query() query: ProductBrowseQueryDto) {
    return this.productsService.browse(query);
  }

  @Get('storefronts')
  @Public()
  @ApiOperation({ summary: 'Escaparates de negocios aprobados de la ciudad, con su catálogo' })
  findStorefronts(@Query() query: StorefrontQueryDto) {
    return this.productsService.findStorefronts(query);
  }

  @Get('manage/:businessId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Catálogo completo del negocio (dueño)' })
  findForOwner(
    @Param('businessId') businessId: string,
    @CurrentUser() user: AuthUser,
    @Query('search') search?: string,
  ) {
    return this.productsService.findForOwner(businessId, user, search);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Producto por ID' })
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear producto (dueño del negocio)' })
  create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthUser) {
    return this.productsService.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar producto' })
  update(@Param('id') id: string, @Body() dto: UpdateProductDto, @CurrentUser() user: AuthUser) {
    return this.productsService.update(id, dto, user);
  }

  @Patch(':id/stock')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sumar o restar stock' })
  adjustStock(@Param('id') id: string, @Body() dto: AdjustStockDto, @CurrentUser() user: AuthUser) {
    return this.productsService.adjustStock(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar producto (borrado lógico)' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.productsService.remove(id, user);
  }
}
