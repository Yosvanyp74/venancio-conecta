# Instrucciones Backend - NestJS API

## 📋 Descripción

Backend completo en NestJS para la Super App Local. API RESTful con WebSockets para chat en tiempo real, autenticación JWT, integración con PostgreSQL/Prisma, Redis para cache, AWS S3 para archivos, y sistema completo de notificaciones.

## 🎯 Tecnologías Principales

- **NestJS** 10+
- **PostgreSQL** 15+ con Prisma ORM
- **Redis** para cache y rate limiting
- **Socket.io** para WebSockets
- **Passport.js** para autenticación
- **AWS SDK** para S3
- **Bull** para job queues
- **class-validator** y **class-transformer** para validación
- **Jest** para testing

## 🏗️ Estructura del Proyecto

```
backend/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   ├── roles.guard.ts
│   │   │   └── throttle.guard.ts
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts
│   │   │   ├── roles.decorator.ts
│   │   │   └── public.decorator.ts
│   │   ├── interceptors/
│   │   │   ├── transform.interceptor.ts
│   │   │   ├── logging.interceptor.ts
│   │   │   └── timeout.interceptor.ts
│   │   ├── filters/
│   │   │   ├── http-exception.filter.ts
│   │   │   └── prisma-exception.filter.ts
│   │   ├── pipes/
│   │   │   └── validation.pipe.ts
│   │   ├── interfaces/
│   │   └── constants/
│   ├── config/
│   │   ├── database.config.ts
│   │   ├── jwt.config.ts
│   │   ├── redis.config.ts
│   │   ├── aws.config.ts
│   │   └── app.config.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── businesses/
│   │   ├── categories/
│   │   ├── listings/
│   │   ├── jobs/
│   │   ├── events/
│   │   ├── coupons/
│   │   ├── reviews/
│   │   ├── messages/
│   │   ├── notifications/
│   │   ├── payments/
│   │   ├── uploads/
│   │   ├── search/
│   │   ├── reports/
│   │   └── admin/
│   ├── prisma/
│   │   ├── prisma.service.ts
│   │   └── prisma.module.ts
│   ├── redis/
│   │   ├── redis.service.ts
│   │   └── redis.module.ts
│   └── queue/
│       ├── queue.service.ts
│       └── processors/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── test/
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── tsconfig.json
├── nest-cli.json
└── package.json
```

## 🚀 Instalación y Configuración

### 1. Inicializar Proyecto

```bash
# Crear proyecto NestJS
npm i -g @nestjs/cli
nest new backend
cd backend

# Instalar dependencias principales
npm install @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt passport-local bcrypt
npm install @prisma/client prisma
npm install @nestjs/websockets @nestjs/platform-socket.io socket.io
npm install redis ioredis
npm install @nestjs/bull bull
npm install aws-sdk multer multer-s3
npm install class-validator class-transformer
npm install @nestjs/throttler

# Dependencias de desarrollo
npm install -D @types/bcrypt @types/passport-jwt @types/passport-local @types/multer @types/multer-s3
```

### 2. Configurar Prisma

```bash
npx prisma init

# Copiar el schema.prisma generado anteriormente
# Ejecutar migraciones
npx prisma migrate dev --name init

# Generar cliente
npx prisma generate

# Seed inicial (opcional)
npx prisma db seed
```

### 3. Variables de Entorno

Crear `.env` basado en `.env.example`:

```env
# Application
NODE_ENV=development
PORT=3001
API_PREFIX=api
FRONTEND_URL=http://localhost:3000
ADMIN_URL=http://localhost:3002

# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/superapp_db?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_REFRESH_EXPIRES_IN=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# AWS S3
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=superapp-uploads
AWS_S3_PUBLIC_URL=https://your-bucket.s3.amazonaws.com

# Email (SendGrid/Resend)
EMAIL_FROM=noreply@superapp.com
SENDGRID_API_KEY=your-sendgrid-key

# SMS (Twilio)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Firebase (Push Notifications)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-client-email
FIREBASE_PRIVATE_KEY=your-private-key

# Payment Gateways
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
MERCADOPAGO_ACCESS_TOKEN=your-access-token

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=100

# File Upload Limits
MAX_FILE_SIZE=5242880  # 5MB
MAX_FILES_PER_UPLOAD=10
```

