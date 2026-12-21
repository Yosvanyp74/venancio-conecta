# 06 — Schema Prisma (Banco de Dados)

> Schema completo do PostgreSQL para o Venancio Conecta.
> Copiar o bloco de código para `apps/backend/prisma/schema.prisma`.

---

```prisma
// Venancio Conecta — Schema Prisma Completo
// PostgreSQL + Prisma ORM

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================
// ENUMS
// ============================================================

enum UserRole {
  SUPER_ADMIN
  CITY_ADMIN
  BUSINESS_OWNER
  BUSINESS_STAFF
  CUSTOMER
}

enum UserStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
  PENDING_VERIFICATION
}

enum BusinessPlan {
  FREE
  BASIC
  PROFESSIONAL
  MARKETPLACE
}

enum BusinessStatus {
  PENDING      // aguardando aprovação
  ACTIVE
  SUSPENDED
  INACTIVE
}

enum ListingStatus {
  PENDING      // aguardando moderação
  ACTIVE
  EXPIRED
  SOLD
  SUSPENDED
}

enum ListingCondition {
  NEW
  LIKE_NEW
  GOOD
  FAIR
}

enum JobType {
  CLT
  PJ
  FREELANCE
  INTERNSHIP
  TEMPORARY
}

enum JobModality {
  PRESENTIAL
  REMOTE
  HYBRID
}

enum JobStatus {
  ACTIVE
  PAUSED
  CLOSED
}

enum ApplicationStatus {
  PENDING
  VIEWED
  INTERVIEW
  APPROVED
  REJECTED
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PREPARING
  READY_FOR_PICKUP
  OUT_FOR_DELIVERY
  DELIVERED
  CANCELLED
  REFUNDED
}

enum OrderType {
  DELIVERY
  PICKUP
}

enum PaymentMethod {
  PIX
  CREDIT_CARD
  DEBIT_CARD
  CASH
  VOUCHER
}

enum PaymentStatus {
  PENDING
  PROCESSING
  PAID
  FAILED
  REFUNDED
}

enum AdSlot {
  HERO           // banner principal da home
  SIDEBAR        // lateral da listagem
  CATEGORY_TOP   // topo de página de categoria
  SEARCH_TOP     // topo dos resultados de busca
}

enum AdStatus {
  PENDING
  ACTIVE
  PAUSED
  EXPIRED
  REJECTED
}

enum NotificationType {
  ORDER_NEW
  ORDER_STATUS
  JOB_APPLICATION_NEW
  APPLICATION_STATUS
  LISTING_EXPIRED
  PROMOTION_NEW
  PLAN_EXPIRING
  PLAN_RENEWED
  SYSTEM
}

enum ProductUnit {
  UN
  KG
  G
  L
  ML
  PCT
  CX
}

enum SubscriptionStatus {
  ACTIVE
  PAST_DUE
  CANCELLED
  TRIALING
}

// ============================================================
// CITY — MULTI-TENANT
// ============================================================

model City {
  id             String   @id @default(uuid())
  name           String
  slug           String   @unique
  state          String   @default("RS")
  country        String   @default("Brasil")

  // Branding
  logoUrl        String?  @map("logo_url")
  primaryColor   String   @default("#2563EB") @map("primary_color")
  secondaryColor String   @default("#16A34A") @map("secondary_color")

  // Config
  domain         String?  @unique           // subdomínio ou domínio customizado
  contactEmail   String?  @map("contact_email")
  isActive       Boolean  @default(true) @map("is_active")

  // Feature flags
  hasMarketplace Boolean  @default(false) @map("has_marketplace")
  hasJobs        Boolean  @default(true) @map("has_jobs")
  hasListings    Boolean  @default(true) @map("has_listings")
  hasDelivery    Boolean  @default(false) @map("has_delivery")

  // Planos (preços customizados por cidade)
  planBasicPrice        Decimal @default(49)  @map("plan_basic_price") @db.Decimal(8,2)
  planProfessionalPrice Decimal @default(129) @map("plan_professional_price") @db.Decimal(8,2)
  planMarketplacePrice  Decimal @default(249) @map("plan_marketplace_price") @db.Decimal(8,2)

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  // Relations
  businesses    Business[]
  users         User[]
  categories    Category[]
  listings      Listing[]
  jobs          Job[]
  ads           Ad[]
  cityAdmins    CityAdmin[]

  @@map("cities")
}

model CityAdmin {
  id     String @id @default(uuid())
  cityId String @map("city_id")
  userId String @map("user_id")

  city   City @relation(fields: [cityId], references: [id], onDelete: Cascade)
  user   User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([cityId, userId])
  @@map("city_admins")
}

// ============================================================
// USERS
// ============================================================

model User {
  id             String     @id @default(uuid())
  cityId         String?    @map("city_id")    // null para SUPER_ADMIN
  email          String     @unique
  password       String
  firstName      String     @map("first_name")
  lastName       String     @map("last_name")
  phone          String?
  cpf            String?    @unique
  avatarUrl      String?    @map("avatar_url")
  role           UserRole   @default(CUSTOMER)
  status         UserStatus @default(PENDING_VERIFICATION)

  emailVerified    Boolean   @default(false) @map("email_verified")
  emailVerifiedAt  DateTime? @map("email_verified_at")

  // Push notifications
  fcmToken       String?    @map("fcm_token")

  // Timestamps
  createdAt      DateTime   @default(now()) @map("created_at")
  updatedAt      DateTime   @updatedAt @map("updated_at")
  lastLoginAt    DateTime?  @map("last_login_at")

  // Relations
  city           City?          @relation(fields: [cityId], references: [id])
  cityAdmins     CityAdmin[]
  businesses     Business[]     @relation("BusinessOwner")
  staffOf        BusinessStaff[]
  orders         Order[]
  listings       Listing[]
  applications   Application[]
  favorites      Favorite[]
  reviews        Review[]
  notifications  Notification[]
  refreshTokens  RefreshToken[]

  @@index([cityId])
  @@index([email])
  @@map("users")
}

model RefreshToken {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  token     String   @unique
  expiresAt DateTime @map("expires_at")
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("refresh_tokens")
}

// ============================================================
// BUSINESSES
// ============================================================

model Business {
  id          String        @id @default(uuid())
  cityId      String        @map("city_id")
  ownerId     String        @map("owner_id")
  categoryId  String        @map("category_id")

  // Identidade
  name        String
  slug        String        @unique
  description String?
  logoUrl     String?       @map("logo_url")
  coverUrl    String?       @map("cover_url")
  photos      String[]      @default([])

  // Contato
  phone       String?
  whatsapp    String?
  email       String?
  website     String?

  // Redes sociais
  instagram   String?
  facebook    String?
  tiktok      String?

  // Localização
  address     String?
  number      String?
  complement  String?
  neighborhood String?      @map("bairro")
  zipCode     String?       @map("cep")
  city        String?       @map("city_name")
  state       String?       @default("RS")
  latitude    Float?
  longitude   Float?

  // Config
  plan        BusinessPlan   @default(FREE)
  status      BusinessStatus @default(PENDING)
  isFeatured  Boolean        @default(false) @map("is_featured")
  isVerified  Boolean        @default(false) @map("is_verified")

  // Delivery
  hasDelivery       Boolean  @default(false) @map("has_delivery")
  deliveryFee       Decimal? @map("delivery_fee") @db.Decimal(8,2)
  freeDeliveryAbove Decimal? @map("free_delivery_above") @db.Decimal(8,2)
  deliveryRadiusKm  Float?   @map("delivery_radius_km")
  minOrderValue     Decimal? @map("min_order_value") @db.Decimal(8,2)
  hasPickup         Boolean  @default(true) @map("has_pickup")

  // SEO
  metaTitle       String? @map("meta_title")
  metaDescription String? @map("meta_description")

  // Stats (desnormalizado para performance)
  totalReviews  Int     @default(0) @map("total_reviews")
  averageRating Float   @default(0) @map("average_rating")
  totalOrders   Int     @default(0) @map("total_orders")
  totalViews    Int     @default(0) @map("total_views")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  // Relations
  cityRelation  City              @relation(fields: [cityId], references: [id])
  owner         User              @relation("BusinessOwner", fields: [ownerId], references: [id])
  category      Category          @relation(fields: [categoryId], references: [id])
  staff         BusinessStaff[]
  openingHours  OpeningHours[]
  products      Product[]
  orders        Order[]
  promotions    Promotion[]
  jobs          Job[]
  reviews       Review[]
  favorites     Favorite[]
  ads           Ad[]
  subscription  Subscription?
  analytics     BusinessAnalytics[]

  @@index([cityId])
  @@index([slug])
  @@index([categoryId])
  @@index([status, isFeatured])
  @@map("businesses")
}

model BusinessStaff {
  id         String @id @default(uuid())
  businessId String @map("business_id")
  userId     String @map("user_id")
  role       String @default("STAFF")  // STAFF, MANAGER

  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([businessId, userId])
  @@map("business_staff")
}

model OpeningHours {
  id         String  @id @default(uuid())
  businessId String  @map("business_id")
  dayOfWeek  Int     @map("day_of_week")  // 0=Dom, 1=Seg, ..., 6=Sáb
  isOpen     Boolean @default(true) @map("is_open")
  openTime   String? @map("open_time")   // "08:00"
  closeTime  String? @map("close_time")  // "18:00"
  hasBreak   Boolean @default(false) @map("has_break")
  breakStart String? @map("break_start")
  breakEnd   String? @map("break_end")

  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)

  @@unique([businessId, dayOfWeek])
  @@map("opening_hours")
}

model Promotion {
  id          String   @id @default(uuid())
  businessId  String   @map("business_id")
  title       String
  description String?
  imageUrl    String?  @map("image_url")
  startDate   DateTime @map("start_date")
  endDate     DateTime @map("end_date")
  isActive    Boolean  @default(true) @map("is_active")

  createdAt DateTime @default(now()) @map("created_at")

  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)

  @@index([businessId, isActive])
  @@index([endDate])
  @@map("promotions")
}

model Favorite {
  id         String @id @default(uuid())
  userId     String @map("user_id")
  businessId String @map("business_id")
  createdAt  DateTime @default(now()) @map("created_at")

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)

  @@unique([userId, businessId])
  @@map("favorites")
}

model Review {
  id         String  @id @default(uuid())
  businessId String  @map("business_id")
  userId     String  @map("user_id")
  orderId    String? @unique @map("order_id")  // review vinculado a pedido
  rating     Int                                // 1–5
  comment    String?
  isApproved Boolean @default(true) @map("is_approved")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  business Business @relation(fields: [businessId], references: [id])
  user     User     @relation(fields: [userId], references: [id])

  @@unique([businessId, userId, orderId])
  @@index([businessId])
  @@map("reviews")
}

// ============================================================
// CATEGORIES
// ============================================================

model Category {
  id          String  @id @default(uuid())
  cityId      String? @map("city_id")  // null = categoria global
  name        String
  slug        String  @unique
  iconUrl     String? @map("icon_url")
  color       String  @default("#2563EB")
  parentId    String? @map("parent_id")
  order       Int     @default(0)
  isActive    Boolean @default(true) @map("is_active")

  // Tipo: para qual módulo serve
  forBusinesses Boolean @default(true) @map("for_businesses")
  forListings   Boolean @default(false) @map("for_listings")
  forJobs       Boolean @default(false) @map("for_jobs")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  city       City?      @relation(fields: [cityId], references: [id])
  parent     Category?  @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children   Category[] @relation("CategoryHierarchy")
  businesses Business[]
  listings   Listing[]
  jobs       Job[]

  @@index([slug])
  @@index([cityId])
  @@map("categories")
}

// ============================================================
// PRODUCTS & CATALOG
// ============================================================

model Product {
  id          String      @id @default(uuid())
  businessId  String      @map("business_id")
  name        String
  description String?
  imageUrl    String?     @map("image_url")
  images      String[]    @default([])
  price       Decimal     @db.Decimal(10,2)
  compareAtPrice Decimal? @map("compare_at_price") @db.Decimal(10,2)
  unit        ProductUnit @default(UN)
  barcode     String?
  sku         String?
  stock       Int         @default(0)
  minStock    Int         @default(5) @map("min_stock")
  isActive    Boolean     @default(true) @map("is_active")
  sortOrder   Int         @default(0) @map("sort_order")

  // Campos específicos de produto
  categoryName String?    @map("category_name")  // categoria do produto (texto livre)
  weight       Float?                             // em gramas
  brand        String?

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  business  Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  orderItems OrderItem[]

  @@index([businessId])
  @@index([barcode])
  @@map("products")
}

// ============================================================
// ORDERS
// ============================================================

model Order {
  id          String      @id @default(uuid())
  orderNumber String      @unique @map("order_number")
  businessId  String      @map("business_id")
  userId      String      @map("user_id")

  status      OrderStatus  @default(PENDING)
  type        OrderType    @map("type")

  // Valores
  subtotal    Decimal      @db.Decimal(10,2)
  deliveryFee Decimal      @default(0) @map("delivery_fee") @db.Decimal(10,2)
  discount    Decimal      @default(0) @db.Decimal(10,2)
  total       Decimal      @db.Decimal(10,2)

  // Endereço de entrega (snapshot)
  deliveryAddress  String?  @map("delivery_address")
  deliveryLat      Float?   @map("delivery_lat")
  deliveryLng      Float?   @map("delivery_lng")

  // Observações
  customerNotes  String? @map("customer_notes")
  internalNotes  String? @map("internal_notes")

  // Timestamps de status
  confirmedAt DateTime? @map("confirmed_at")
  preparingAt DateTime? @map("preparing_at")
  readyAt     DateTime? @map("ready_at")
  deliveredAt DateTime? @map("delivered_at")
  cancelledAt DateTime? @map("cancelled_at")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  business Business    @relation(fields: [businessId], references: [id])
  user     User        @relation(fields: [userId], references: [id])
  items    OrderItem[]
  payment  Payment?

  @@index([businessId])
  @@index([userId])
  @@index([status])
  @@index([orderNumber])
  @@index([createdAt])
  @@map("orders")
}

model OrderItem {
  id         String  @id @default(uuid())
  orderId    String  @map("order_id")
  productId  String  @map("product_id")
  quantity   Int
  unitPrice  Decimal @map("unit_price") @db.Decimal(10,2)
  subtotal   Decimal @db.Decimal(10,2)

  // Snapshot do produto
  productName  String  @map("product_name")
  productImage String? @map("product_image")

  order   Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id])

  @@index([orderId])
  @@map("order_items")
}

model Payment {
  id              String        @id @default(uuid())
  orderId         String        @unique @map("order_id")
  method          PaymentMethod
  status          PaymentStatus @default(PENDING)
  amount          Decimal       @db.Decimal(10,2)
  gatewayId       String?       @map("gateway_id")   // ID no MercadoPago
  gatewayResponse Json?         @map("gateway_response")
  paidAt          DateTime?     @map("paid_at")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  order Order @relation(fields: [orderId], references: [id])

  @@index([status])
  @@map("payments")
}

// ============================================================
// LISTINGS (CLASSIFICADOS)
// ============================================================

model Listing {
  id          String           @id @default(uuid())
  cityId      String           @map("city_id")
  userId      String           @map("user_id")
  categoryId  String           @map("category_id")

  title       String
  description String
  price       Decimal?         @db.Decimal(12,2)  // null = "a combinar"
  condition   ListingCondition @default(GOOD)
  photos      String[]         @default([])
  status      ListingStatus    @default(PENDING)
  isFeatured  Boolean          @default(false) @map("is_featured")

  // Contato do anunciante
  contactName  String? @map("contact_name")
  contactPhone String? @map("contact_phone")
  contactEmail String? @map("contact_email")

  // Expiração
  expiresAt DateTime @map("expires_at")
  views     Int      @default(0)

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  city     City     @relation(fields: [cityId], references: [id])
  user     User     @relation(fields: [userId], references: [id])
  category Category @relation(fields: [categoryId], references: [id])

  @@index([cityId, status])
  @@index([categoryId])
  @@index([userId])
  @@index([expiresAt])
  @@map("listings")
}

// ============================================================
// JOBS (VAGAS)
// ============================================================

model Job {
  id           String      @id @default(uuid())
  cityId       String      @map("city_id")
  businessId   String      @map("business_id")
  categoryId   String      @map("category_id")

  title        String
  description  String
  requirements String?
  benefits     String[]    @default([])

  type         JobType
  modality     JobModality
  status       JobStatus   @default(ACTIVE)

  salaryMin    Decimal?    @map("salary_min") @db.Decimal(10,2)
  salaryMax    Decimal?    @map("salary_max") @db.Decimal(10,2)
  showSalary   Boolean     @default(true) @map("show_salary")

  isFeatured   Boolean     @default(false) @map("is_featured")
  views        Int         @default(0)
  expiresAt    DateTime    @map("expires_at")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  city         City          @relation(fields: [cityId], references: [id])
  business     Business      @relation(fields: [businessId], references: [id])
  category     Category      @relation(fields: [categoryId], references: [id])
  applications Application[]

  @@index([cityId, status])
  @@index([businessId])
  @@map("jobs")
}

model Application {
  id       String            @id @default(uuid())
  jobId    String            @map("job_id")
  userId   String            @map("user_id")
  status   ApplicationStatus @default(PENDING)

  // Dados do candidato (snapshot)
  coverLetter  String?  @map("cover_letter")
  resumeUrl    String?  @map("resume_url")
  linkedinUrl  String?  @map("linkedin_url")

  // Feedback do comerciante
  feedbackNote String?  @map("feedback_note")
  respondedAt  DateTime? @map("responded_at")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  job  Job  @relation(fields: [jobId], references: [id])
  user User @relation(fields: [userId], references: [id])

  @@unique([jobId, userId])
  @@index([jobId])
  @@index([userId])
  @@map("applications")
}

// ============================================================
// ADS (PUBLICIDADE)
// ============================================================

model Ad {
  id         String    @id @default(uuid())
  cityId     String    @map("city_id")
  businessId String    @map("business_id")

  title      String
  imageUrl   String    @map("image_url")
  targetUrl  String    @map("target_url")
  slot       AdSlot
  status     AdStatus  @default(PENDING)

  // Período
  startDate  DateTime  @map("start_date")
  endDate    DateTime  @map("end_date")

  // Métricas
  impressions Int @default(0)
  clicks      Int @default(0)

  // Valor pago
  amount Decimal @db.Decimal(10,2)

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  city     City     @relation(fields: [cityId], references: [id])
  business Business @relation(fields: [businessId], references: [id])

  @@index([cityId, slot, status])
  @@index([endDate])
  @@map("ads")
}

// ============================================================
// SUBSCRIPTIONS (PLANOS)
// ============================================================

model Subscription {
  id           String             @id @default(uuid())
  businessId   String             @unique @map("business_id")
  plan         BusinessPlan
  status       SubscriptionStatus @default(ACTIVE)

  // MercadoPago
  mpSubscriptionId String?  @map("mp_subscription_id")
  mpPreapprovalId  String?  @map("mp_preapproval_id")

  currentPeriodStart DateTime @map("current_period_start")
  currentPeriodEnd   DateTime @map("current_period_end")
  cancelledAt        DateTime? @map("cancelled_at")

  amount    Decimal @db.Decimal(8,2)

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  business Business @relation(fields: [businessId], references: [id])

  @@index([status])
  @@index([currentPeriodEnd])
  @@map("subscriptions")
}

// ============================================================
// NOTIFICATIONS
// ============================================================

model Notification {
  id        String           @id @default(uuid())
  userId    String           @map("user_id")
  type      NotificationType
  title     String
  message   String
  data      Json?            // dados extras (ex: orderId, listingId)
  isRead    Boolean          @default(false) @map("is_read")
  actionUrl String?          @map("action_url")

  createdAt DateTime  @default(now()) @map("created_at")
  readAt    DateTime? @map("read_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, isRead])
  @@index([createdAt])
  @@map("notifications")
}

// ============================================================
// ANALYTICS
// ============================================================

model BusinessAnalytics {
  id         String   @id @default(uuid())
  businessId String   @map("business_id")
  date       DateTime @db.Date          // data do registro (1 registro por dia)

  views      Int @default(0)
  whatsappClicks Int @default(0) @map("whatsapp_clicks")
  websiteClicks  Int @default(0) @map("website_clicks")
  ordersCount    Int @default(0) @map("orders_count")
  revenue        Decimal @default(0) @db.Decimal(12,2)

  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)

  @@unique([businessId, date])
  @@index([businessId, date])
  @@map("business_analytics")
}

model SystemLog {
  id        String   @id @default(uuid())
  level     String   // info, warn, error
  message   String
  context   String?
  data      Json?
  createdAt DateTime @default(now()) @map("created_at")

  @@index([level])
  @@index([createdAt])
  @@map("system_logs")
}
```

