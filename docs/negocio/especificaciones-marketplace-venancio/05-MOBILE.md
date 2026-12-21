# 05 — App Móvel (React Native)

> App para cidadãos navegarem empresas, fazerem pedidos e acompanharem status.
> Leia `00-PROJECT-OVERVIEW.md` antes deste arquivo.

---

## Stack

```
Framework:        React Native 0.73+
Navegação:        React Navigation 6 (Stack + Bottom Tabs)
Estado global:    Redux Toolkit + RTK Query
Formulários:      React Hook Form + Zod
HTTP/Cache:       RTK Query (baseQuery com Axios)
Auth:             JWT armazenado no MMKV (seguro)
Storage local:    MMKV (rápido) + AsyncStorage (compatibilidade)
WebSockets:       Socket.io-client
Push:             Firebase Cloud Messaging (@react-native-firebase)
Mapas:            React Native Maps + Google Maps
Imagens:          React Native Fast Image
Câmera:           React Native Vision Camera (leitura de QR/barcode)
Pagamentos:       MercadoPago SDK React Native
Animações:        React Native Reanimated 3
UI Components:    React Native Paper + componentes customizados
Geolocalização:   @react-native-community/geolocation
Biometria:        react-native-biometrics (login com digital/face)
Deep Linking:     React Navigation com scheme vc://
Testes:           Jest + React Native Testing Library
```

---

## Estrutura de Pastas

```
apps/mobile/
├── src/
│   ├── App.tsx                         ← entry point com providers
│   │
│   ├── navigation/
│   │   ├── RootNavigator.tsx           ← Stack: Auth | Main
│   │   ├── AuthNavigator.tsx           ← Stack: Login, Register, ForgotPassword
│   │   ├── MainNavigator.tsx           ← Bottom Tabs: Home, Busca, Pedidos, Perfil
│   │   ├── HomeStack.tsx
│   │   ├── BusinessStack.tsx
│   │   ├── CartStack.tsx
│   │   └── types.ts                    ← tipos de todos os params de navegação
│   │
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── RegisterScreen.tsx
│   │   │   └── ForgotPasswordScreen.tsx
│   │   │
│   │   ├── home/
│   │   │   ├── HomeScreen.tsx          ← feed da cidade
│   │   │   └── CitySelectScreen.tsx    ← selecionar cidade (primeira vez)
│   │   │
│   │   ├── business/
│   │   │   ├── BusinessListScreen.tsx
│   │   │   ├── BusinessDetailScreen.tsx
│   │   │   ├── BusinessCatalogScreen.tsx
│   │   │   └── BusinessMapScreen.tsx
│   │   │
│   │   ├── search/
│   │   │   └── SearchScreen.tsx        ← busca global
│   │   │
│   │   ├── listings/
│   │   │   ├── ListingsScreen.tsx
│   │   │   └── ListingDetailScreen.tsx
│   │   │
│   │   ├── jobs/
│   │   │   ├── JobsScreen.tsx
│   │   │   ├── JobDetailScreen.tsx
│   │   │   └── ApplyScreen.tsx
│   │   │
│   │   ├── cart/
│   │   │   ├── CartScreen.tsx
│   │   │   └── CheckoutScreen.tsx
│   │   │
│   │   ├── orders/
│   │   │   ├── OrdersScreen.tsx
│   │   │   └── OrderDetailScreen.tsx
│   │   │
│   │   └── profile/
│   │       ├── ProfileScreen.tsx
│   │       ├── EditProfileScreen.tsx
│   │       ├── FavoritesScreen.tsx
│   │       ├── MyListingsScreen.tsx
│   │       ├── MyApplicationsScreen.tsx
│   │       └── SettingsScreen.tsx
│   │
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Loading.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── Badge.tsx
│   │   │   └── RatingStars.tsx
│   │   ├── business/
│   │   │   ├── BusinessCard.tsx
│   │   │   ├── BusinessHeader.tsx
│   │   │   ├── BusinessHours.tsx
│   │   │   ├── BusinessPromotion.tsx
│   │   │   └── CategoryChip.tsx
│   │   ├── product/
│   │   │   ├── ProductCard.tsx
│   │   │   └── AddToCartSheet.tsx      ← bottom sheet para adicionar ao carrinho
│   │   ├── cart/
│   │   │   ├── CartItem.tsx
│   │   │   └── CartSummary.tsx
│   │   ├── order/
│   │   │   ├── OrderCard.tsx
│   │   │   └── OrderTimeline.tsx
│   │   └── home/
│   │       ├── HeroBanner.tsx          ← carrossel de promoções
│   │       ├── CategoryRow.tsx
│   │       ├── BusinessRow.tsx
│   │       └── SearchBarHome.tsx
│   │
│   ├── store/
│   │   ├── index.ts                    ← configureStore
│   │   ├── slices/
│   │   │   ├── auth.slice.ts
│   │   │   ├── cart.slice.ts
│   │   │   └── city.slice.ts
│   │   └── services/
│   │       ├── base.api.ts             ← RTK Query baseQuery
│   │       ├── auth.api.ts
│   │       ├── businesses.api.ts
│   │       ├── products.api.ts
│   │       ├── orders.api.ts
│   │       ├── listings.api.ts
│   │       └── jobs.api.ts
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useCart.ts
│   │   ├── useCity.ts
│   │   ├── useDebounce.ts
│   │   ├── useNotifications.ts
│   │   └── useGeolocation.ts
│   │
│   ├── theme/
│   │   ├── colors.ts
│   │   ├── typography.ts
│   │   ├── spacing.ts
│   │   └── index.ts
│   │
│   ├── utils/
│   │   ├── formatters.ts
│   │   ├── storage.ts                  ← MMKV wrapper
│   │   ├── notifications.ts
│   │   └── constants.ts
│   │
│   └── types/
│       ├── navigation.ts
│       └── models.ts
│
├── android/
├── ios/
├── __tests__/
├── .env
├── .env.example
├── package.json
├── metro.config.js
├── babel.config.js
└── app.json
```

