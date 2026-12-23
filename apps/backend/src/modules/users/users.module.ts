import { Module } from '@nestjs/common';
import { BusinessesModule } from '../businesses/businesses.module';
import { OrdersModule } from '../orders/orders.module';
import { AccountDeletionService } from './account-deletion.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [BusinessesModule, OrdersModule],
  controllers: [UsersController],
  providers: [UsersService, AccountDeletionService],
  exports: [UsersService],
})
export class UsersModule {}