---

## Seed Inicial (`prisma/seed.ts`)

```typescript
import { PrismaClient, UserRole, BusinessPlan, BusinessStatus, CategoryType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // 1. Criar cidade inicial
  const city = await prisma.city.upsert({
    where: { slug: 'venancio-aires' },
    update: {},
    create: {
      name: 'Venâncio Aires',
      slug: 'venancio-aires',
      state: 'RS',
      domain: 'venancio.venancioconecta.com.br',
      contactEmail: 'venancio@venancioconecta.com.br',
      isActive: true,
      hasMarketplace: true,
      hasJobs: true,
      hasListings: true,
    },
  });

  // 2. Criar Super Admin
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@venancioconecta.com.br' },
    update: {},
    create: {
      email: 'admin@venancioconecta.com.br',
      password: await bcrypt.hash('Admin@123456', 12),
      firstName: 'Super',
      lastName: 'Admin',
      role: UserRole.SUPER_ADMIN,
      status: 'ACTIVE',
      emailVerified: true,
    },
  });

  // 3. Categorias globais de empresas
  const businessCategories = [
    { name: 'Supermercados', slug: 'supermercados', color: '#16A34A', forBusinesses: true },
    { name: 'Farmácias', slug: 'farmacias', color: '#DC2626', forBusinesses: true },
    { name: 'Padarias', slug: 'padarias', color: '#D97706', forBusinesses: true },
    { name: 'Restaurantes', slug: 'restaurantes', color: '#7C3AED', forBusinesses: true },
    { name: 'Lojas de Roupas', slug: 'lojas-roupas', color: '#EC4899', forBusinesses: true },
    { name: 'Oficinas', slug: 'oficinas', color: '#6B7280', forBusinesses: true },
    { name: 'Serviços', slug: 'servicos', color: '#2563EB', forBusinesses: true },
    { name: 'Saúde e Beleza', slug: 'saude-beleza', color: '#F59E0B', forBusinesses: true },
    { name: 'Educação', slug: 'educacao', color: '#0891B2', forBusinesses: true },
    { name: 'Eletrônicos', slug: 'eletronicos', color: '#1D4ED8', forBusinesses: true },
  ];

  for (const cat of businessCategories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, order: businessCategories.indexOf(cat) },
    });
  }

  // 4. Categorias de Classificados
  const listingCategories = [
    { name: 'Veículos', slug: 'veiculos-cl', color: '#1E3A5F', forListings: true, forBusinesses: false },
    { name: 'Imóveis', slug: 'imoveis-cl', color: '#16A34A', forListings: true, forBusinesses: false },
    { name: 'Eletrônicos', slug: 'eletronicos-cl', color: '#2563EB', forListings: true, forBusinesses: false },
    { name: 'Móveis e Eletrodomésticos', slug: 'moveis-el', color: '#D97706', forListings: true, forBusinesses: false },
    { name: 'Roupas e Acessórios', slug: 'roupas-cl', color: '#EC4899', forListings: true, forBusinesses: false },
    { name: 'Animais', slug: 'animais-cl', color: '#7C3AED', forListings: true, forBusinesses: false },
    { name: 'Outros', slug: 'outros-cl', color: '#6B7280', forListings: true, forBusinesses: false },
  ];

  for (const cat of listingCategories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, order: listingCategories.indexOf(cat) },
    });
  }

  // 5. Categorias de Empregos
  const jobCategories = [
    { name: 'Vendas', slug: 'vendas-jobs', color: '#16A34A', forJobs: true, forBusinesses: false },
    { name: 'Administração', slug: 'admin-jobs', color: '#2563EB', forJobs: true, forBusinesses: false },
    { name: 'Tecnologia', slug: 'tech-jobs', color: '#1D4ED8', forJobs: true, forBusinesses: false },
    { name: 'Saúde', slug: 'saude-jobs', color: '#DC2626', forJobs: true, forBusinesses: false },
    { name: 'Educação', slug: 'educ-jobs', color: '#D97706', forJobs: true, forBusinesses: false },
    { name: 'Serviços Gerais', slug: 'servicos-jobs', color: '#6B7280', forJobs: true, forBusinesses: false },
    { name: 'Construção', slug: 'construcao-jobs', color: '#92400E', forJobs: true, forBusinesses: false },
  ];

  for (const cat of jobCategories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, order: jobCategories.indexOf(cat) },
    });
  }

  console.log('✅ Seed concluído com sucesso!');
  console.log(`   Cidade: ${city.name}`);
  console.log(`   Super Admin: ${superAdmin.email}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
