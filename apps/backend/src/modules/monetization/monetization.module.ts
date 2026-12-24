import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdsAdminController, AdsController } from './ads.controller';
import { BannersService } from './banners.service';
import { HighlightsService } from './highlights.service';
import { MonetizationController } from './monetization.controller';
import { MonetizationService } from './monetization.service';
import { PlanWatchService } from './plan-watch.service';

@Global()
@Module({
  imports: [NotificationsModule],
  // El de administración primero: sus rutas empiezan por `ads/admin`.
  controllers: [MonetizationController, AdsAdminController, AdsController],
  providers: [MonetizationService, PlanWatchService, HighlightsService, BannersService],
  exports: [MonetizationService, HighlightsService],
})
export class MonetizationModule {}