---

## Variáveis de Ambiente (.env)

```env
API_URL=http://localhost:3000/api
WS_URL=http://localhost:3000
GOOGLE_MAPS_API_KEY=your-google-maps-key
MP_PUBLIC_KEY=your-mercadopago-public-key
```

---

## Navegação

### Tipos de Navegação
```typescript
// navigation/types.ts
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  CartTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  CitySelect: undefined;
};

export type BusinessStackParamList = {
  BusinessList: { categoryId?: string; search?: string };
  BusinessDetail: { businessId: string; slug: string };
  BusinessCatalog: { businessId: string };
  BusinessMap: { businessId: string };
};

export type CartStackParamList = {
  Cart: undefined;
  Checkout: undefined;
  OrderConfirmation: { orderId: string };
};
```

### RootNavigator
```typescript
// navigation/RootNavigator.tsx
export function RootNavigator() {
  const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);
  const isLoading = useAppSelector(state => state.auth.isLoading);

  if (isLoading) return <SplashScreen />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <Stack.Screen name="Main" component={MainNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
}
```

### MainNavigator (Bottom Tabs)
```typescript
// navigation/MainNavigator.tsx
export function MainNavigator() {
  const cartCount = useAppSelector(state => state.cart.itemCount);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          const icons = { HomeTab: Home, SearchTab: Search, CartTab: ShoppingCart, OrdersTab: Package, ProfileTab: User };
          const Icon = icons[route.name];
          return <Icon color={color} size={size} />;
        },
        tabBarBadge: route.name === 'CartTab' && cartCount > 0 ? cartCount : undefined,
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStack} options={{ title: 'Início' }} />
      <Tab.Screen name="SearchTab" component={SearchScreen} options={{ title: 'Buscar' }} />
      <Tab.Screen name="CartTab" component={CartStack} options={{ title: 'Carrinho' }} />
      <Tab.Screen name="OrdersTab" component={OrdersScreen} options={{ title: 'Pedidos' }} />
      <Tab.Screen name="ProfileTab" component={ProfileStack} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
```

---

## RTK Query — Base API

```typescript
// store/services/base.api.ts
import { createApi } from '@reduxjs/toolkit/query/react';
import { axiosBaseQuery } from './axiosBaseQuery';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery({ baseUrl: process.env.API_URL! }),
  tagTypes: ['Business', 'Product', 'Order', 'Listing', 'Job', 'User'],
  endpoints: () => ({}),
});

// store/services/axiosBaseQuery.ts
import axios from 'axios';
import { storage } from '../../utils/storage';

export const axiosBaseQuery = ({ baseUrl }: { baseUrl: string }) =>
  async ({ url, method, data, params }: any) => {
    try {
      const token = storage.getString('accessToken');
      const result = await axios({
        url: baseUrl + url,
        method,
        data,
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return { data: result.data.data };
    } catch (error: any) {
      return { error: { status: error.response?.status, data: error.response?.data } };
    }
  };
```

