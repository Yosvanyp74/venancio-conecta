import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { UploadUrlsInterceptor } from './common/interceptors';
import {
  appConfig,
  databaseConfig,
  jwtConfig,
  redisConfig,
  awsConfig,
  mailConfig,
} from './config';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { MailModule } from './modules/mail/mail.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { ListingsModule } from './modules/listings/listings.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { UtilitiesModule } from './modules/utilities/utilities.module';
import { EventsModule } from './modules/events/events.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { SeoModule } from './modules/seo/seo.module';
import { SearchModule } from './modules/search/search.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AdminModule } from './modules/admin/admin.module';
import { SettingsModule } from './modules/settings/settings.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { MonetizationModule } from './modules/monetization/monetization.module';
import { CitiesModule } from './modules/cities/cities.module';
import { ProductsModule } from './modules/products/products.module';
import { OrdersModule } from './modules/orders/orders.module';
import { CityContextMiddleware } from './common/city/city-context';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    // Configuración global con variables de entorno
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, redisConfig, awsConfig, mailConfig],
      envFilePath: '.env',
    }),

    // Rate limiting global
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL || '60', 10) * 1000,
        limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
      },
    ]),

    // Core modules
    PrismaModule,
    RedisModule,
    MailModule,

    // Feature modules
    AuthModule,
    UsersModule,
    CategoriesModule,
    BusinessesModule,
    ListingsModule,
    JobsModule,
    AlertsModule,
    UtilitiesModule,
    EventsModule,
    CouponsModule,
    ReviewsModule,
    MessagesModule,
    NotificationsModule,
    UploadsModule,
    SearchModule,
    SeoModule,
    ReportsModule,
    AdminModule,
    SettingsModule,
    MonetizationModule,
    PaymentsModule,
    CitiesModule,
    ProductsModule,
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Rate limiting guard global
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // Direcciones de archivos subidos (ruta en la base, URL completa en la respuesta)
    {
      provide: APP_INTERCEPTOR,
      useClass: UploadUrlsInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Ciudad activa (cabecera X-City) disponible en toda la petición
    consumer.apply(CityContextMiddleware).forRoutes('*');
  }
}
