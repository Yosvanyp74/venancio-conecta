import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { Public, Roles } from '../../common/decorators';
import { UserRole } from '@prisma/client';
import { resolveLanguage } from '../../common/utils/language';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Listar todas las categorías' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiQuery({ name: 'lang', required: false })
  async findAll(
    @Query('includeInactive') includeInactive?: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.categoriesService.findAll(includeInactive === 'true', language);
  }

  @Public()
  @Get('tree')
  @ApiOperation({ summary: 'Obtener árbol jerárquico de categorías' })
  @ApiQuery({ name: 'lang', required: false })
  async findTree(
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.categoriesService.findTree(language);
  }

  @Public()
  @Get('slug/:slug')
  @ApiOperation({ summary: 'Obtener categoría por slug' })
  @ApiQuery({ name: 'lang', required: false })
  async findBySlug(
    @Param('slug') slug: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.categoriesService.findBySlug(slug, language);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obtener categoría por ID' })
  @ApiQuery({ name: 'lang', required: false })
  async findById(
    @Param('id') id: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.categoriesService.findById(id, language);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear categoría (admin)' })
  @ApiResponse({ status: 201, description: 'Categoría creada' })
  async create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar categoría (admin)' })
  async update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar categoría (admin)' })
  async remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
