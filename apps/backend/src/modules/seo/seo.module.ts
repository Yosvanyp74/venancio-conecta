import { Module } from '@nestjs/common';
import { CitiesModule } from '../cities/cities.module';
import { SeoController } from './seo.controller';
import { SeoService } from './seo.service';

@Module({
  imports: [CitiesModule],
  controllers: [SeoController],
  providers: [SeoService],
})
export class SeoModule {}