### Exemplo de service (businesses)
```typescript
// store/services/businesses.api.ts
import { api } from './base.api';

export const businessesApi = api.injectEndpoints({
  endpoints: builder => ({
    getBusinesses: builder.query<PaginatedResult<Business>, BusinessQueryParams>({
      query: params => ({ url: `/cities/${params.citySlug}/businesses`, method: 'GET', params }),
      providesTags: ['Business'],
    }),
    getBusiness: builder.query<Business, string>({
      query: slug => ({ url: `/cities/venancio/businesses/${slug}`, method: 'GET' }),
      providesTags: (_, __, slug) => [{ type: 'Business', id: slug }],
    }),
  }),
});

export const { useGetBusinessesQuery, useGetBusinessQuery } = businessesApi;
```

---

## Carrinho — Redux Slice

```typescript
// store/slices/cart.slice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { storage } from '../../utils/storage';

interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
}

interface CartState {
  items: CartItem[];
  businessId: string | null;
  itemCount: number;
  total: number;
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], businessId: null, itemCount: 0, total: 0 } as CartState,
  reducers: {
    addItem(state, action: PayloadAction<{ product: Product; quantity: number }>) {
      const { product, quantity } = action.payload;

      // Bloquear produtos de loja diferente
      if (state.businessId && state.businessId !== product.businessId) {
        // Lançar ação para mostrar dialog de confirmação no componente
        return;
      }

      const existing = state.items.find(i => i.productId === product.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({ productId: product.id, product, quantity, unitPrice: product.price });
        state.businessId = product.businessId;
      }

      state.itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
      state.total = state.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      storage.set('cart', JSON.stringify(state));
    },
    removeItem(state, action: PayloadAction<string>) {
      state.items = state.items.filter(i => i.productId !== action.payload);
      if (state.items.length === 0) state.businessId = null;
      state.itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
      state.total = state.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    },
    clearCart(state) {
      state.items = [];
      state.businessId = null;
      state.itemCount = 0;
      state.total = 0;
      storage.delete('cart');
    },
  },
});

export const { addItem, removeItem, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
```

---

## Telas Principais

### HomeScreen
```typescript
// Carrega em paralelo com RTK Query:
// - Banners/promoções (anúncios slot 'hero')
// - Categorias (ScrollView horizontal)
// - Empresas em destaque (FlatList horizontal)
// - Últimos classificados (FlatList horizontal)
// - Últimas vagas (FlatList vertical)

// Pull-to-refresh em toda a tela
// Skeleton loading para cada seção
```

### BusinessDetailScreen
```typescript
// Seções (ScrollView vertical):
// 1. Header: foto de capa + logo + nome + rating + botão WhatsApp
// 2. Ações rápidas: [Ligar] [WhatsApp] [Como chegar] [Favoritar]
// 3. Promoções ativas (carrossel horizontal)
// 4. Sobre: descrição + horários de funcionamento
// 5. Localização: mapa estático + endereço
// 6. Catálogo: grid de produtos (se plano ativo)
// 7. Avaliações: lista de reviews com rating
// 8. Relacionados: outras empresas da mesma categoria
```

### SearchScreen
```typescript
// Input sempre focado ao abrir
// Busca com debounce de 300ms
// Tabs de resultado: Empresas | Classificados | Vagas
// Filtros rápidos por categoria (chips horizontais)
// Histórico de buscas recentes (MMKV)
// Estado vazio com sugestões de categorias populares
```

### CartScreen
```typescript
// Lista de items com swipe-to-delete
// Editor de quantidade (+ e -)
// Resumo: subtotal + taxa de entrega + total
// Input para cupom de desconto
// Botão grande "Finalizar pedido"
// Aviso se negócio fechado no momento

// Se carrinho vazio: EmptyState com botão para a home
```

### CheckoutScreen
```typescript
// Passo 1: Confirmar endereço de entrega ou "Retirar na loja"
// Passo 2: Selecionar forma de pagamento
//   - PIX (gera QR code na próxima tela)
//   - Cartão de crédito/débito (via MercadoPago SDK)
//   - Dinheiro na entrega (informar troco necessário)
// Passo 3: Confirmar e fazer pedido
// → Navega para OrderDetailScreen com status PENDING
```

### OrderDetailScreen
```typescript
// Mostra status atual com timeline visual:
// ⏳ Aguardando confirmação
// ✅ Confirmado
// 👨‍🍳 Sendo preparado
// 🚚 Saiu para entrega / 🏪 Pronto para retirada
// ✅ Entregue

// Polling a cada 30s (ou WebSocket se conectado)
// Lista de itens do pedido
// Informações de pagamento
// Botão de cancelamento (apenas se PENDING)
// Botão "Avaliar pedido" (após DELIVERED)
```

---

## Notificações Push

