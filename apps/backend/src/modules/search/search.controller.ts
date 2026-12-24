import {
  Controller,
  Get,
  Delete,
  Query,
  UseGuards,
  Headers,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { GlobalSearchDto } from './dto';
import { JwtAuthGuard, ViewerGuard } from '../../common/guards';
import { CurrentUser, Public } from '../../common/decorators';
import { resolveLanguage } from '../../common/utils/language';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Public()
  @UseGuards(ViewerGuard)
  @ApiOperation({ summary: 'Búsqueda global' })
  globalSearch(
    @Query() dto: GlobalSearchDto,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
    @CurrentUser('id') viewerId?: string,
  ) {
    // Sin usuario a propósito: aquí no se guarda el historial de nadie.
    const language = resolveLanguage(lang, acceptLanguage);
    return this.searchService.globalSearch(dto, undefined, language, viewerId);
  }

  @Get('suggestions')
  @Public()
  @ApiOperation({ summary: 'Sugerencias de búsqueda' })
  getSuggestions(
    @Query('q') q: string,
    @Query('lang') lang?: string,
    @Headers('accept-language') acceptLanguage?: string,
    @CurrentUser('id') userId?: string,
  ) {
    const language = resolveLanguage(lang, acceptLanguage);
    return this.searchService.getSuggestions(q, userId, language);
  }

  @Get('trending')
  @Public()
  @ApiOperation({ summary: 'Búsquedas tendencia' })
  getTrending(@Query('limit') limit?: string) {
    return this.searchService.getTrending(limit ? +limit : undefined);
  }

  @Get('recent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Búsquedas recientes del usuario' })
  getRecent(
    @CurrentUser('id') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.searchService.getRecentSearches(userId, limit ? +limit : undefined);
  }

  @Delete('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Limpiar historial de búsqueda' })
  clearHistory(@CurrentUser('id') userId: string) {
    return this.searchService.clearSearchHistory(userId);
  }
}
