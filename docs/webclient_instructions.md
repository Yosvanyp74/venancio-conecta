# Instrucciones Web Cliente - Next.js

## 📋 Descripción

Frontend web para usuarios de la Super App. Aplicación Next.js 14+ con App Router, Server Components, optimizado para SEO, responsive design, y experiencia de usuario fluida.

## 🎯 Tecnologías Principales

- **Next.js** 14+ (App Router)
- **React** 18+
- **TypeScript**
- **Tailwind CSS** para estilos
- **shadcn/ui** para componentes UI
- **React Hook Form** + **Zod** para formularios
- **Zustand** para estado global
- **TanStack Query** (React Query) para server state
- **Axios** para peticiones HTTP
- **Socket.io-client** para WebSockets
- **next-auth** (opcional) para autenticación
- **Mapbox GL** o **Google Maps** para mapas

## 🏗️ Estructura del Proyecto

```
web-client/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout
│   │   ├── page.tsx                      # Home page
│   │   ├── globals.css                   # Estilos globales
│   │   ├── (auth)/
│   │   │   ├── layout.tsx                # Layout auth
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── register/
│   │   │   │   └── page.tsx
│   │   │   ├── forgot-password/
│   │   │   │   └── page.tsx
│   │   │   └── verify-email/
│   │   │       └── page.tsx
│   │   ├── listings/
│   │   │   ├── page.tsx                  # Lista de listings
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx              # Detalle
│   │   │   ├── create/
│   │   │   │   └── page.tsx
│   │   │   └── edit/
│   │   │       └── [id]/
│   │   │           └── page.tsx
│   │   ├── businesses/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── create/
│   │   │       └── page.tsx
│   │   ├── events/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── jobs/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── apply/
│   │   │       └── [id]/
│   │   │           └── page.tsx
│   │   ├── coupons/
│   │   │   └── page.tsx
│   │   ├── messages/
│   │   │   ├── page.tsx                  # Lista conversaciones
│   │   │   └── [userId]/
│   │   │       └── page.tsx              # Chat
│   │   ├── profile/
│   │   │   ├── page.tsx                  # Mi perfil
│   │   │   ├── edit/
│   │   │   │   └── page.tsx
│   │   │   ├── listings/
│   │   │   │   └── page.tsx
│   │   │   ├── favorites/
│   │   │   │   └── page.tsx
│   │   │   └── settings/
│   │   │       └── page.tsx
│   │   ├── categories/
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   ├── search/
│   │   │   └── page.tsx
│   │   └── api/                          # API routes si es necesario
│   │       └── webhooks/
│   ├── components/
│   │   ├── ui/                           # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── toast.tsx
│   │   │   └── ...
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── MobileNav.tsx
│   │   ├── listings/
│   │   │   ├── ListingCard.tsx
│   │   │   ├── ListingGrid.tsx
│   │   │   ├── ListingFilters.tsx
│   │   │   ├── ListingSort.tsx
│   │   │   ├── FeaturedListings.tsx
│   │   │   └── ListingForm.tsx
│   │   ├── businesses/
│   │   │   ├── BusinessCard.tsx
│   │   │   ├── BusinessGrid.tsx
│   │   │   ├── BusinessHeader.tsx
│   │   │   ├── BusinessInfo.tsx
│   │   │   └── BusinessForm.tsx
│   │   ├── events/
│   │   │   ├── EventCard.tsx
│   │   │   ├── EventCalendar.tsx
│   │   │   └── EventDetails.tsx
│   │   ├── jobs/
│   │   │   ├── JobCard.tsx
│   │   │   ├── JobList.tsx
│   │   │   └── JobFilters.tsx
│   │   ├── coupons/
│   │   │   ├── CouponCard.tsx
│   │   │   └── CouponList.tsx
│   │   ├── chat/
│   │   │   ├── ConversationList.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   └── MessageInput.tsx
│   │   ├── common/
│   │   │   ├── SearchBar.tsx
│   │   │   ├── CategoryNav.tsx
│   │   │   ├── Breadcrumbs.tsx
│   │   │   ├── Pagination.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── ImageGallery.tsx
│   │   │   ├── ImageUpload.tsx
│   │   │   ├── Map.tsx
│   │   │   ├── ShareButtons.tsx
│   │   │   ├── RatingStars.tsx
│   │   │   └── Avatar.tsx
│   │   ├── forms/
│   │   │   ├── LoginForm.tsx
│   │   │   ├── RegisterForm.tsx
│   │   │   ├── ContactForm.tsx
│   │   │   └── ReviewForm.tsx
│   │   └── modals/
│   │       ├── AuthModal.tsx
│   │       ├── ConfirmModal.tsx
│   │       └── ReportModal.tsx
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts                 # Axios instance
│   │   │   ├── auth.ts
│   │   │   ├── listings.ts
│   │   │   ├── businesses.ts
│   │   │   ├── events.ts
│   │   │   ├── jobs.ts
│   │   │   ├── messages.ts
│   │   │   ├── notifications.ts
│   │   │   └── uploads.ts
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── useListings.ts
│   │   │   ├── useBusinesses.ts
│   │   │   ├── useSocket.ts
│   │   │   ├── useNotifications.ts
│   │   │   ├── useGeolocation.ts
│   │   │   ├── useMediaQuery.ts
│   │   │   └── useDebounce.ts
│   │   ├── store/
│   │   │   ├── authStore.ts              # Zustand
│   │   │   ├── chatStore.ts
│   │   │   └── notificationStore.ts
│   │   ├── utils/
│   │   │   ├── format.ts                 # Formateo (precio, fecha)
│   │   │   ├── validation.ts             # Validaciones
│   │   │   ├── cn.ts                     # classnames utility
│   │   │   ├── constants.ts
│   │   │   └── helpers.ts
│   │   └── validations/
│   │       ├── auth.schema.ts            # Zod schemas
│   │       ├── listing.schema.ts
│   │       └── business.schema.ts
│   └── types/
│       └── index.ts                      # TypeScript types
├── public/
│   ├── images/
│   ├── icons/
│   └── favicon.ico
├── .env.local.example
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── components.json                        # shadcn config
└── package.json
```

