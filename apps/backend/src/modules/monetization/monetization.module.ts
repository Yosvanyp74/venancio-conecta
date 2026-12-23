import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { MonetizationController } from './monetization.controller';
import { MonetizationService } from './monetization.service';
import { PlanWatchService } from './plan-watch.service';

@Global()
@Module({
  imports: [NotificationsModule],
  controllers: [MonetizationController],
  providers: [MonetizationService, PlanWatchService],
  exports: [MonetizationService],
})
export class MonetizationModule {}
