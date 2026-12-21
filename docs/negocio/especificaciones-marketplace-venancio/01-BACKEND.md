# 01 — Backend (NestJS + Prisma + PostgreSQL)

> Contexto: API central do Venancio Conecta. Todos os outros apps (web, admin, dashboard, mobile) consomem esta API.
> Leia `00-PROJECT-OVERVIEW.md` antes deste arquivo.

---

## Stack do Backend

```
Framework:    NestJS 10+
ORM:          Prisma 5+
Banco:        PostgreSQL 15+
Cache:        Redis 7+ (ioredis)
Auth:         JWT (access 15min + refresh 7d) com Passport
WebSockets:   Socket.io via @nestjs/platform-socket.io
Validação:    class-validator + class-transformer + Zod
Documentação: Swagger (@nestjs/swagger)
Email:        Nodemailer
Storage:      AWS SDK v3 (S3/R2)
Pagamentos:   MercadoPago SDK Node
Push:         Firebase Admin SDK
Testes:       Jest + Supertest
```

---

## Estrutura de Pastas

```
apps/backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── jwt.config.ts
│   │   ├── redis.config.ts
│   │   ├── storage.config.ts
│   │   └── swagger.config.ts
│   ├── common/
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts
│   │   │   ├── roles.decorator.ts
│   │   │   └── public.decorator.ts
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   ├── roles.guard.ts
│   │   │   └── ws-jwt.guard.ts
│   │   ├── interceptors/
│   │   │   ├── transform.interceptor.ts
│   │   │   └── logging.interceptor.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── pipes/
│   │   │   └── zod-validation.pipe.ts
│   │   └── utils/
│   │       ├── pagination.ts
│   │       └── slug.ts
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   └── modules/
│       ├── auth/
│       ├── users/
│       ├── cities/
│       ├── businesses/
│       ├── categories/
│       ├── products/
│       ├── orders/
│       ├── listings/        ← classificados
│       ├── jobs/
│       ├── applications/
│       ├── ads/
│       ├── notifications/
│       ├── payments/
│       ├── storage/
│       ├── analytics/
│       └── websockets/
├── test/
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── nest-cli.json
```

---

## Variáveis de Ambiente (.env)

```env
# App
NODE_ENV=development
PORT=3000
API_PREFIX=api
FRONTEND_URL=http://localhost:3001
ADMIN_URL=http://localhost:3002
DASHBOARD_URL=http://localhost:3003

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/venancio_conecta

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars
JWT_REFRESH_EXPIRES_IN=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Storage (AWS S3 ou Cloudflare R2)
STORAGE_PROVIDER=r2
STORAGE_ENDPOINT=https://your-account.r2.cloudflarestorage.com
STORAGE_ACCESS_KEY=your-access-key
STORAGE_SECRET_KEY=your-secret-key
STORAGE_BUCKET=venancio-conecta
STORAGE_PUBLIC_URL=https://cdn.venancioconecta.com.br

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@venancioconecta.com.br
SMTP_PASSWORD=your-app-password
EMAIL_FROM=Venancio Conecta <noreply@venancioconecta.com.br>

# MercadoPago
MP_ACCESS_TOKEN=your-mercadopago-access-token
MP_WEBHOOK_SECRET=your-webhook-secret

# Firebase (Push Notifications)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email

# SulGo (Logística — API externa)
SULGO_API_URL=https://api.sulgo.com.br
SULGO_API_KEY=your-sulgo-api-key
```

---

## Módulos a Implementar

### `auth` — Autenticação e Autorização

**Responsabilidades:**
- Registro e login de usuários
- Login de comerciantes (fluxo separado)
- JWT access + refresh token
- Recuperação de senha por email
- Verificação de email

**Endpoints:**
```
POST   /api/auth/register              → criar conta cidadão
POST   /api/auth/login                 → login (email + senha)
POST   /api/auth/refresh               → renovar access token
POST   /api/auth/logout                → invalidar refresh token
POST   /api/auth/forgot-password       → enviar email de recuperação
POST   /api/auth/reset-password        → definir nova senha
POST   /api/auth/verify-email          → verificar email com token
GET    /api/auth/me                    → perfil do usuário logado

POST   /api/auth/business/login        → login do comerciante
POST   /api/auth/admin/login           → login do admin
```

**Estratégias Passport:**
```typescript
// jwt.strategy.ts — valida access token
// jwt-refresh.strategy.ts — valida refresh token
// local.strategy.ts — valida email + senha
```

