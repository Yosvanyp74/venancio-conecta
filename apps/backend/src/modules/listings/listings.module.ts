import { Module } from '@nestjs/common';
import { AlertsModule } from '../alerts/alerts.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ListingExpiryService } from './listing-expiry.service';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';

@Module({
  imports: [NotificationsModule, AlertsModule],
  controllers: [ListingsController],
  providers: [ListingsService, ListingExpiryService],
  exports: [ListingsService],
})
export class ListingsModule {}
