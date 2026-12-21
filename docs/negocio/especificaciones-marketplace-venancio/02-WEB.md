# 02 — Web Pública (Next.js 14+)

> Site público do Venancio Conecta — cidadãos navegam empresas, classificados, vagas e fazem pedidos.
> Leia `00-PROJECT-OVERVIEW.md` antes deste arquivo.

---

## Stack

```
Framework:      Next.js 14+ (App Router)
Linguagem:      TypeScript
Estilos:        Tailwind CSS + Shadcn/ui
Estado:         Zustand (carrinho, auth local)
Data fetching:  TanStack Query v5
Auth:           NextAuth.js v5
Formulários:    React Hook Form + Zod
HTTP:           Axios com interceptors JWT
Real-time:      Socket.io-client
Mapas:          Google Maps JS API (@vis.gl/react-google-maps)
Analytics:      Vercel Analytics + Google Analytics 4
SEO:            Next.js Metadata API + JSON-LD
PWA:            next-pwa
Pagamentos:     MercadoPago SDK Web
```

---

## Estrutura de Pastas

```
apps/web/
├── app/
│   ├── layout.tsx                  ← root layout (fonts, providers)
│   ├── page.tsx                    ← home da cidade (redireciona por subdomínio)
│   ├── not-found.tsx
│   ├── error.tsx
│   ├── loading.tsx
│   │
│   ├── (auth)/
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   │
│   ├── (city)/                     ← rotas contextualizadas por cidade
│   │   ├── layout.tsx              ← carrega dados da cidade (header, footer)
│   │   ├── page.tsx                ← home da cidade
│   │   │
│   │   ├── empresas/
│   │   │   ├── page.tsx            ← listagem de empresas
│   │   │   ├── [slug]/
│   │   │   │   └── page.tsx        ← perfil da empresa
│   │   │   └── categoria/
│   │   │       └── [slug]/page.tsx ← empresas por categoria
│   │   │
│   │   ├── classificados/
│   │   │   ├── page.tsx
│   │   │   ├── novo/page.tsx       ← publicar classificado (auth required)
│   │   │   ├── [id]/page.tsx
│   │   │   └── categoria/[slug]/page.tsx
│   │   │
│   │   ├── empregos/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   │
│   │   ├── busca/
│   │   │   └── page.tsx            ← busca global (empresas + classificados + vagas)
│   │   │
│   │   └── carrinho/
│   │       ├── page.tsx
│   │       ├── checkout/page.tsx
│   │       └── confirmacao/[orderId]/page.tsx
│   │
│   ├── (account)/                  ← área do usuário (auth required)
│   │   ├── layout.tsx
│   │   ├── perfil/page.tsx
│   │   ├── pedidos/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── favoritos/page.tsx
│   │   ├── classificados/page.tsx
│   │   └── candidaturas/page.tsx
│   │
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       └── webhooks/mercadopago/route.ts
│
├── components/
│   ├── ui/                         ← Shadcn/ui (gerado pelo CLI)
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── Navigation.tsx
│   │   ├── MobileMenu.tsx
│   │   ├── SearchBar.tsx
│   │   └── CartButton.tsx
│   ├── home/
│   │   ├── HeroBanner.tsx
│   │   ├── CategoryGrid.tsx
│   │   ├── FeaturedBusinesses.tsx
│   │   ├── LatestListings.tsx
│   │   └── LatestJobs.tsx
│   ├── business/
│   │   ├── BusinessCard.tsx
│   │   ├── BusinessGrid.tsx
│   │   ├── BusinessFilters.tsx
│   │   ├── BusinessProfile.tsx
│   │   ├── BusinessMap.tsx
│   │   ├── BusinessHours.tsx
│   │   ├── BusinessReviews.tsx
│   │   └── BusinessPromotion.tsx
│   ├── product/
│   │   ├── ProductCard.tsx
│   │   ├── ProductGrid.tsx
│   │   ├── ProductDetail.tsx
│   │   └── AddToCartButton.tsx
│   ├── cart/
│   │   ├── CartDrawer.tsx
│   │   ├── CartItem.tsx
│   │   ├── CartSummary.tsx
│   │   └── EmptyCart.tsx
│   ├── checkout/
│   │   ├── CheckoutSteps.tsx
│   │   ├── DeliveryForm.tsx
│   │   ├── PaymentForm.tsx
│   │   └── OrderSummary.tsx
│   ├── listing/
│   │   ├── ListingCard.tsx
│   │   ├── ListingGrid.tsx
│   │   ├── ListingFilters.tsx
│   │   ├── ListingDetail.tsx
│   │   └── NewListingForm.tsx
│   ├── job/
│   │   ├── JobCard.tsx
│   │   ├── JobList.tsx
│   │   ├── JobDetail.tsx
│   │   └── ApplyForm.tsx
│   └── common/
│       ├── Pagination.tsx
│       ├── SearchInput.tsx
│       ├── RatingStars.tsx
│       ├── ImageGallery.tsx
│       ├── MapEmbed.tsx
│       ├── ShareButton.tsx
│       ├── Breadcrumbs.tsx
│       └── EmptyState.tsx
│
├── lib/
│   ├── api/
│   │   ├── client.ts               ← instância Axios com interceptors
│   │   ├── businesses.ts
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   ├── listings.ts
│   │   ├── jobs.ts
│   │   ├── auth.ts
│   │   └── users.ts
│   ├── hooks/
│   │   ├── useCart.ts
│   │   ├── useCity.ts
│   │   ├── useDebounce.ts
│   │   └── useGeolocation.ts
│   ├── stores/
│   │   ├── cart.store.ts
│   │   ├── city.store.ts
│   │   └── ui.store.ts
│   └── utils/
│       ├── formatters.ts
│       ├── seo.ts
│       └── constants.ts
│
├── middleware.ts                    ← auth + city context
├── next.config.ts
├── tailwind.config.ts
├── .env.local
└── package.json
```

