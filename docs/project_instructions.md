# Instrucciones Generales del Proyecto - Super App Local

## 📋 Descripción General del Proyecto

Desarrollo de una Super App para ciudad pequeña que centraliza múltiples servicios locales en una sola plataforma. La aplicación reemplaza el uso disperso de Facebook y WhatsApp para actividades comerciales locales, ofreciendo una experiencia optimizada y profesional.

## 🎯 Objetivos del Proyecto

1. Crear un marketplace local para compra/venta de productos
2. Directorio completo de negocios locales con perfiles verificados
3. Bolsa de trabajo y servicios profesionales
4. Calendario de eventos y actividades comunitarias
5. Sistema de cupones y ofertas de comercios locales
6. Chat en tiempo real entre usuarios
7. Sistema de notificaciones push
8. Panel de administración completo

## 🏗️ Arquitectura Tecnológica

### Stack Principal

**Backend:**
- Framework: NestJS (Node.js)
- Base de datos: PostgreSQL 15+
- ORM: Prisma
- Cache: Redis
- WebSockets: Socket.io
- Autenticación: JWT (Passport.js)
- Storage: AWS S3 (imágenes y archivos)
- Queue: Bull (para jobs asíncronos)

**Frontend Web (Usuario):**
- Framework: Next.js 14+ (App Router)
- Styling: Tailwind CSS
- UI Components: shadcn/ui
- State Management: Zustand / React Query
- Forms: React Hook Form + Zod
- Maps: Mapbox o Google Maps

**Frontend Web (Admin):**
- Framework: Next.js 14+ (App Router)
- Styling: Tailwind CSS
- UI Components: shadcn/ui + Admin templates
- Charts: Recharts / Chart.js
- Tables: TanStack Table

**Mobile App:**
- Framework: React Native (Expo)
- Navigation: React Navigation
- State: Zustand / React Query
- UI: React Native Paper / NativeBase
- Maps: React Native Maps
- Push Notifications: Expo Notifications + Firebase
- Storage: AsyncStorage

### Servicios Externos

1. **AWS S3:** Almacenamiento de imágenes y archivos
2. **Firebase Cloud Messaging:** Push notifications
3. **Mapbox/Google Maps:** Geolocalización y mapas
4. **SendGrid/Resend:** Emails transaccionales
5. **Cloudflare:** CDN y protección DDoS
6. **Sentry:** Monitoreo de errores

## 📁 Estructura de Repositorio

```
super-app-local/
├── backend/                 # API NestJS
├── web-client/             # Next.js (usuario)
├── web-admin/              # Next.js (admin)
├── mobile/                 # React Native
├── shared/                 # Tipos compartidos, utilidades
├── docs/                   # Documentación
├── docker-compose.yml      # Para desarrollo local
└── README.md
```

## 🔐 Seguridad y Autenticación

### Roles de Usuario

1. **USER:** Usuario regular (compra/vende, usa servicios)
2. **BUSINESS:** Dueño de negocio (perfil de negocio, productos, ofertas)
3. **MODERATOR:** Moderador (aprueba contenido, responde reportes)
4. **ADMIN:** Administrador completo

### Niveles de Verificación

1. **Email verificado:** Obligatorio para todos
2. **Teléfono verificado:** Obligatorio para publicar
3. **Identidad verificada:** Opcional, añade badge de confianza
4. **Negocio verificado:** Validación de documentos comerciales

### Autenticación

- JWT con access token (15min) y refresh token (7 días)
- Login con email/password
- Login social opcional (Google, Facebook)
- OTP por SMS para verificación de teléfono
- Recuperación de contraseña por email

## 🎨 Principios de Diseño

### UX/UI

1. **Mobile First:** Diseñar primero para móvil
2. **Simplicidad:** Interfaz intuitiva, mínima curva de aprendizaje
3. **Velocidad:** Carga rápida, feedback inmediato
4. **Localización:** Contenido en español, adaptado a cultura local
5. **Accesibilidad:** Contraste adecuado, textos legibles

### Design System

- Paleta de colores consistente (definir brand colors)
- Tipografía clara y legible
- Espaciado consistente (múltiplos de 4px)
- Componentes reutilizables
- Dark mode opcional

## 📊 Métricas y Analytics

### KPIs Principales

**Usuario:**
- Usuarios activos diarios/mensuales (DAU/MAU)
- Retención (D1, D7, D30)
- Tiempo promedio en app
- Tasa de conversión (visitante → usuario registrado)

**Negocio:**
- Negocios registrados
- Negocios verificados/premium
- Ingresos por subscripciones
- Ingresos por publicidad