## 🚀 Instalación y Configuración

### 1. Crear Proyecto Next.js

```bash
npx create-next-app@latest web-client --typescript --tailwind --app
cd web-client

# Instalar dependencias principales
npm install axios
npm install socket.io-client
npm install @tanstack/react-query
npm install zustand
npm install react-hook-form @hookform/resolvers zod
npm install date-fns
npm install mapbox-gl @mapbox/mapbox-gl-geocoder
npm install react-dropzone
npm install sharp

# shadcn/ui
npx shadcn-ui@latest init

# Instalar componentes de shadcn
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
npx shadcn-ui@latest add card
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add avatar
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add select
npx shadcn-ui@latest add textarea
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add label
npx shadcn-ui@latest add separator
npx shadcn-ui@latest add skeleton
```

### 2. Variables de Entorno

Crear `.env.local`:

```env
# API Backend
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001

# Maps
NEXT_PUBLIC_MAPBOX_TOKEN=your-mapbox-token
# O usar Google Maps
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-key

# App Info
NEXT_PUBLIC_APP_NAME=Super App Local
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Firebase (opcional para analytics)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
```

### 3. Configurar next.config.js

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [
      'localhost',
      'your-s3-bucket.s3.amazonaws.com',
      'your-cdn.com',
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  experimental: {
    serverActions: true,
  },
};