---

## Variáveis de Ambiente (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_WS_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-key
NEXT_PUBLIC_MP_PUBLIC_KEY=your-mercadopago-public-key
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX

NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your-nextauth-secret-min-32-chars

# Não expor ao cliente:
API_URL=http://localhost:3000/api
```

---

## Multi-Cidade por Subdomínio

A cidade é identificada pelo subdomínio: `venancio.venancioconecta.com.br`

### `middleware.ts`
```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const citySlug = hostname.split('.')[0]; // 'venancio' de 'venancio.venancioconecta.com.br'

  // Passar o slug da cidade via header para os Server Components
  const response = NextResponse.next();
  response.headers.set('x-city-slug', citySlug);
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

### Hook `useCity.ts`
```typescript
import { useStore } from './city.store';

export function useCity() {
  const city = useStore(state => state.city);
  if (!city) throw new Error('City context not found');
  return city;
}
```

---

## SEO — Metadata Dinâmica

### Empresa (exemplo)
```typescript
// app/(city)/empresas/[slug]/page.tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const business = await getBusiness(params.slug);
  return {
    title: `${business.name} — Venancio Conecta`,
    description: business.description,
    openGraph: {
      title: business.name,
      description: business.description,
      images: [business.logoUrl],
      type: 'website',
    },
  };
}
```

### JSON-LD para empresas
```typescript
function BusinessJsonLd({ business }: { business: Business }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    description: business.description,
    telephone: business.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address,
      addressLocality: business.city.name,
      addressRegion: 'RS',
      addressCountry: 'BR',
    },
    geo: { '@type': 'GeoCoordinates', latitude: business.lat, longitude: business.lng },
    openingHours: business.openingHours,
    image: business.logoUrl,
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
```

---

## Carrinho — Zustand Store

```typescript
// lib/stores/cart.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product, CartItem } from '@vc/types';

interface CartStore {
  items: CartItem[];
  businessId: string | null;       // carrinho por loja (não unificado)
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: () => number;
  itemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      businessId: null,
      addItem: (product, quantity = 1) => {
        const { items, businessId } = get();
        // Bloquear produtos de loja diferente
        if (businessId && businessId !== product.businessId) {
          throw new Error('DIFFERENT_STORE');
        }
        const existing = items.find(i => i.productId === product.id);
        if (existing) {
          set({ items: items.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i) });
        } else {
          set({ items: [...items, { productId: product.id, product, quantity, unitPrice: product.price }], businessId: product.businessId });
        }
      },
      removeItem: (productId) => {
        const items = get().items.filter(i => i.productId !== productId);
        set({ items, businessId: items.length === 0 ? null : get().businessId });
      },
      updateQuantity: (productId, quantity) =>
        set({ items: get().items.map(i => i.productId === productId ? { ...i, quantity } : i) }),
      clearCart: () => set({ items: [], businessId: null }),
      total: () => get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'vc-cart' }
  )
);
```

---

## Páginas Principais

### Home da Cidade (`app/(city)/page.tsx`)
Renderizada no servidor. Carrega em paralelo:
- Banners/promoções ativas (`/api/cities/:slug/ads?slot=hero`)
- Categorias (`/api/categories`)
- Empresas em destaque (`/api/cities/:slug/businesses?featured=true&limit=8`)
- Últimos classificados (`/api/cities/:slug/listings?limit=6`)
- Últimas vagas (`/api/cities/:slug/jobs?limit=4`)