**Engagement:**
- Publicaciones creadas
- Mensajes enviados
- Eventos creados/asistidos
- Ofertas canjeadas

### Herramientas

- Google Analytics / Mixpanel para web
- Firebase Analytics para mobile
- Custom dashboard en admin panel
- Logs en CloudWatch/Datadog

## 🚀 Fases de Desarrollo

### Fase 1: MVP (3-4 meses)
**Backend:**
- Autenticación y usuarios
- CRUD de listings (publicaciones)
- Categorías básicas
- Sistema de mensajería básico
- API REST completa

**Frontend:**
- Registro/Login
- Feed de publicaciones
- Detalle de publicación
- Chat básico
- Perfil de usuario
- Panel admin básico

**Mobile:**
- Mismas funcionalidades que web
- Push notifications básicas

### Fase 2: Negocios y Monetización (2-3 meses)
- Perfiles de negocios
- Sistema de verificación
- Subscripciones (Stripe/MercadoPago)
- Publicaciones destacadas
- Sistema de cupones
- Reviews y ratings
- Analytics dashboard

### Fase 3: Comunidad y Eventos (2 meses)
- Calendario de eventos
- Sistema de RSVP
- Bolsa de trabajo completa
- Servicios profesionales
- Notificaciones avanzadas
- Geolocalización mejorada

### Fase 4: Optimización y Escala (continuo)
- Performance optimization
- SEO avanzado
- A/B testing
- Machine learning para recomendaciones
- Integración con redes sociales
- Programa de referidos

## 🧪 Testing y Calidad

### Testing Strategy

**Backend:**
- Unit tests: Jest (>80% coverage)
- Integration tests: Supertest
- E2E tests: Para flujos críticos

**Frontend:**
- Unit tests: Jest + React Testing Library
- E2E tests: Playwright/Cypress
- Visual regression: Chromatic (opcional)

**Mobile:**
- Unit tests: Jest
- E2E tests: Detox
- Device testing: Firebase Test Lab

### Code Quality

- ESLint + Prettier (configuración compartida)
- Husky para pre-commit hooks
- Conventional Commits
- TypeScript strict mode
- Code reviews obligatorios

## 📦 DevOps y Deployment

### Ambientes

1. **Development:** Local (Docker Compose)
2. **Staging:** Pre-producción (testing)
3. **Production:** Ambiente productivo

### CI/CD Pipeline

```
Git Push → GitHub Actions →
  ↓
  Lint & Format Check
  ↓
  Run Tests
  ↓
  Build Docker Images
  ↓
  Deploy to Environment
  ↓
  Run Smoke Tests
  ↓
  Notify Team
```

### Infraestructura

**Backend:**
- Railway/Render/AWS ECS (containers)
- PostgreSQL: Supabase/Railway/RDS
- Redis: Upstash/ElastiCache
- Load Balancer: Cloudflare/AWS ALB

**Frontend Web:**
- Vercel (Next.js optimizado)
- CDN automático
- Edge functions

**Mobile:**
- Expo EAS Build
- CodePush para updates OTA
- App Store / Google Play

### Monitoreo

- Uptime monitoring: UptimeRobot/Pingdom
- Error tracking: Sentry
- Logs: CloudWatch/Datadog
- Performance: New Relic/Datadog APM

## 🔄 Flujos de Trabajo

### Desarrollo

1. Crear branch desde `develop`: `feature/nombre-feature`
2. Desarrollar y commitear con conventional commits
3. Crear Pull Request hacia `develop`
4. Code review obligatorio
5. Tests automáticos deben pasar
6. Merge después de aprobación
7. Deploy automático a staging

### Release

1. Crear branch `release/vX.X.X` desde `develop`
2. Ajustes finales y testing
3. Merge a `main` con tag
4. Deploy automático a producción
5. Merge back a `develop`

### Hotfix

1. Branch desde `main`: `hotfix/descripcion`
2. Fix y testing urgente
3. Merge a `main` y `develop`
4. Deploy inmediato

## 📝 Documentación

### Documentación Requerida

1. **README.md:** Intro, setup, comandos básicos
2. **API Documentation:** Swagger/OpenAPI
3. **Architecture Decision Records (ADR):** Decisiones importantes
4. **User Guides:** Para usuarios finales
5. **Admin Guides:** Para administradores
6. **Developer Guides:** Para equipo técnico

### Mantener Actualizado

- API docs auto-generados con Swagger
- Changelog automático desde commits
- Diagramas de arquitectura en Mermaid
- Screenshots actualizados regularmente

## 🎯 Convenciones de Código

### Naming Conventions