## 📦 Módulos Principales

### 1. Módulo de Autenticación (auth/)

**Archivos requeridos:**
- `auth.module.ts` - Configuración del módulo
- `auth.controller.ts` - Endpoints de autenticación
- `auth.service.ts` - Lógica de negocio
- `strategies/jwt.strategy.ts` - Estrategia JWT
- `strategies/local.strategy.ts` - Estrategia local
- `dto/register.dto.ts` - DTO de registro
- `dto/login.dto.ts` - DTO de login
- `dto/refresh-token.dto.ts` - DTO de refresh

**Endpoints:**
```typescript
POST   /auth/register           - Registro de usuario
POST   /auth/login              - Login
POST   /auth/refresh            - Refresh token
POST   /auth/forgot-password    - Solicitar recuperación
POST   /auth/reset-password     - Resetear contraseña
POST   /auth/verify-email       - Verificar email
POST   /auth/resend-verification - Reenviar verificación
POST   /auth/verify-phone       - Verificar teléfono (OTP)
GET    /auth/me                 - Usuario actual
```

**Lógica importante:**
- Hash de contraseñas con bcrypt (10 rounds)
- Generación de JWT con payload: {sub: userId, email, role}
- Refresh tokens guardados en Redis con TTL
- Verificación de email con token temporal (6 horas)
- Verificación de teléfono con código OTP (10 minutos)
- Rate limiting en endpoints sensibles

### 2. Módulo de Usuarios (users/)

**Archivos requeridos:**
- `users.module.ts`
- `users.controller.ts`
- `users.service.ts`
- `dto/create-user.dto.ts`
- `dto/update-user.dto.ts`
- `dto/update-profile.dto.ts`
- `dto/change-password.dto.ts`

**Endpoints:**
```typescript
GET    /users                   - Listar usuarios (admin)
GET    /users/:id               - Obtener usuario
GET    /users/profile/me        - Perfil propio
PATCH  /users/profile           - Actualizar perfil
PATCH  /users/avatar            - Cambiar avatar
PATCH  /users/password          - Cambiar contraseña
DELETE /users/account           - Eliminar cuenta (soft delete)
GET    /users/:id/listings      - Listings del usuario
GET    /users/:id/reviews       - Reviews del usuario
```

**Lógica importante:**
- Soft delete de usuarios (deletedAt)
- Validación de email único
- Actualización de estadísticas (totalListings, averageRating)
- Cálculo de rating promedio basado en reviews

### 3. Módulo de Negocios (businesses/)

**Archivos requeridos:**
- `businesses.module.ts`
- `businesses.controller.ts`
- `businesses.service.ts`
- `dto/create-business.dto.ts`
- `dto/update-business.dto.ts`
- `dto/verify-business.dto.ts`

**Endpoints:**
```typescript
POST   /businesses              - Crear negocio
GET    /businesses              - Listar negocios (con filtros)
GET    /businesses/:id          - Detalle de negocio
PATCH  /businesses/:id          - Actualizar negocio
DELETE /businesses/:id          - Eliminar negocio
POST   /businesses/:id/images   - Agregar imágenes
DELETE /businesses/:id/images/:imageId - Eliminar imagen
GET    /businesses/:id/listings - Listings del negocio
GET    /businesses/:id/events   - Eventos del negocio
GET    /businesses/:id/coupons  - Cupones del negocio
POST   /businesses/:id/follow   - Seguir negocio
DELETE /businesses/:id/follow   - Dejar de seguir
GET    /businesses/:id/stats    - Estadísticas (owner/admin)
```

**Lógica importante:**
- Un usuario solo puede tener un negocio
- Estado PENDING por defecto, requiere verificación
- Validar documentos de verificación
- Geolocalización con coordenadas lat/lng
- Sistema de planes (FREE, BASIC, PREMIUM, ENTERPRISE)
- Featured businesses con orden y expiración
- Incrementar views al visualizar
- Calcular followers count

### 4. Módulo de Listings (listings/)