```typescript
// Usar Promise.all para carregar em paralelo
const [banners, categories, featured, listings, jobs] = await Promise.all([
  getAds(citySlug, 'hero'),
  getCategories(),
  getBusinesses(citySlug, { featured: true, limit: 8 }),
  getListings(citySlug, { limit: 6 }),
  getJobs(citySlug, { limit: 4 }),
]);
```

### Listagem de Empresas (`app/(city)/empresas/page.tsx`)
- Filtros via `searchParams` (URL params)
- Paginação server-side
- Mapa lateral com pins (lazy load)
- Grid de BusinessCard com skeleton

### Perfil de Empresa (`app/(city)/empresas/[slug]/page.tsx`)
**Seções:**
- Hero: logo, nome, categoria, rating, botão WhatsApp
- Galeria de fotos
- Informações: descrição, horários, endereço no mapa
- Promoções ativas
- Catálogo de produtos (se plano habilitado)
- Avaliações dos clientes

### Classificados (`app/(city)/classificados/page.tsx`)
- Grid masonry de cards
- Filtros: categoria, preço mínimo/máximo, data
- Busca full-text
- Publicar anúncio (requer auth)

### Checkout (`app/(city)/carrinho/checkout/page.tsx`)
**Passo 1:** Confirmar itens do carrinho
**Passo 2:** Tipo de entrega (delivery ou retirada)
**Passo 3:** Método de pagamento (PIX, cartão, dinheiro)
**Passo 4:** Confirmação e criação do pedido

---

## Componentes Essenciais

### `BusinessCard.tsx`
```typescript
interface BusinessCardProps {
  business: Business;
  variant?: 'grid' | 'list' | 'featured';
}
// Exibe: logo, nome, categoria, rating (estrelas), badge de destaque, botão WhatsApp
// Em hover: mostrar promoção ativa se houver
```

### `CartDrawer.tsx`
```typescript
// Sheet do Shadcn/ui deslizando da direita
// Lista de itens com quantidade editável
// Subtotal em tempo real
// Botão "Finalizar pedido" → /carrinho/checkout
// Aviso se tentar misturar produtos de lojas diferentes
```

### `SearchBar.tsx`
```typescript
// Input com debounce de 300ms
// Dropdown com sugestões:
//   - Empresas (máx 3)
//   - Classificados (máx 3)
//   - Vagas (máx 2)
// Enter → /busca?q=termo
// Histórico de buscas recentes (localStorage)
```

---

## Axios Client com Interceptors

```typescript
// lib/api/client.ts
import axios from 'axios';
import { getSession } from 'next-auth/react';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10000,
});

api.interceptors.request.use(async config => {
  const session = await getSession();
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  response => response.data.data,  // unwrap { data: T }
  async error => {
    if (error.response?.status === 401) {
      // Tentar refresh token via NextAuth
      // Se falhar, redirecionar para login
    }
    return Promise.reject(error);
  }
);
```

---

## TanStack Query — Padrão de Hooks

```typescript
// lib/hooks/queries/useBusinesses.ts
import { useQuery } from '@tanstack/react-query';
import { getBusinesses } from '../api/businesses';

export function useBusinesses(citySlug: string, params?: BusinessQueryParams) {
  return useQuery({
    queryKey: ['businesses', citySlug, params],
    queryFn: () => getBusinesses(citySlug, params),
    staleTime: 5 * 60 * 1000,   // 5 minutos
  });
}

export function useBusiness(slug: string) {
  return useQuery({
    queryKey: ['business', slug],
    queryFn: () => getBusiness(slug),
    staleTime: 10 * 60 * 1000,
  });
}
```

---

## Ordem de Implementação

### Sprint 1 (Semanas 1–2): Base
1. Setup Next.js no monorepo com Tailwind e Shadcn/ui
2. Layout raiz (Header, Footer, Navigation)
3. Middleware de contexto de cidade
4. NextAuth.js configurado com backend
5. Axios client com interceptors

### Sprint 2 (Semanas 3–4): Diretório
1. Home da cidade com componentes estáticos
2. Listagem de empresas com filtros
3. Perfil de empresa completo
4. Busca global

### Sprint 3 (Semanas 5–6): Classificados e Vagas
1. Listagem e detalhe de classificados
2. Formulário de publicação de classificado
3. Listagem e detalhe de vagas
4. Formulário de candidatura

### Sprint 4 (Semanas 7–9): Marketplace
1. Catálogo de produtos na página da empresa
2. Carrinho (Zustand + CartDrawer)
3. Fluxo de checkout completo
4. Integração MercadoPago
5. Página de pedidos do usuário

### Sprint 5 (Semanas 10–11): Polimento
1. SEO completo (metadata dinâmica + JSON-LD)
2. PWA (manifest + service worker)
3. Performance (lazy loading, image optimization)
4. Testes de componentes críticos