**Backend (NestJS):**
- Files: `kebab-case.service.ts`
- Classes: `PascalCase`
- Methods: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- Interfaces: `IPascalCase` o `PascalCase`

**Frontend:**
- Components: `PascalCase.tsx`
- Hooks: `useCamelCase.ts`
- Utils: `camelCase.ts`
- Types: `PascalCase`

**Database:**
- Tables: `PascalCase` (Prisma models)
- Columns: `camelCase`
- Enums: `PascalCase`

### Commits

Formato: `type(scope): message`

Types:
- `feat`: Nueva funcionalidad
- `fix`: Bug fix
- `docs`: Documentación
- `style`: Formato, no afecta código
- `refactor`: Refactorización
- `test`: Tests
- `chore`: Mantenimiento

Ejemplos:
```
feat(listings): add featured listings functionality
fix(auth): resolve token refresh issue
docs(api): update swagger documentation
```

## 🔒 Variables de Entorno

### Organización

Crear archivos `.env.example` en cada proyecto con todas las variables necesarias (sin valores reales).

**Nunca commitear:**
- `.env`
- `.env.local`
- `.env.production`

**Usar:**
- Variables de entorno en plataforma de deployment
- Secrets management en producción (AWS Secrets Manager)

## 📞 Comunicación del Equipo

### Canales

1. **Slack/Discord:** Comunicación diaria
2. **GitHub Issues:** Bugs y features
3. **GitHub Projects:** Roadmap y sprints
4. **Meetings:** Daily standup (15min), sprint planning, retrospective

### Sprint Planning

- Sprints de 2 semanas
- Planning meeting al inicio
- Daily standups
- Demo al final del sprint
- Retrospectiva

## 🎨 Assets y Recursos

### Necesario Antes de Comenzar

1. **Brand Identity:**
   - Logo (SVG, PNG en diferentes tamaños)
   - Paleta de colores
   - Tipografías
   - Iconografía

2. **Copy y Content:**
   - Textos legales (términos, privacidad)
   - Emails templates
   - Mensajes de error/éxito
   - Onboarding content

3. **Diseños:**
   - Mockups de UI (Figma/Adobe XD)
   - Prototipos interactivos
   - Design system documentado

## ⚠️ Consideraciones Importantes

### Performance

- Imágenes: WebP con fallback, lazy loading
- Code splitting automático (Next.js/React Native)
- API: Paginación siempre, límite 50 items
- Cache estratégico con Redis
- CDN para assets estáticos

### SEO (Web)

- Meta tags dinámicos por página
- Open Graph para shares
- Sitemap.xml generado
- robots.txt configurado
- Schema markup (JSON-LD)

### Accesibilidad

- Alt text en todas las imágenes
- Navegación por teclado
- Contraste WCAG AA mínimo
- ARIA labels donde necesario
- Testing con screen readers

### Escalabilidad

- Arquitectura preparada para horizontal scaling
- Database indexes optimizados
- Queue system para tareas pesadas
- Rate limiting desde día 1
- Monitoring desde día 1

## 🚨 Riesgos y Mitigación

### Riesgos Técnicos

1. **Escalabilidad:** Usar arquitectura cloud-native desde inicio
2. **Performance:** Monitoring temprano, optimización continua
3. **Seguridad:** Auditorías de seguridad, updates regulares
4. **Downtime:** Redundancia, backups automáticos

### Riesgos de Negocio

1. **Adopción:** Marketing temprano, onboarding de negocios clave
2. **Competencia:** Diferenciación clara, features únicas
3. **Monetización:** Validar modelos con usuarios beta
4. **Regulación:** Consultar legales, términos claros

## 📚 Recursos de Aprendizaje

### Documentación Oficial

- NestJS: https://docs.nestjs.com
- Next.js: https://nextjs.org/docs
- React Native: https://reactnative.dev/docs
- Prisma: https://www.prisma.io/docs
- Expo: https://docs.expo.dev

### Best Practices

- Node.js Best Practices: https://github.com/goldbergyoni/nodebestpractices
- React Best Practices: https://react.dev/learn
- SQL Performance: https://use-the-index-luke.com

## 🎯 Próximos Pasos Inmediatos

1. ✅ Definir arquitectura completa
2. ✅ Crear estructura de base de datos
3. ⬜ Setup de repositorios
4. ⬜ Configuración de entornos de desarrollo
5. ⬜ Implementación de autenticación
6. ⬜ CRUD básico de listings
7. ⬜ UI básica funcional
8. ⬜ Deploy de ambiente staging

---

**Nota:** Este documento debe actualizarse conforme el proyecto evoluciona. Revisión recomendada cada sprint.