**Archivos requeridos:**
- `listings.module.ts`
- `listings.controller.ts`
- `listings.service.ts`
- `dto/create-listing.dto.ts`
- `dto/update-listing.dto.ts`
- `dto/search-listings.dto.ts`

**Endpoints:**
```typescript
POST   /listings                - Crear publicación
GET    /listings                - Listar con filtros/búsqueda
GET    /listings/featured       - Destacados
GET    /listings/:id            - Detalle
PATCH  /listings/:id            - Actualizar
DELETE /listings/:id            - Eliminar
POST   /listings/:id/images     - Agregar imágenes
DELETE /listings/:id/images/:imageId - Eliminar imagen
POST   /listings/:id/favorite   - Marcar favorito
DELETE /listings/:id/favorite   - Quitar favorito
POST   /listings/:id/report     - Reportar
PATCH  /listings/:id/status     - Cambiar estado (sold, inactive)
POST   /listings/:id/boost      - Boost (pago)
```

**Filtros de búsqueda:**
- query (texto libre)
- categoryId
- minPrice / maxPrice
- type (PRODUCT, SERVICE, VEHICLE, PROPERTY, JOB)
- location (city)
- isNegotiable
- condition
- sortBy (price, createdAt, views, featured)
- sortOrder (asc, desc)
- page / limit

**Lógica importante:**
- Publicaciones requieren verificación de teléfono
- Featured y boosted con fechas de expiración
- Full-text search en title y description (PostgreSQL)
- Búsqueda por geolocalización con radio
- Incrementar views (sin duplicar por usuario)
- Solo owner o admin puede editar/eliminar
- Auto-invalidar cache al crear/actualizar

### 5. Módulo de Mensajes (messages/)

**Archivos requeridos:**
- `messages.module.ts`
- `messages.gateway.ts` - WebSocket gateway
- `messages.service.ts`
- `messages.controller.ts`
- `dto/send-message.dto.ts`

**WebSocket Events:**
```typescript
// Cliente → Servidor
sendMessage    {receiverId, content, type, listingId?, mediaUrl?}
markAsRead     {messageId}
typing         {receiverId}

// Servidor → Cliente
newMessage     {message}
messageRead    {messageId}
userTyping     {senderId}
```

**REST Endpoints:**
```typescript
GET    /messages/conversations  - Lista de conversaciones
GET    /messages/conversation/:userId - Mensajes con usuario
POST   /messages                - Enviar mensaje (alternativa REST)
PATCH  /messages/:id/read       - Marcar como leído
DELETE /messages/:id            - Eliminar mensaje
```

**Lógica importante:**
- Autenticación JWT en WebSocket (handshake)
- Mantener Map de userId → socketId
- Entregar mensaje solo si receptor está conectado
- Guardar siempre en DB (respaldo)
- Crear notificación para receptor offline
- Soft delete (deletedFor array)
- Paginación en historial de chat

### 6. Módulo de Notificaciones (notifications/)

**Archivos requeridos:**
- `notifications.module.ts`
- `notifications.service.ts`
- `notifications.controller.ts`
- `notifications.gateway.ts` - WebSocket para push
- `dto/create-notification.dto.ts`

**Endpoints:**
```typescript
GET    /notifications           - Listar notificaciones
GET    /notifications/unread    - No leídas
PATCH  /notifications/:id/read  - Marcar como leída
PATCH  /notifications/read-all  - Marcar todas
DELETE /notifications/:id       - Eliminar
```

**Tipos de notificación:**
- NEW_MESSAGE
- LISTING_UPDATE
- LISTING_SOLD
- NEW_REVIEW
- NEW_FOLLOWER
- EVENT_REMINDER
- JOB_APPLICATION
- COUPON_AVAILABLE
- SYSTEM_ANNOUNCEMENT

**Lógica importante:**
- Crear notificación en DB
- Si usuario online: enviar por WebSocket
- Si push habilitado: enviar FCM notification
- Si email habilitado: encolar email
- Incluir deep link en actionUrl

### 7. Módulo de Uploads (uploads/)

**Archivos requeridos:**
- `uploads.module.ts`
- `uploads.service.ts`
- `uploads.controller.ts`