**Guards:**
```typescript
// JwtAuthGuard — requer token válido
// RolesGuard — verifica roles do usuário
// @Public() — marca rota como pública (sem auth)
```

---

### `users` — Usuários / Cidadãos

**Endpoints:**
```
GET    /api/users/me                   → perfil completo
PATCH  /api/users/me                   → atualizar perfil
PATCH  /api/users/me/password          → alterar senha
POST   /api/users/me/avatar            → upload de avatar
DELETE /api/users/me                   → deletar conta (LGPD)
GET    /api/users/me/orders            → histórico de pedidos
GET    /api/users/me/favorites         → favoritos (empresas)
POST   /api/users/me/favorites/:businessId  → favoritar empresa
DELETE /api/users/me/favorites/:businessId  → desfavoritar
GET    /api/users/me/applications      → minhas candidaturas

# Admin only:
GET    /api/users                      → listar usuários
GET    /api/users/:id                  → ver usuário
PATCH  /api/users/:id/status           → ativar/suspender
```

---

### `cities` — Cidades (Multi-Tenant)

**Endpoints:**
```
GET    /api/cities                     → listar cidades ativas
GET    /api/cities/:slug               → dados de uma cidade
GET    /api/cities/:slug/stats         → estatísticas públicas

# Admin only:
POST   /api/cities                     → criar cidade
PATCH  /api/cities/:id                 → editar cidade
PATCH  /api/cities/:id/settings        → configurações (logo, cores, domínio)
DELETE /api/cities/:id                 → desativar cidade
```

**Modelo:**
```typescript
// Toda query com dados da cidade deve incluir cityId no where
// O cityId vem do subdomínio ou header X-City-Slug
// Middleware: CityContextMiddleware resolve o slug para o id
```

---

### `businesses` — Empresas e Comerciantes

**Endpoints:**
```
# Público:
GET    /api/cities/:citySlug/businesses          → listar empresas
GET    /api/cities/:citySlug/businesses/:slug    → perfil da empresa
GET    /api/cities/:citySlug/businesses/featured → empresas em destaque
GET    /api/cities/:citySlug/businesses/search   → busca com filtros

# Autenticado:
POST   /api/businesses/:id/reviews              → avaliar empresa
GET    /api/businesses/:id/reviews              → ver avaliações

# Business owner / staff:
GET    /api/businesses/mine                     → meu negócio
PATCH  /api/businesses/mine                     → editar perfil
POST   /api/businesses/mine/logo                → upload logo
POST   /api/businesses/mine/photos              → upload fotos
DELETE /api/businesses/mine/photos/:photoId     → deletar foto
PATCH  /api/businesses/mine/hours               → horários
POST   /api/businesses/mine/promotions          → criar promoção
PATCH  /api/businesses/mine/promotions/:id      → editar promoção
DELETE /api/businesses/mine/promotions/:id      → remover promoção
GET    /api/businesses/mine/stats               → estatísticas (views, clicks, orders)

# Admin only:
POST   /api/businesses                          → criar empresa
PATCH  /api/businesses/:id/status               → ativar/suspender
PATCH  /api/businesses/:id/plan                 → alterar plano
```

**Query Filters (GET /businesses):**
```
?category=padaria
?search=farmacia central
?featured=true
?hasDelivery=true
?lat=-29.3&lng=-52.3&radius=5  → busca por proximidade
?page=1&limit=20
?sort=name|rating|distance
```

---

### `categories` — Categorias

**Endpoints:**
```
GET    /api/categories                 → todas as categorias
GET    /api/categories/:slug           → categoria específica
GET    /api/categories/:slug/businesses → empresas da categoria

# Admin only:
POST   /api/categories
PATCH  /api/categories/:id
DELETE /api/categories/:id
POST   /api/categories/:id/icon       → upload ícone SVG/PNG
```

---

### `products` — Catálogo de Produtos

**Endpoints:**
```
# Público:
GET    /api/businesses/:businessId/products        → catálogo público
GET    /api/businesses/:businessId/products/:id    → produto específico

# Business owner:
POST   /api/businesses/mine/products               → criar produto
PATCH  /api/businesses/mine/products/:id           → editar
DELETE /api/businesses/mine/products/:id           → remover
POST   /api/businesses/mine/products/:id/image     → upload imagem
PATCH  /api/businesses/mine/products/:id/stock     → atualizar estoque
POST   /api/businesses/mine/products/import        → importar CSV
GET    /api/businesses/mine/products/export        → exportar CSV
```

---

### `orders` — Pedidos Online

