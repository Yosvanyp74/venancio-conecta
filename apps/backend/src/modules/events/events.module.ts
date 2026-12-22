import { Module } from '@nestjs/common';
import { EventsService } from './events.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventsController } from './events.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
