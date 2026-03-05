# Instrucciones Web Admin - Next.js Panel de Administración

## 📋 Descripción

Panel de administración completo para gestionar toda la plataforma. Dashboard con métricas en tiempo real, moderación de contenido, gestión de usuarios y negocios, configuración del sistema, y herramientas analíticas.

## 🎯 Tecnologías Principales

- **Next.js** 14+ (App Router)
- **React** 18+
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui**
- **TanStack Table** para tablas
- **Recharts** para gráficos
- **React Hook Form** + **Zod**
- **TanStack Query**
- **Zustand**
- **date-fns** para fechas

## 🏗️ Estructura del Proyecto

```
web-admin/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                      # Dashboard principal
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx                  # Overview
│   │   │   ├── analytics/
│   │   │   │   └── page.tsx
│   │   │   └── reports/
│   │   │       └── page.tsx
│   │   ├── users/
│   │   │   ├── page.tsx                  # Lista usuarios
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx              # Detalle usuario
│   │   │   └── suspended/
│   │   │       └── page.tsx
│   │   ├── businesses/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   ├── pending/
│   │   │   │   └── page.tsx              # Verificación
│   │   │   └── verified/
│   │   │       └── page.tsx
│   │   ├── listings/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   ├── pending/
│   │   │   │   └── page.tsx              # Moderación
│   │   │   └── reported/
│   │   │       └── page.tsx
│   │   ├── events/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── jobs/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── coupons/
│   │   │   └── page.tsx
│   │   ├── reviews/
│   │   │   ├── page.tsx
│   │   │   └── reported/
│   │   │       └── page.tsx
│   │   ├── reports/
│   │   │   ├── page.tsx                  # Todos los reportes
│   │   │   ├── pending/
│   │   │   │   └── page.tsx
│   │   │   └── resolved/
│   │   │       └── page.tsx
│   │   ├── categories/
│   │   │   ├── page.tsx
│   │   │   └── create/
│   │   │       └── page.tsx
│   │   ├── payments/
│   │   │   ├── page.tsx                  # Transacciones
│   │   │   └── subscriptions/
│   │   │       └── page.tsx
│   │   ├── banners/
│   │   │   ├── page.tsx
│   │   │   ├── create/
│   │   │   │   └── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── settings/
│   │   │   ├── page.tsx                  # General
│   │   │   ├── email/
│   │   │   │   └── page.tsx
│   │   │   ├── notifications/
│   │   │   │   └── page.tsx
│   │   │   └── system/
│   │   │       └── page.tsx
│   │   └── team/
│   │       ├── page.tsx                  # Admins/Moderadores
│   │       └── create/
│   │           └── page.tsx
│   ├── components/
│   │   ├── ui/                           # shadcn/ui
│   │   ├── layout/
│   │   │   ├── AdminLayout.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── Breadcrumbs.tsx
│   │   ├── dashboard/
│   │   │   ├── StatsCard.tsx
│   │   │   ├── RevenueChart.tsx
│   │   │   ├── UsersChart.tsx
│   │   │   ├── RecentActivity.tsx
│   │   │   └── QuickActions.tsx
│   │   ├── tables/
│   │   │   ├── UsersTable.tsx
│   │   │   ├── BusinessesTable.tsx
│   │   │   ├── ListingsTable.tsx
│   │   │   ├── ReportsTable.tsx
│   │   │   └── DataTable.tsx             # Generic table
│   │   ├── moderation/
│   │   │   ├── ContentModerationCard.tsx
│   │   │   ├── ApprovalButtons.tsx
│   │   │   └── ReportDetails.tsx
│   │   ├── forms/
│   │   │   ├── CategoryForm.tsx
│   │   │   ├── BannerForm.tsx
│   │   │   ├── UserEditForm.tsx
│   │   │   └── SystemConfigForm.tsx
│   │   └── common/
│   │       ├── SearchInput.tsx
│   │       ├── FilterDropdown.tsx
│   │       ├── DateRangePicker.tsx
│   │       ├── ExportButton.tsx
│   │       └── StatusBadge.tsx
│   ├── lib/
│   │   ├── api/
│   │   │   ├── admin.ts
│   │   │   ├── users.ts
│   │   │   ├── businesses.ts
│   │   │   ├── listings.ts
│   │   │   ├── reports.ts
│   │   │   └── analytics.ts
│   │   ├── hooks/
│   │   │   ├── useAdminAuth.ts
│   │   │   ├── useStats.ts
│   │   │   └── useModeration.ts
│   │   ├── store/
│   │   │   └── adminStore.ts
│   │   └── utils/
│   │       ├── exportCSV.ts
│   │       ├── exportPDF.ts
│   │       └── formatters.ts
│   └── types/
│       └── admin.ts
├── .env.local.example
└── package.json
```

