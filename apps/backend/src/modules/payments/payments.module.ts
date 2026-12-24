import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { DeliveryService } from './delivery.service';
import { MercadoPagoClient } from './mercadopago.client';
import { PaymentsWatchService } from './payments-watch.service';
import { PaymentsAdminController, PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { SubscriptionsService } from './subscriptions.service';

@Global()
@Module({
  imports: [NotificationsModule],
  // El de administración primero: sus rutas empiezan por `payments/admin`.
  controllers: [PaymentsAdminController, PaymentsController],
  providers: [MercadoPagoClient, DeliveryService, PaymentsService, SubscriptionsService, PaymentsWatchService],
  exports: [SubscriptionsService],
})
export class PaymentsModule {}