**Endpoints:**
```typescript
POST   /uploads/image           - Subir imagen
POST   /uploads/images          - Subir múltiples
POST   /uploads/document        - Subir documento
DELETE /uploads                 - Eliminar archivo
```

**Lógica importante:**
- Validar tipo MIME
- Validar tamaño (MAX_FILE_SIZE)
- Redimensionar imágenes con Sharp
- Generar thumbnail (300x300)
- Subir a S3 con ACL public-read
- Retornar URL pública
- Guardar metadata en DB si es necesario
- Eliminar archivo anterior al reemplazar

### 8. Módulo de Búsqueda (search/)

**Archivos requeridos:**
- `search.module.ts`
- `search.service.ts`
- `search.controller.ts`

**Endpoints:**
```typescript
GET    /search                  - Búsqueda global
GET    /search/listings         - Búsqueda en listings
GET    /search/businesses       - Búsqueda en negocios
GET    /search/events           - Búsqueda en eventos
GET    /search/suggestions      - Autocompletado
GET    /search/trending         - Búsquedas populares
```

**Lógica importante:**
- PostgreSQL full-text search (configurar índices GIN)
- Guardar búsquedas en SearchHistory
- Cache de búsquedas populares (1 hora)
- Autocompletado basado en historial
- Ranking por relevancia + fecha + popularidad
- Soporte de filtros avanzados
- Geolocalización con PostGIS (opcional)

### 9. Módulo de Reviews (reviews/)

**Archivos requeridos:**
- `reviews.module.ts`
- `reviews.service.ts`
- `reviews.controller.ts`
- `dto/create-review.dto.ts`

**Endpoints:**
```typescript
POST   /reviews                 - Crear review
GET    /reviews/user/:id        - Reviews de usuario
GET    /reviews/business/:id    - Reviews de negocio
PATCH  /reviews/:id             - Actualizar review (owner)
DELETE /reviews/:id             - Eliminar review (owner/admin)
POST   /reviews/:id/response    - Responder review (business)
POST   /reviews/:id/helpful     - Marcar como útil
```

**Lógica importante:**
- Validar que sea una transacción verificada (opcional)
- Un usuario puede dar una review por negocio/usuario
- Recalcular average rating del target
- Notificar al target
- Permitir respuesta solo del business owner
- Imágenes opcionales (máx 5)

### 10. Módulo de Admin (admin/)

**Archivos requeridos:**
- `admin.module.ts`
- `admin.controller.ts`
- `admin.service.ts`

**Endpoints:**
```typescript
GET    /admin/stats             - Dashboard stats
GET    /admin/users             - Gestión de usuarios
PATCH  /admin/users/:id/status  - Cambiar status (suspend/ban)
GET    /admin/listings/pending  - Listings pendientes
PATCH  /admin/listings/:id/approve - Aprobar
PATCH  /admin/listings/:id/reject - Rechazar
GET    /admin/businesses/pending - Negocios pendientes
PATCH  /admin/businesses/:id/verify - Verificar negocio
GET    /admin/reports           - Ver reportes
PATCH  /admin/reports/:id/resolve - Resolver reporte
POST   /admin/banners           - Crear banner
GET    /admin/analytics         - Analytics completo
POST   /admin/config            - Actualizar config sistema
```

**Guard requerido:** RolesGuard para ADMIN/MODERATOR

## 🔐 Guards y Middleware

### JWT Auth Guard

```typescript
// Usar en todos los endpoints protegidos
@UseGuards(JwtAuthGuard)
```

### Roles Guard

```typescript
// Restringir por rol
@Roles(UserRole.ADMIN, UserRole.MODERATOR)
@UseGuards(JwtAuthGuard, RolesGuard)
```

### Throttle Guard

```typescript
// Rate limiting
@Throttle(5, 60) // 5 requests por minuto
```

### Public Decorator

```typescript
// Marcar endpoints públicos
@Public()
```

## 🎯 Validación de DTOs

Usar class-validator en todos los DTOs:

```typescript
import { IsString, IsEmail, MinLength, IsOptional } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsString()
  @IsOptional()
  phone?: string;
}
```

## 📊 Cache con Redis

### Estrategia de Cache

