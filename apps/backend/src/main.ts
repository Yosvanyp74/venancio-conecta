import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import { AppModule } from './app.module';
import { APP_NAME } from './common/constants';
import { PrismaExceptionFilter } from './common/filters';
import { CorsIoAdapter } from './common/ws/cors-io.adapter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // Prefijo global de la API
  const apiPrefix = configService.get<string>('API_PREFIX', 'api');
  app.setGlobalPrefix(apiPrefix);

  // Seguridad: headers HTTP
  // cross-origin: las webs (otros puertos/dominios) muestran las imágenes subidas
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  // Archivos subidos (backend/uploads) servidos en /uploads, fuera del prefijo /api
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads/' });

  // Compresión gzip
  app.use(compression());

  // CORS (los mismos orígenes para la API HTTP y para Socket.IO)
  const allowedOrigins: (string | RegExp)[] = [
    configService.get<string>('FRONTEND_URL', 'http://localhost:4201'),
    configService.get<string>('ADMIN_URL', 'http://localhost:4202'),
    configService.get<string>('BUSINESS_URL', 'http://localhost:4203'),
    'http://10.43.101.186',
  ];
  // En desarrollo, el teléfono abre las webs por la IP del Mac.
  if (configService.get<string>('NODE_ENV') !== 'production') {
    allowedOrigins.push(/^http:\/\/(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}:420[1-3]$/);
  }
  app.useWebSocketAdapter(new CorsIoAdapter(app, allowedOrigins));
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language', 'X-City', 'X-Payment-Key'],
  });

  // Registro inexistente → 404, duplicado → 409... en vez de un 500
  app.useGlobalFilters(new PrismaExceptionFilter());

  // Validación global de DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger - Documentación de la API
  if (configService.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(`${APP_NAME} API`)
      .setDescription(`API para la Super App Local - ${APP_NAME}`)
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  // Iniciar servidor
  const port = configService.get<number>('PORT', 4200);
  await app.listen(port);
  logger.log(
    `🚀 ${APP_NAME} API running on http://localhost:${port}/${apiPrefix}`,
  );
  logger.log(`📚 Swagger docs: http://localhost:${port}/docs`);
}

bootstrap();
