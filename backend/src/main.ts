import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import { AppModule } from './app.module';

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

  // CORS
  app.enableCors({
    origin: [
      configService.get<string>('FRONTEND_URL', 'http://localhost:3000'),
      configService.get<string>('ADMIN_URL', 'http://localhost:3002'),
      configService.get<string>('BUSINESS_URL', 'http://localhost:3003'),
      'http://10.43.101.186',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language', 'X-City'],
  });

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
      .setTitle('Venancio Conecta API')
      .setDescription('API para la Super App Local - Venancio Conecta')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  // Iniciar servidor
  const port = configService.get<number>('PORT', 3001);
  await app.listen(port);
  logger.log(
    `🚀 Venancio Conecta API running on http://localhost:${port}/${apiPrefix}`,
  );
  logger.log(`📚 Swagger docs: http://localhost:${port}/docs`);
}

bootstrap();