**Endpoints:**
```
# Cliente:
POST   /api/orders                     → criar pedido
GET    /api/orders/:id                 → acompanhar pedido
POST   /api/orders/:id/cancel          → cancelar pedido

# Business owner / staff:
GET    /api/businesses/mine/orders     → listar pedidos recebidos
GET    /api/businesses/mine/orders/:id → detalhe do pedido
PATCH  /api/businesses/mine/orders/:id/status  → atualizar status
POST   /api/businesses/mine/orders/:id/ready   → marcar como pronto
```

**Estados do Pedido:**
```
PENDING → CONFIRMED → PREPARING → READY_FOR_PICKUP / OUT_FOR_DELIVERY → DELIVERED
                                                                        ↓
                                                                     CANCELLED
```

**Eventos WebSocket:**
```
order:new         → novo pedido (para o comerciante)
order:status      → mudança de status (para o cliente)
order:ready       → pedido pronto (para o cliente)
```

---

### `listings` — Classificados

**Endpoints:**
```
# Público:
GET    /api/cities/:citySlug/listings          → listar classificados
GET    /api/cities/:citySlug/listings/:id      → anúncio específico
GET    /api/cities/:citySlug/listings/search   → busca com filtros

# Autenticado:
POST   /api/listings                           → publicar anúncio
PATCH  /api/listings/:id                       → editar anúncio
DELETE /api/listings/:id                       → remover anúncio
POST   /api/listings/:id/photos                → adicionar fotos
PATCH  /api/listings/:id/renew                 → renovar anúncio (estender validade)
GET    /api/listings/mine                      → meus anúncios

# Admin:
PATCH  /api/listings/:id/status                → aprovar/reprovar
```

**Query Filters:**
```
?category=veiculos
?subcategory=carros
?minPrice=10000&maxPrice=50000
?search=honda civic
?city=venancio-aires
?sort=newest|price-asc|price-desc
```

---

### `jobs` — Vagas de Emprego

**Endpoints:**
```
# Público:
GET    /api/cities/:citySlug/jobs              → listar vagas
GET    /api/cities/:citySlug/jobs/:id          → vaga específica

# Business owner:
POST   /api/businesses/mine/jobs               → publicar vaga
PATCH  /api/businesses/mine/jobs/:id           → editar vaga
DELETE /api/businesses/mine/jobs/:id           → encerrar vaga
GET    /api/businesses/mine/jobs/:id/applications → candidaturas recebidas
PATCH  /api/businesses/mine/jobs/:id/applications/:appId → atualizar status da candidatura

# Usuário autenticado:
POST   /api/jobs/:id/apply                     → candidatar-se
GET    /api/applications/mine                  → minhas candidaturas
```

---

### `ads` — Publicidade / Anúncios Pagos

**Endpoints:**
```
# Público:
GET    /api/cities/:citySlug/ads               → anúncios ativos (por slot)

# Business owner:
POST   /api/ads                                → contratar anúncio
GET    /api/ads/mine                           → meus anúncios
GET    /api/ads/mine/:id/stats                 → cliques e impressões

# Admin:
GET    /api/ads                                → todos os anúncios
PATCH  /api/ads/:id/status                     → aprovar/rejeitar
```

---

### `notifications` — Notificações

**Endpoints:**
```
GET    /api/notifications              → listar notificações
PATCH  /api/notifications/:id/read    → marcar como lida
PATCH  /api/notifications/read-all    → marcar todas como lidas
GET    /api/notifications/unread-count → contador de não lidas
PATCH  /api/notifications/preferences → preferências de notificação
```

**Tipos de Notificação:**
```typescript
enum NotificationType {
  ORDER_NEW           // novo pedido para o comerciante
  ORDER_STATUS        // mudança de status para o cliente
  JOB_APPLICATION     // nova candidatura para o comerciante
  APPLICATION_STATUS  // resposta da candidatura para o usuário
  LISTING_EXPIRED     // classificado prestes a expirar
  PROMOTION           // promoção de loja favorita
  SYSTEM              // avisos da plataforma
}
```

---

### `payments` — Pagamentos

**Endpoints:**
```
POST   /api/payments/process           → processar pagamento de pedido
POST   /api/payments/pix/qr           → gerar QR Code PIX
POST   /api/webhooks/mercadopago       → webhook de confirmação
GET    /api/payments/:orderId          → status do pagamento

# Planos de comerciante:
POST   /api/subscriptions              → assinar plano
DELETE /api/subscriptions              → cancelar plano
GET    /api/subscriptions/mine         → minha assinatura
POST   /api/webhooks/subscription      → webhook de renovação
```

---

### `analytics` — Métricas e Relatórios