```

---

## Comandos Prisma

```bash
# Gerar client Prisma
pnpm prisma:generate

# Criar e aplicar migração
pnpm prisma:migrate
# ou: cd apps/backend && npx prisma migrate dev --name nome_da_migracao

# Executar seed
cd apps/backend && npx prisma db seed

# Abrir Prisma Studio (visualizar banco)
pnpm prisma:studio

# Reset completo do banco (CUIDADO — apaga tudo)
cd apps/backend && npx prisma migrate reset

# Aplicar migrações em produção
cd apps/backend && npx prisma migrate deploy
```

---

## Índices Importantes para Performance

Os índices já estão definidos no schema acima. Principais:

```sql
-- Busca de empresas por cidade e status
CREATE INDEX idx_businesses_city_status ON businesses(city_id, status, is_featured);

-- Busca full-text em empresas (adicionar via migration manual)
CREATE INDEX idx_businesses_name_fts ON businesses USING gin(to_tsvector('portuguese', name || ' ' || COALESCE(description, '')));

-- Busca full-text em classificados
CREATE INDEX idx_listings_fts ON listings USING gin(to_tsvector('portuguese', title || ' ' || description));

-- Analytics por período
CREATE INDEX idx_analytics_business_date ON business_analytics(business_id, date DESC);
```