```typescript
// utils/notifications.ts
import messaging from '@react-native-firebase/messaging';

export async function setupPushNotifications() {
  // Pedir permissão
  const authStatus = await messaging().requestPermission();
  const enabled = authStatus === messaging.AuthorizationStatus.AUTHORIZED;
  if (!enabled) return;

  // Obter token e enviar ao backend
  const fcmToken = await messaging().getToken();
  await api.post('/users/me/push-token', { token: fcmToken });

  // Escutar notificações em foreground
  messaging().onMessage(async remoteMessage => {
    showLocalNotification({
      title: remoteMessage.notification?.title,
      body: remoteMessage.notification?.body,
      data: remoteMessage.data,
    });
  });
}

// Notificações que o app pode receber:
// order:status     → "Seu pedido está sendo preparado"
// order:ready      → "Seu pedido está pronto! 🎉"
// promotion:new    → "Nova promoção em [loja favorita]"
// listing:expired  → "Seu anúncio expira em 3 dias"
```

---

## Tema e Design System

```typescript
// theme/colors.ts
export const colors = {
  primary: '#2563EB',
  primaryLight: '#DBEAFE',
  primaryDark: '#1E3A5F',
  secondary: '#16A34A',
  secondaryLight: '#DCFCE7',
  accent: '#D97706',
  danger: '#DC2626',
  warning: '#F59E0B',
  success: '#22C55E',

  // Neutros
  white: '#FFFFFF',
  black: '#111827',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray400: '#9CA3AF',
  gray600: '#4B5563',
  gray800: '#1F2937',

  // Texto
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textDisabled: '#9CA3AF',
};

// theme/typography.ts
export const typography = {
  h1: { fontSize: 28, fontWeight: '700', lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '700', lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600', lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  bodySmall: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  button: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
};

// theme/spacing.ts
export const spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48
};
```

---

## Storage com MMKV

```typescript
// utils/storage.ts
import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV({ id: 'vc-storage' });

// Helpers tipados
export const storageUtils = {
  setToken: (token: string) => storage.set('accessToken', token),
  getToken: () => storage.getString('accessToken'),
  setRefreshToken: (token: string) => storage.set('refreshToken', token),
  getRefreshToken: () => storage.getString('refreshToken'),
  setCity: (citySlug: string) => storage.set('citySlug', citySlug),
  getCity: () => storage.getString('citySlug'),
  clearAuth: () => {
    storage.delete('accessToken');
    storage.delete('refreshToken');
  },
};
```

---

## Formatadores

```typescript
// utils/formatters.ts
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const formatCurrency = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatDate = (date: string | Date): string =>
  format(new Date(date), "d 'de' MMMM 'de' yyyy", { locale: ptBR });

export const formatRelativeTime = (date: string | Date): string =>
  formatDistanceToNow(new Date(date), { addSuffix: true, locale: ptBR });

export const formatPhone = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) return `(${cleaned.slice(0,2)}) ${cleaned.slice(2,7)}-${cleaned.slice(7)}`;
  if (cleaned.length === 10) return `(${cleaned.slice(0,2)}) ${cleaned.slice(2,6)}-${cleaned.slice(6)}`;
  return phone;
};

export const openWhatsApp = (phone: string, message?: string) => {
  const cleaned = phone.replace(/\D/g, '');
  const msg = message ? encodeURIComponent(message) : '';
  Linking.openURL(`https://wa.me/55${cleaned}${msg ? `?text=${msg}` : ''}`);
};
```

---

## Ordem de Implementação

### Sprint 1 (Semanas 1–2): Navegação e Auth
1. Setup React Native no monorepo
2. Navegação completa (estrutura vazia de todas as telas)
3. Telas de auth (Login, Registro, Recuperar senha)
4. RTK Query base + slice de auth
5. MMKV storage + persistência de token

### Sprint 2 (Semanas 3–4): Home e Empresas
1. HomeScreen com todos os componentes
2. BusinessListScreen com filtros
3. BusinessDetailScreen completo
4. SearchScreen com debounce
5. Integração com API real

### Sprint 3 (Semanas 5–6): Carrinho e Pedidos
1. CartScreen com MMKV persistence
2. CheckoutScreen com MercadoPago
3. OrdersScreen e OrderDetailScreen
4. WebSocket para status de pedido em tempo real

### Sprint 4 (Semanas 7–8): Features Complementares
1. Classificados (lista + detalhe)
2. Vagas (lista + detalhe + candidatura)
3. Perfil do usuário e edição
4. Favoritos

### Sprint 5 (Semanas 9–10): Polimento
1. Push notifications (Firebase)
2. Deep linking
3. Biometria (login com digital)
4. Performance (memoização, lazy loading)
5. Testes dos fluxos críticos