## 🚀 Instalación

```bash
npx create-next-app@latest web-admin --typescript --tailwind --app
cd web-admin

# Dependencias principales
npm install axios
npm install @tanstack/react-query
npm install @tanstack/react-table
npm install zustand
npm install react-hook-form @hookform/resolvers zod
npm install recharts
npm install date-fns
npm install react-day-picker

# shadcn/ui
npx shadcn-ui@latest init

# Componentes shadcn necesarios
npx shadcn-ui@latest add button input card dialog dropdown-menu toast
npx shadcn-ui@latest add avatar badge tabs select textarea checkbox
npx shadcn-ui@latest add table pagination separator skeleton
npx shadcn-ui@latest add calendar popover command
```

## 🔐 Autenticación Admin

### Guard de Roles

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const token = request.cookies.get('admin-token')?.value;
  
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  // Verificar que sea ADMIN o MODERATOR
  const user = verifyToken(token);
  
  if (!['ADMIN', 'MODERATOR'].includes(user.role)) {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!login|api|_next/static|_next/image|favicon.ico).*)'],
};
```

### Login Page

**Características:**
- Solo email + password
- 2FA opcional (Google Authenticator)
- Rate limiting estricto
- IP whitelisting (opcional)
- Logs de todos los accesos

## 📊 Dashboard Principal

### Stats Cards (arriba)

```typescript
interface StatsCard {
  title: string;
  value: number | string;
  change: number; // Porcentaje vs período anterior
  trend: 'up' | 'down' | 'neutral';
  icon: ReactNode;
}
```

**Cards principales:**
1. **Usuarios Activos:**
   - Total usuarios activos
   - Comparación vs mes anterior
   - Gráfico sparkline

2. **Negocios Verificados:**
   - Total negocios verificados
   - Pendientes de verificación (badge)

3. **Listings Activos:**
   - Total publicaciones activas
   - Pendientes moderación (badge)

4. **Ingresos del Mes:**
   - Total ingresos (subscripciones + features)
   - Comparación vs mes anterior

### Gráficos Principales

**1. Revenue Chart (Ingresos):**
- Line chart últimos 12 meses
- Desglose por tipo (subscripciones, features, ads)
- Filtros: 7D, 30D, 3M, 12M, All

**2. Users Growth Chart:**
- Area chart de nuevos usuarios
- DAU/MAU
- Retention rate

**3. Listings Chart:**
- Bar chart de publicaciones por categoría
- Top categorías

**4. Engagement Metrics:**
- Mensajes enviados
- Reviews creadas
- Eventos asistidos

### Recent Activity (Sidebar derecha)

Lista en tiempo real de:
- Nuevos usuarios registrados
- Listings publicados
- Negocios creados
- Reportes nuevos
- Comentarios/Reviews

### Quick Actions

Botones para acciones frecuentes:
- Crear categoría
- Crear banner
- Ver reportes pendientes
- Exportar datos
- Crear anuncio

## 👥 Gestión de Usuarios

### Lista de Usuarios (users/page.tsx)

**Tabla con columnas:**
- Avatar + Nombre + Email
- Teléfono
- Rol
- Estado (Active, Suspended, Banned)
- Verificaciones (email ✓, phone ✓, identity ✓)
- Fecha registro
- Último acceso
- Acciones

**Filtros:**
- Buscar (nombre, email, teléfono)
- Rol
- Estado
- Verificado/No verificado
- Fecha de registro (rango)

**Acciones masivas:**
- Exportar CSV
- Enviar notificación
- Suspender múltiples

**Acciones individuales:**
- Ver perfil
- Editar
- Suspender/Activar
- Banear
- Ver actividad
- Ver listings
- Impersonar (admin only)

### Detalle de Usuario (users/[id]/page.tsx)

**Tabs:**

**1. Información General:**
- Datos personales
- Verificaciones
- Estadísticas (listings, ventas, compras)
- Botones: Editar, Suspender, Eliminar

**2. Actividad:**
- Listings publicados
- Mensajes enviados (count)
- Reviews dadas/recibidas
- Reportes hechos/recibidos
- Log de actividad

**3. Transacciones:**
- Historial de pagos
- Subscripciones
- Features compradas

**4. Seguridad:**
- Cambios de contraseña
- Logins recientes (IP, ubicación, device)
- Sesiones activas
- Botón: Forzar logout

## 🏢 Gestión de Negocios

### Lista de Negocios (businesses/page.tsx)

**Tabs superiores:**
- Todos
- Verificados
- Pendientes (badge con count)
- Suspendidos
- Premium

**Tabla con columnas:**
- Logo + Nombre
- Owner (email)
- Tipo de negocio
- Plan
- Estado
- Verificado
- Listings count
- Reviews (rating + count)
- Fecha creación
- Acciones

**Filtros:**
- Buscar
- Tipo de negocio
- Plan
- Estado
- Ciudad
- Rating min

### Verificación de Negocios (businesses/pending/page.tsx)

**Card de verificación:**

Para cada negocio pendiente:
1. **Info del negocio:**
   - Logo, nombre, descripción
   - Owner info
   - Ubicación en mapa

2. **Documentos subidos:**
   - Viewer de documentos
   - Zoom, download
   - Checklist de requisitos

3. **Acciones:**
   - ✅ Aprobar
   - ❌ Rechazar (con motivo)
   - 💬 Solicitar más info

**Botones rápidos:**
- Aprobar todos los válidos
- Ver próximo

### Detalle de Negocio (businesses/[id]/page.tsx)

**Similar a usuario, con tabs:**
1. Información
2. Listings
3. Eventos
4. Cupones
5. Reviews
6. Subscripción
7. Analytics (views, clicks, conversions)

## 📝 Moderación de Contenido

### Listings Pendientes (listings/pending/page.tsx)

**Vista de moderación:**

**Layout 2 columnas:**

**Columna izquierda (lista):**
- Thumbnail + título
- Precio
- Usuario
- Categoría
- Hace cuánto se publicó

**Columna derecha (detalle):**
- Imágenes completas (carousel)
- Información completa
- Checklist de validación:
  - ¿Título apropiado?
  - ¿Descripción clara?
  - ¿Imágenes reales del producto?
  - ¿Precio razonable?
  - ¿Categoría correcta?

**Acciones:**
- ✅ Aprobar
- ❌ Rechazar (motivo obligatorio)
- ✏️ Editar y aprobar
- ⚠️ Flagear para revisión superior

**Keyboard shortcuts:**
- A: Aprobar
- R: Rechazar
- N: Siguiente
- P: Anterior

### Reportes (reports/page.tsx)

**Tabs:**
- Pendientes (prioritario)
- En revisión
- Resueltos
- Descartados

**Tabla con:**
- Tipo de reporte
- Reportado por
- Item reportado (link)
- Motivo
- Descripción
- Fecha
- Estado
- Asignado a
- Acciones

**Detalle de reporte (modal):**
- Info del reporter
- Screenshots/evidencia
- Contenido reportado (preview)
- Historial de acciones
- Formulario de resolución:
  - Acción tomada (dropdown)
  - Notas internas
  - Notificar al reporter
  - Notificar al reportado

**Acciones posibles:**
- Eliminar contenido
- Suspender usuario
- Advertencia al usuario
- Descartar reporte
- Bloquear usuario

## 💰 Pagos y Subscripciones

### Transacciones (payments/page.tsx)

**Tabla:**
- ID transacción
- Usuario
- Tipo (subscription, feature, boost)
- Monto
- Método de pago
- Estado
- Fecha
- Acciones (ver detalle, reembolso)

**Filtros:**
- Rango de fechas
- Tipo
- Estado
- Método de pago
- Monto min/max

**Métricas arriba:**
- Total recaudado (período)
- Transacciones exitosas/fallidas
- Tasa de conversión
- Valor promedio

### Subscripciones (payments/subscriptions/page.tsx)

**Tabla:**
- Negocio
- Plan
- Estado
- Inicio
- Próximo pago
- Monto
- Auto-renovación
- Acciones

**Acciones:**
- Extender gratis
- Cambiar plan
- Cancelar
- Ver historial de pagos

## 🎯 Categorías

### Gestión de Categorías (categories/page.tsx)

**Vista jerárquica (tree):**
- Categorías padre
  - Subcategorías
    - Sub-subcategorías

**Para cada categoría:**
- Nombre
- Slug
- Icono (preview)
- Listings count
- Orden
- Activa/Inactiva
- Acciones: Editar, Eliminar, Agregar hijo

**Drag & drop para reordenar**

**Crear/Editar categoría:**
- Nombre (traducible)
- Slug (auto-generado)
- Descripción
- Icono (upload o selección)
- Imagen de portada
- Color
- Categoría padre
- Orden
- Activa

## 🎨 Banners y Publicidad

### Lista de Banners (banners/page.tsx)

**Tabs:**
- Activos
- Programados
- Expirados
- Borradores

**Tabla:**
- Preview (thumbnail)
- Título
- Ubicación (home_top, etc.)
- Fechas (inicio - fin)
- Clicks / Impresiones (CTR)
- Estado
- Acciones

### Crear Banner (banners/create/page.tsx)

**Formulario:**
1. **Contenido:**
   - Título
   - Descripción
   - Imagen (upload)
   - Link destino

2. **Ubicación:**
   - Seleccionar placement
   - Orden (si hay múltiples)
   - Preview de cómo se verá

3. **Targeting:**
   - Ciudades (multiselect)
   - Roles de usuarios
   - Dispositivos

4. **Programación:**
   - Fecha inicio
   - Fecha fin
   - Activo/Inactivo

5. **Preview:**
   - Mostrar cómo se verá en web/móvil

## ⚙️ Configuración del Sistema

### General (settings/page.tsx)

**Secciones:**

**1. Información de la App:**
- Nombre
- Logo
- Favicon
- Descripción
- Keywords SEO

**2. Contacto:**
- Email de soporte
- Teléfono
- Dirección
- Redes sociales

**3. Regionales:**
- Timezone por defecto
- Idioma por defecto
- Moneda
- Formato de fecha

**4. Límites:**
- Max imágenes por listing
- Max tamaño de archivo
- Max listings por usuario (free)
- Max mensajes por día

**5. Moderación:**
- Auto-aprobar listings (toggle)
- Auto-aprobar negocios (toggle)
- Palabras prohibidas (lista)
- Dominios bloqueados

### Email Templates (settings/email/page.tsx)

**Lista de templates:**
- Bienvenida
- Verificación de email
- Recuperación de contraseña
- Listing aprobado/rechazado
- Nueva venta
- Nuevo mensaje
- Recordatorio de evento

**Editor de template:**
- Subject
- Preview text
- HTML editor con variables {{user.name}}
- Preview
- Test (enviar a email)

### Notificaciones (settings/notifications/page.tsx)

**Configurar qué notificaciones se envían:**
- Push
- Email
- SMS

**Por tipo de evento**

## 📊 Analytics

### Panel de Analytics (dashboard/analytics/page.tsx)

**Métricas principales:**
- Total usuarios (registrados)
- DAU / MAU
- Retention (D1, D7, D30)
- Churn rate

**Engagement:**
- Listings creados (timeline)
- Mensajes enviados
- Búsquedas realizadas
- Reviews creadas

**Top Content:**
- Categorías más populares
- Listings más vistos
- Negocios más seguidos
- Búsquedas más frecuentes

**Geográfico:**
- Mapa de usuarios por ciudad
- Listings por ubicación

**Adquisición:**
- Fuentes de tráfico
- Conversión visitante → usuario
- Costo por adquisición (si hay ads)

**Filtros globales:**
- Rango de fechas
- Ciudad
- Segmento de usuarios

**Exportar:**
- CSV
- PDF (reporte)
- Google Sheets

## 📈 Reportes

### Generador de Reportes (dashboard/reports/page.tsx)

**Reportes pre-configurados:**
1. Reporte de usuarios (nuevos, activos, churn)
2. Reporte de ingresos (por plan, por tipo)
3. Reporte de contenido (listings, eventos, jobs)
4. Reporte de moderación (aprobados, rechazados, tiempos)
5. Reporte de engagement

**Crear reporte personalizado:**
- Seleccionar métricas
- Seleccionar dimensiones
- Filtros
- Visualización (tabla, gráfico)
- Programar envío (email diario/semanal)

## 👨‍💼 Gestión de Equipo

### Administradores y Moderadores (team/page.tsx)

**Tabla:**
- Nombre + Email
- Rol (Admin, Moderator)
- Permisos
- Último acceso
- Estado (Activo/Inactivo)
- Acciones

**Crear admin/moderador:**
- Email
- Nombre
- Rol
- Permisos granulares:
  - Ver usuarios
  - Editar usuarios
  - Suspender usuarios
  - Aprobar listings
  - Aprobar negocios
  - Ver reportes
  - Resolver reportes
  - Ver analytics
  - Editar configuración
  - Gestionar equipo

**Log de acciones:**
- Auditoría de qué admin hizo qué
- Timestamp, IP, acción

## 🔔 Notificaciones en Tiempo Real

**WebSocket para admins:**
- Nuevos reportes (alerta)
- Nuevas verificaciones pendientes
- Pagos fallidos
- Errores del sistema
- Picos de tráfico

## 📱 Responsive

- Desktop: Sidebar completa
- Tablet: Sidebar colapsable
- Mobile: Bottom navigation

## 🎨 UI/UX

**Tema:**
- Dark mode por defecto (profesional)
- Sidebar oscura
- Content area más clara

**Colores:**
- Success: Verde
- Warning: Amarillo
- Danger: Rojo
- Info: Azul
- Neutral: Gris

## 🔐 Seguridad

1. **Rate limiting** agresivo
2. **CORS** estricto (solo dominio admin)
3. **CSRF tokens**
4. **Audit logs** de todas las acciones
5. **IP whitelisting** (opcional)
6. **Session timeout** (30 min)

## 🚀 Optimizaciones

1. **Virtualización** de tablas largas (react-virtual)
2. **Paginación** server-side
3. **Debounce** en búsquedas (500ms)
4. **Cache** de analytics (5 min)
5. **Lazy loading** de gráficos

## 📊 Dashboards Específicos

### Dashboard de Moderador

Vista simplificada:
- Solo reportes pendientes
- Solo contenido pendiente
- Métricas personales (aprobados/rechazados hoy)

### Dashboard de Súper Admin

Acceso a:
- Configuración del sistema
- Gestión de equipo
- Logs del servidor
- Backups de BD
- Migraciones

---

**Siguiente paso:** Implementar la aplicación móvil con React Native