module.exports = nextConfig;
```

## 📦 Componentes Principales

### 1. Layout Principal (app/layout.tsx)

**Características:**
- Header con navegación
- Footer
- Providers (React Query, Zustand, Socket)
- Toast notifications
- Meta tags SEO
- Google Analytics (opcional)

**Debe incluir:**
```typescript
- QueryClientProvider (TanStack Query)
- Toaster component
- SocketProvider (WebSocket context)
- AuthProvider (verificar token)
```

### 2. Header Component

**Elementos:**
- Logo (link a home)
- SearchBar central
- Navegación principal:
  - Inicio
  - Categorías
  - Negocios
  - Eventos
  - Empleos
  - Cupones
- Botones de usuario:
  - Publicar (CTA destacado)
  - Mensajes (con badge de no leídos)
  - Notificaciones (dropdown)
  - Avatar/Menú usuario
  - Login/Register (si no autenticado)

**Responsive:**
- Desktop: Header completo
- Mobile: Hamburger menu, search icon

### 3. Home Page (app/page.tsx)

**Secciones:**
1. **Hero Section:**
   - Título llamativo
   - Buscador principal
   - Categorías rápidas (iconos)
   
2. **Featured Listings:**
   - Carousel de listings destacados
   - "Ver más" button

3. **Categories Grid:**
   - Grid 4x2 (desktop) / 2x4 (mobile)
   - Imágenes + nombre + contador

4. **Featured Businesses:**
   - Grid de negocios verificados
   - Badge de verificado

5. **Recent Listings:**
   - Grid infinito (infinite scroll)
   - Filtros laterales

6. **Events Section:**
   - Próximos eventos
   - Calendar view (opcional)

7. **Stats Section:**
   - "X usuarios activos"
   - "X negocios locales"
   - "X publicaciones activas"

8. **CTA Section:**
   - "¿Tienes un negocio? Regístralo"
   - "Publica gratis"

### 4. Listings Page (app/listings/page.tsx)

**Layout:**
- Sidebar con filtros (desktop)
- Grid de resultados
- Sorting options
- Paginación/Infinite scroll

**Filtros:**
- Categoría (tree select)
- Precio min/max
- Ubicación (autocomplete + radio km)
- Tipo (producto, servicio, etc.)
- Condición
- Negociable
- Con imágenes
- Publicado (hoy, semana, mes)

**Sorting:**
- Más recientes
- Precio: menor a mayor
- Precio: mayor a menor
- Más vistos
- Destacados primero

**Grid:**
- Desktop: 4 columnas
- Tablet: 3 columnas
- Mobile: 1-2 columnas

### 5. Listing Detail Page (app/listings/[id]/page.tsx)

**Server Component para SEO:**
```typescript
// Fetch data en servidor
export async function generateMetadata({ params }) {
  const listing = await getListingById(params.id);
  return {
    title: listing.title,
    description: listing.description,
    openGraph: {
      images: listing.images,
    },
  };
}
```

**Estructura:**
1. **Imagen principal + Galería:**
   - Imagen grande con thumbnails
   - Lightbox al hacer click
   
2. **Info principal:**
   - Título
   - Precio (grande y destacado)
   - Ubicación + mapa
   - Fecha de publicación
   - Vistas
   - Categoría
   - Condición
   
3. **Descripción:**
   - HTML formateado
   - "Leer más" si es muy largo
   
4. **Acciones:**
   - Contactar vendedor (botón CTA)
   - Guardar en favoritos
   - Compartir
   - Reportar
   
5. **Seller info:**
   - Avatar + nombre
   - Rating (si tiene)
   - "Ver perfil"
   - Miembro desde
   
6. **Listings similares:**
   - Misma categoría
   - Mismo rango de precio

### 6. Business Detail Page (app/businesses/[id]/page.tsx)

**Estructura:**
1. **Cover Image + Logo**
2. **Info básica:**
   - Nombre
   - Tipo de negocio
   - Rating + reviews count
   - Followers count
   - Badge verificado
   
3. **Tabs:**
   - **Inicio:** Descripción, horarios, contacto
   - **Productos:** Listings del negocio
   - **Eventos:** Eventos organizados
   - **Cupones:** Ofertas activas
   - **Reviews:** Calificaciones
   - **Galería:** Fotos del negocio
   
4. **Sidebar:**
   - Botón "Seguir"
   - Teléfono (click to call)
   - WhatsApp (abrir chat)
   - Email
   - Ubicación + mapa
   - Redes sociales
   - Horarios de apertura

### 7. Messages Page (app/messages/page.tsx)

**Layout de 2 columnas:**

**Columna izquierda (30%):**
- Lista de conversaciones
- Search conversaciones
- Estado online/offline
- Último mensaje preview
- Badge de no leídos

**Columna derecha (70%):**
- Header con info del contacto
- Mensajes (scroll infinito hacia arriba)
- Input con:
  - Textarea con auto-resize
  - Botón adjuntar imagen
  - Botón enviar
- Indicador "escribiendo..."

**WebSocket:**
```typescript
- Conectar al montar
- Escuchar 'newMessage'
- Escuchar 'userTyping'
- Emitir 'sendMessage'
- Emitir 'typing' con debounce
- Marcar como leído al ver
```

### 8. Create Listing Page (app/listings/create/page.tsx)

**Formulario multi-step:**

**Step 1: Categoría**
- Seleccionar categoría principal
- Subcategoría (si aplica)

**Step 2: Detalles**
- Título (max 80 chars)
- Descripción (rich text editor opcional)
- Precio
- ¿Es negociable?
- Cantidad disponible
- Condición (si es producto usado)

**Step 3: Ubicación**
- Ubicación (autocomplete)
- O usar ubicación actual (geolocation)
- Mostrar en mapa

**Step 4: Imágenes**
- Drag & drop o click to upload
- Máximo 10 imágenes
- Preview con reordenar (drag)
- Crop opcional

**Step 5: Revisión**
- Preview de cómo se verá
- "Publicar" o "Guardar borrador"

**Validaciones:**
- Título requerido
- Categoría requerida
- Precio > 0
- Mínimo 1 imagen
- Verificar teléfono antes de publicar

### 9. Profile Page (app/profile/page.tsx)

**Tabs:**
1. **Mis publicaciones:**
   - Activas / Vendidas / Borradores
   - Editar / Eliminar / Boost
   
2. **Favoritos:**
   - Listings guardados
   - Quitar favorito
   
3. **Compras/Ventas:**
   - Historial (si implementado)
   
4. **Reviews:**
   - Reviews recibidas
   - Reviews dadas
   
5. **Configuración:**
   - Editar perfil
   - Cambiar contraseña
   - Notificaciones
   - Privacidad

### 10. Search Page (app/search/page.tsx)

**Búsqueda global:**
- Listings
- Negocios
- Eventos
- Empleos

**Tabs con resultados:**
- Todo
- Publicaciones
- Negocios
- Eventos
- Empleos

**Filtros dinámicos** según tab activo

## 🎨 Diseño y Estilos

### Paleta de Colores

```css
:root {
  --primary: /* Color principal (ej: #3B82F6) */
  --secondary: /* Color secundario */
  --accent: /* Color de acento */
  --success: #10B981
  --warning: #F59E0B
  --error: #EF4444
  --background: #FFFFFF
  --foreground: #0F172A
  --muted: #F1F5F9
  --border: #E2E8F0
}