```typescript
// Cachear listados populares (5 minutos)
await redisService.set('listings:featured', data, 300);

// Cachear categorías (1 hora)
await redisService.set('categories:all', data, 3600);

// Invalidar cache
await redisService.del('listings:featured');
await redisService.delPattern('listings:*'); // Todas las keys con prefijo
```

### Keys recomendadas:
- `listings:featured` - Listings destacados
- `listings:category:{id}` - Listings por categoría
- `businesses:featured` - Negocios destacados
- `categories:all` - Todas las categorías
- `search:{query}` - Resultados de búsqueda
- `user:{id}:profile` - Perfil de usuario

## 🔄 Job Queues con Bull

### Tipos de Jobs

1. **Email Queue:**
   - Enviar email de bienvenida
   - Email de verificación
   - Email de recuperación
   - Notificaciones por email

2. **Notification Queue:**
   - Enviar push notifications
   - Notificaciones en lote

3. **Analytics Queue:**
   - Procesar estadísticas
   - Generar reportes

4. **Cleanup Queue:**
   - Eliminar listings expirados
   - Limpiar notificaciones antiguas
   - Remover archivos huérfanos en S3

### Implementación:

```typescript
// Encolar job
await this.emailQueue.add('send-welcome', { userId, email });

// Processor
@Process('send-welcome')
async sendWelcome(job: Job<{ userId: string; email: string }>) {
  // Enviar email
}
```

## 🧪 Testing

### Unit Tests

Crear tests para cada servicio:

```typescript
describe('ListingsService', () => {
  it('should create a listing', async () => {
    // Test
  });
  
  it('should fail if user not verified', async () => {
    // Test
  });
});
```

### Integration Tests

Testear endpoints completos:

```typescript
describe('POST /listings', () => {
  it('should create listing when authenticated', () => {
    return request(app.getHttpServer())
      .post('/listings')
      .set('Authorization', `Bearer ${token}`)
      .send(createListingDto)
      .expect(201);
  });
});
```

### Coverage objetivo: >80%

## 🚀 Optimizaciones

### 1. Database
- Crear índices en campos frecuentemente consultados
- Usar select específicos (no traer todo)
- Evitar N+1 queries (usar include de Prisma)
- Paginación siempre (cursor-based preferido)

### 2. Performance
- Cache con Redis estratégicamente
- Compression middleware (gzip)
- Lazy loading de relaciones
- Batch operations cuando sea posible

### 3. Seguridad
- Rate limiting en todos los endpoints
- Helmet.js para headers
- CORS configurado correctamente
- Validación y sanitización de inputs
- Prepared statements (Prisma lo hace)

## 📝 Logging

Usar Winston o built-in logger de NestJS:

```typescript
logger.log('User created', { userId });
logger.error('Failed to create listing', error);
logger.warn('Cache miss', { key });
```

## 🐳 Docker

Crear `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3001
CMD ["npm", "run", "start:prod"]
```

## 🔄 Webhooks

Implementar webhooks para pagos (Stripe/MercadoPago):

```typescript
@Post('webhooks/stripe')
async handleStripeWebhook(@Req() req, @Headers('stripe-signature') signature) {
  // Verificar firma
  // Procesar evento
}
```

## 📊 Métricas

Exponer endpoint de health:

```typescript
@Get('health')
healthCheck() {
  return {
    status: 'ok',
    database: 'connected',
    redis: 'connected',
    timestamp: new Date().toISOString(),
  };
}
```

## ⚠️ Manejo de Errores

Usar filtros de excepción:

```typescript
throw new NotFoundException('Listing not found');
throw new ForbiddenException('You do not own this listing');
throw new BadRequestException('Invalid input');
```

## 🔑 Puntos Críticos

1. **NUNCA** exponer contraseñas en responses
2. **SIEMPRE** validar ownership antes de modificar
3. **SIEMPRE** usar transacciones para operaciones críticas
4. **INVALIDAR** cache después de modificaciones
5. **VERIFICAR** permisos en cada endpoint
6. **SANITIZAR** todos los inputs de usuario
7. **RATE LIMIT** endpoints sensibles (auth, search)

---

**Siguiente paso:** Una vez implementado el backend, crear el cliente web con Next.js