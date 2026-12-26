import { Controller, Get, Header, Param, ParseEnumPipe, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators';
import { PAGE_TYPES, SeoService, type PageType } from './seo.service';

const typePipe = new ParseEnumPipe(Object.fromEntries(PAGE_TYPES.map((t) => [t, t])));

@ApiTags('SEO')
@Controller('seo')
export class SeoController {
  constructor(private readonly seo: SeoService) {}

  // Las pide el servidor de la web, siempre desde la misma dirección: el límite por visitante las cortaría.
  @Get('page/:type/:id')
  @SkipThrottle()
  @Public()
  @ApiOperation({ summary: 'Título, descripción y foto de una página, para buscadores y enlaces compartidos' })
  page(@Param('type', typePipe) type: PageType, @Param('id') id: string) {
    return this.seo.page(type, id);
  }

  @Get('image/:type/:id')
  @Public()
  @Header('Content-Type', 'image/jpeg')
  @Header('Cache-Control', 'public, max-age=86400')
  @ApiOperation({ summary: 'Foto de una página en JPEG de 1200×630' })
  async image(@Param('type', typePipe) type: PageType, @Param('id') id: string) {
    return new StreamableFile(await this.seo.image(type, id), { type: 'image/jpeg' });
  }

  @Get('sitemap')
  @SkipThrottle()
  @Public()
  @ApiOperation({ summary: 'Direcciones públicas de la ciudad para el mapa del sitio' })
  sitemap() {
    return this.seo.sitemap();
  }
}