**Endpoints:**
```
# Business owner (métricas do próprio negócio):
GET    /api/analytics/business/overview    → resumo geral
GET    /api/analytics/business/views       → visualizações por período
GET    /api/analytics/business/orders      → pedidos por período
GET    /api/analytics/business/revenue     → receita por período
GET    /api/analytics/business/products    → produtos mais vendidos

# Admin (métricas da plataforma):
GET    /api/analytics/platform/overview
GET    /api/analytics/platform/cities
GET    /api/analytics/platform/revenue
GET    /api/analytics/platform/businesses
```

---

### `storage` — Upload de Arquivos

**Estratégia:**
- Upload direto do cliente via presigned URL (S3/R2)
- Backend gera a URL assinada, cliente faz upload direto
- Backend registra a URL após confirmação do cliente

**Endpoints:**
```
POST   /api/storage/presigned-url      → gerar URL para upload direto
DELETE /api/storage/file               → remover arquivo por key
```

---

### `websockets` — Gateway em Tempo Real

```typescript
// Namespace: /ws
// Eventos emitidos pelo servidor:
// → 'notification:new'   : { notification }
// → 'order:new'          : { order }         (para comerciante)
// → 'order:status'       : { orderId, status } (para cliente)

// Eventos recebidos do cliente:
// ← 'subscribe:business' : { businessId }   (comerciante se registra para receber pedidos)
// ← 'subscribe:order'    : { orderId }       (cliente monitora pedido)
```

---

## Código Base — Exemplos Essenciais

### `prisma.service.ts`
```typescript
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }
}
```

### `transform.interceptor.ts`
```typescript
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, { data: T }> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<{ data: T }> {
    return next.handle().pipe(map(data => ({ data })));
  }
}
```

### `http-exception.filter.ts`
```typescript
import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse() as any;

    response.status(status).json({
      error: exceptionResponse.error || 'Error',
      message: exceptionResponse.message || exception.message,
      statusCode: status,
    });
  }
}
```

### `pagination.ts`
```typescript
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function paginate(query: PaginationQuery) {
  const page = Number(query.page) || 1;
  const limit = Math.min(Number(query.limit) || 20, 100);
  const skip = (page - 1) * limit;
  return { skip, take: limit, page, limit };
}

export function buildPaginatedResult<T>(
  data: T[], total: number, page: number, limit: number
): PaginatedResult<T> {
  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}
```

### `jwt.strategy.ts`
```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: string; email: string; role: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException();
    return user;
  }
}
```

---

## Padrão de Módulo NestJS

Cada módulo segue a estrutura:

```
modules/businesses/
  ├── businesses.module.ts
  ├── businesses.controller.ts
  ├── businesses.service.ts
  ├── dto/
  │   ├── create-business.dto.ts
  │   ├── update-business.dto.ts
  │   ├── query-business.dto.ts
  │   └── business-response.dto.ts
  └── entities/
      └── business.entity.ts
```

---

## Configuração do `main.ts`

```typescript
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.enableCors({ origin: [process.env.FRONTEND_URL, process.env.ADMIN_URL, process.env.DASHBOARD_URL], credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Venancio Conecta API')
    .setDescription('API da plataforma de economia local')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
```

---

## Ordem de Implementação

### Sprint 1 (Semanas 1–2): Fundação
1. Setup do projeto NestJS no monorepo
2. Configurar Prisma + PostgreSQL (ver `06-SCHEMA.md`)
3. Módulo Prisma global
4. Módulo Auth completo (registro, login, JWT, refresh)
5. Módulo Users (perfil, avatar)
6. Configurar Swagger

### Sprint 2 (Semanas 3–4): Core de Conteúdo
1. Módulo Cities (multi-tenant middleware)
2. Módulo Categories
3. Módulo Businesses (CRUD completo + busca)
4. Upload de imagens (Storage module + S3/R2)

### Sprint 3 (Semanas 5–6): Features MVP
1. Módulo Listings (classificados)
2. Módulo Jobs + Applications
3. Módulo Notifications (banco + email)
4. WebSocket gateway básico

### Sprint 4 (Semanas 7–8): Marketplace
1. Módulo Products (catálogo)
2. Módulo Orders (pedidos + status)
3. Módulo Payments (MercadoPago + PIX)
4. WebSocket events de pedido

### Sprint 5 (Semanas 9–10): Inteligência
1. Módulo Analytics
2. Módulo Ads (publicidade)
3. Push notifications (Firebase)
4. Rate limiting + caching Redis
5. Testes e2e dos fluxos críticos