.dark {
  --background: #0F172A
  --foreground: #F1F5F9
  /* ... dark mode colors */
}
```

### Responsive Breakpoints

```javascript
// tailwind.config.ts
screens: {
  'sm': '640px',
  'md': '768px',
  'lg': '1024px',
  'xl': '1280px',
  '2xl': '1536px',
}
```

### Typography

```css
- Headings: font-bold
- Body: font-normal
- Price: font-bold text-2xl
- Labels: font-medium text-sm
```

## 🔐 Autenticación

### Auth Store (Zustand)

```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterDto) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  updateProfile: (data: UpdateProfileDto) => Promise<void>;
}
```

**Persistencia:**
- Token en localStorage
- Auto-refresh antes de expirar
- Verificar en cada request

### Protected Routes

```typescript
// Middleware o wrapper component
if (!isAuthenticated) {
  redirect('/login?redirect=' + currentPath);
}
```

## 🔌 API Client

### Axios Instance

```typescript
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor (agregar token)
apiClient.interceptors.request.use((config) => {
  const token = authStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor (manejar errores)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expirado, intentar refresh
      await authStore.getState().refreshToken();
    }
    return Promise.reject(error);
  }
);
```

## 🔄 Server State con TanStack Query

### Ejemplo de Hook

```typescript
// useListings.ts
export function useListings(filters: ListingFilters) {
  return useQuery({
    queryKey: ['listings', filters],
    queryFn: () => listingsApi.getAll(filters),
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

export function useCreateListing() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: listingsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      toast.success('Publicación creada');
    },
    onError: (error) => {
      toast.error('Error al crear publicación');
    },
  });
}
```

## 🌐 WebSocket Integration

```typescript
// useSocket.ts
export function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const { token } = useAuthStore();
  
  useEffect(() => {
    if (!token) return;
    
    const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL!, {
      auth: { token },
    });
    
    setSocket(newSocket);
    
    return () => {
      newSocket.disconnect();
    };
  }, [token]);
  
  return socket;
}
```

## 🗺️ Mapas

### Mapbox GL

```typescript
import mapboxgl from 'mapbox-gl';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

const map = new mapboxgl.Map({
  container: mapContainerRef.current,
  style: 'mapbox://styles/mapbox/streets-v12',
  center: [longitude, latitude],
  zoom: 12,
});

// Agregar marcador
new mapboxgl.Marker()
  .setLngLat([longitude, latitude])
  .addTo(map);
```

## 📱 PWA (Opcional)

Convertir a PWA para instalación en móvil:

```bash
npm install next-pwa
```

## 🧪 Testing

```bash
npm install -D @testing-library/react @testing-library/jest-dom vitest
```

## 🚀 Optimizaciones

### 1. Imágenes
- Usar `next/image` siempre
- Lazy loading automático
- Blur placeholder

### 2. Performance
- Code splitting automático
- Server Components por defecto
- Client Components solo cuando sea necesario
- Memoización con useMemo/useCallback

### 3. SEO
- Meta tags dinámicos
- Structured data (JSON-LD)
- Sitemap.xml
- robots.txt

## 📊 Analytics

Integrar Google Analytics:

```typescript
// app/layout.tsx
<Script
  src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
  strategy="afterInteractive"
/>
```

## 🔑 Puntos Críticos

1. **Optimistic Updates** en mutations para mejor UX
2. **Error Boundaries** para manejar errores
3. **Loading States** en todos los componentes async
4. **Debounce** en búsquedas (300ms)
5. **Infinite Scroll** con IntersectionObserver
6. **Image Optimization** siempre
7. **Accessibility** (ARIA labels, keyboard navigation)

---

**Siguiente paso:** Implementar el panel de administración