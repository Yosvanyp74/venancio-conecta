# 04 — Dashboard do Comerciante (Next.js 14+)

> Painel exclusivo para donos e funcionários de negócios. Gerenciam perfil, catálogo, pedidos, promoções e visualizam métricas da própria loja.
> Leia `00-PROJECT-OVERVIEW.md` antes deste arquivo.

---

## Quem usa este painel

| Role | O que pode fazer |
|------|-----------------|
| `BUSINESS_OWNER` | Acesso total ao negócio: editar perfil, produtos, pedidos, ver analytics, gerenciar plano |
| `BUSINESS_STAFF` | Gerenciar pedidos e atualizar estoque — sem acesso a planos e financeiro |

---

## Stack

```
Framework:    Next.js 14+ (App Router)
Estilos:      Tailwind CSS + Shadcn/ui
Tabelas:      TanStack Table v8
Gráficos:     Recharts
Estado:       Zustand (notificações, sidebar)
Data:         TanStack Query v5
Auth:         NextAuth.js v5
Formulários:  React Hook Form + Zod
Real-time:    Socket.io-client (novos pedidos)
Upload:       Upload direto S3/R2 com preview
Drag&Drop:    @dnd-kit/core (reordenar produtos/fotos)
CSV:          papaparse (importar produtos)
Excel:        xlsx (exportar relatórios)
```

---

## Estrutura de Pastas

```
apps/dashboard/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                        ← redireciona para /overview
│   ├── login/page.tsx
│   ├── register/page.tsx               ← cadastro de novo comerciante
│   ├── onboarding/page.tsx             ← wizard de configuração inicial
│   │
│   └── (protected)/
│       ├── layout.tsx                  ← auth check + sidebar + header
│       │
│       ├── overview/page.tsx           ← visão geral do negócio (home)
│       │
│       ├── profile/
│       │   ├── page.tsx                ← editar perfil público da loja
│       │   ├── photos/page.tsx         ← galeria de fotos
│       │   └── hours/page.tsx          ← horários de funcionamento
│       │
│       ├── catalog/
│       │   ├── page.tsx                ← lista de produtos
│       │   ├── new/page.tsx
│       │   ├── [id]/page.tsx           ← editar produto
│       │   └── import/page.tsx         ← importar CSV
│       │
│       ├── orders/
│       │   ├── page.tsx                ← fila de pedidos em tempo real
│       │   └── [id]/page.tsx           ← detalhe do pedido
│       │
│       ├── promotions/
│       │   ├── page.tsx                ← promoções ativas
│       │   └── new/page.tsx
│       │
│       ├── jobs/
│       │   ├── page.tsx                ← vagas publicadas
│       │   ├── new/page.tsx
│       │   └── [id]/
│       │       ├── page.tsx            ← editar vaga
│       │       └── applications/page.tsx ← candidaturas recebidas
│       │
│       ├── analytics/
│       │   └── page.tsx                ← métricas da loja
│       │
│       ├── ads/
│       │   ├── page.tsx                ← anúncios contratados
│       │   └── new/page.tsx            ← contratar destaque
│       │
│       ├── reviews/
│       │   └── page.tsx                ← avaliações recebidas
│       │
│       └── settings/
│           ├── page.tsx                ← configurações gerais
│           ├── plan/page.tsx           ← plano atual + upgrade
│           ├── team/page.tsx           ← funcionários com acesso
│           ├── delivery/page.tsx       ← configurações de entrega
│           └── notifications/page.tsx  ← preferências de notificação
│
├── components/
│   ├── ui/                             ← Shadcn/ui
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── NotificationBell.tsx        ← tempo real via WebSocket
│   │   └── PlanBanner.tsx              ← banner de upgrade se plano limitado
│   ├── overview/
│   │   ├── StatsGrid.tsx
│   │   ├── OrdersToday.tsx
│   │   ├── RevenueChart.tsx
│   │   ├── TopProducts.tsx
│   │   └── QuickActions.tsx
│   ├── catalog/
│   │   ├── ProductsTable.tsx
│   │   ├── ProductForm.tsx
│   │   ├── ProductImageUpload.tsx
│   │   ├── StockBadge.tsx
│   │   ├── ImportCsvDialog.tsx
│   │   └── CategorySelect.tsx
│   ├── orders/
│   │   ├── OrdersBoard.tsx             ← kanban: pendente → confirmado → pronto
│   │   ├── OrderCard.tsx
│   │   ├── OrderDetail.tsx
│   │   ├── OrderStatusSelect.tsx
│   │   └── NewOrderAlert.tsx           ← toast com som ao receber pedido
│   ├── promotions/
│   │   ├── PromotionCard.tsx
│   │   └── PromotionForm.tsx
│   ├── profile/
│   │   ├── ProfileForm.tsx
│   │   ├── PhotosGallery.tsx           ← drag&drop para reordenar
│   │   ├── HoursEditor.tsx
│   │   └── MapPicker.tsx               ← selecionar localização no mapa
│   ├── analytics/
│   │   ├── DateRangePicker.tsx
│   │   ├── ViewsChart.tsx
│   │   ├── OrdersChart.tsx
│   │   ├── RevenueChart.tsx
│   │   └── ProductPerformance.tsx
│   └── common/
│       ├── DataTable.tsx
│       ├── ImageUpload.tsx
│       ├── ConfirmDialog.tsx
│       ├── StatusBadge.tsx
│       └── EmptyState.tsx
│
├── lib/
│   ├── api/
│   │   ├── client.ts
│   │   ├── business.ts                 ← dados do próprio negócio
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   ├── analytics.ts
│   │   └── promotions.ts
│   ├── hooks/
│   │   ├── useOrders.ts
│   │   ├── useNewOrderSound.ts         ← toca som ao receber novo pedido
│   │   └── useBusinessSocket.ts        ← conecta WebSocket do negócio
│   └── stores/
│       ├── notifications.store.ts
│       └── orders.store.ts
│
├── middleware.ts
├── next.config.ts
└── package.json
```

---

## Variáveis de Ambiente (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_WS_URL=http://localhost:3000

NEXTAUTH_URL=http://localhost:3003
NEXTAUTH_SECRET=your-dashboard-nextauth-secret
```

---

## Overview (Home do Comerciante)

### Cards de métricas (hoje)
```
Pedidos recebidos hoje     → com variação % vs ontem
Receita de hoje            → R$ formatado
Produtos em estoque baixo  → link direto para catálogo
Visualizações do perfil    → últimos 7 dias
```

### Gráfico de receita
- Últimos 30 dias — LineChart Recharts
- Comparativo com período anterior

### Pedidos do dia
- Lista dos últimos 5 pedidos com status visual
- Botão "Ver todos os pedidos"

### Ações rápidas
```
[ + Novo produto ]   [ + Promoção ]   [ Ver avaliações ]   [ Editar perfil ]
```

---

## Fila de Pedidos em Tempo Real

### Kanban de Pedidos
```typescript
// Colunas do board:
const COLUMNS = [
  { id: 'PENDING',  label: 'Aguardando',   color: 'yellow' },
  { id: 'CONFIRMED',label: 'Confirmado',    color: 'blue'   },
  { id: 'PREPARING',label: 'Preparando',   color: 'purple' },
  { id: 'READY',    label: 'Pronto',       color: 'green'  },
  { id: 'DELIVERED',label: 'Entregue',     color: 'gray'   },
];
```

### WebSocket — Receber novos pedidos
```typescript
// lib/hooks/useBusinessSocket.ts
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useOrdersStore } from '../stores/orders.store';
import { useNewOrderSound } from './useNewOrderSound';

export function useBusinessSocket(businessId: string, token: string) {
  const { addOrder, updateOrderStatus } = useOrdersStore();
  const playSound = useNewOrderSound();

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL!, {
      auth: { token },
    });

    socket.emit('subscribe:business', { businessId });

    socket.on('order:new', (order) => {
      addOrder(order);
      playSound();
      // Mostrar toast com nome do cliente e total
    });

    socket.on('order:cancelled', ({ orderId }) => {
      updateOrderStatus(orderId, 'CANCELLED');
    });

    return () => { socket.disconnect(); };
  }, [businessId, token]);
}
```

### Som de novo pedido
```typescript
// lib/hooks/useNewOrderSound.ts
export function useNewOrderSound() {
  return () => {
    const audio = new Audio('/sounds/new-order.mp3');
    audio.volume = 0.7;
    audio.play().catch(() => {
      // Browsers bloqueiam autoplay sem interação do usuário
      // Mostrar aviso para o comerciante clicar uma vez na página
    });
  };
}
```

### OrderCard
```typescript
interface OrderCardProps {
  order: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
}

// Exibe:
// - Número do pedido (#1234)
// - Nome do cliente
// - Itens resumidos (ex: "2x Pão Francês, 1x Leite")
// - Total em R$
// - Tempo desde o pedido (ex: "há 5 min")
// - Tipo: DELIVERY 🚚 | PICKUP 🏪
// - Botões de ação por status:
//   PENDING  → [Aceitar] [Recusar]
//   CONFIRMED → [Marcar como preparando]
//   PREPARING → [Pronto para entrega/retirada]
```

---

## Catálogo de Produtos

### Tabela de produtos
```typescript
const productColumns: ColumnDef<Product>[] = [
  { id: 'drag', cell: () => <DragHandle /> },              // drag&drop para reordenar
  { accessorKey: 'image', cell: ({ row }) => <ProductThumb src={row.original.imageUrl} /> },
  { accessorKey: 'name', header: 'Nome', enableSorting: true },
  { accessorKey: 'category', header: 'Categoria' },
  { accessorKey: 'price', header: 'Preço', cell: ({ row }) => formatCurrency(row.original.price) },
  { accessorKey: 'stock', header: 'Estoque', cell: ({ row }) => <StockBadge stock={row.original.stock} min={row.original.minStock} /> },
  { accessorKey: 'isActive', header: 'Ativo', cell: ({ row }) => <Switch checked={row.original.isActive} onCheckedChange={v => toggleProduct(row.original.id, v)} /> },
  { id: 'actions', cell: ({ row }) => <ProductActions product={row.original} /> },
];
```

### Formulário de produto
```typescript
const productSchema = z.object({
  name: z.string().min(2, 'Nome muito curto'),
  description: z.string().optional(),
  categoryId: z.string().uuid('Categoria inválida'),
  price: z.number().positive('Preço deve ser positivo'),
  compareAtPrice: z.number().positive().optional(),  // preço "de"
  stock: z.number().int().min(0),
  minStock: z.number().int().min(0).default(5),
  unit: z.enum(['UN', 'KG', 'G', 'L', 'ML', 'PCT', 'CX']),
  barcode: z.string().optional(),
  isActive: z.boolean().default(true),
  images: z.array(z.string().url()).min(1, 'Adicione pelo menos 1 foto'),
});
```

### Upload de imagem de produto
```typescript
// Fluxo: cliente → presigned URL → S3/R2 direto → confirmar URL no backend
async function uploadProductImage(file: File): Promise<string> {
  // 1. Pedir presigned URL ao backend
  const { uploadUrl, publicUrl } = await api.post('/storage/presigned-url', {
    filename: file.name,
    contentType: file.type,
    folder: 'products',
  });

  // 2. Upload direto ao S3/R2
  await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });

  // 3. Retornar URL pública
  return publicUrl;
}
```

### Importação de CSV
```typescript
// Formato esperado do CSV:
// nome,descrição,categoria,preço,estoque,código_barras
// Pão Francês,Pão fresco diário,Padaria,0.50,200,7891234567890

import Papa from 'papaparse';

function parseProductsCsv(file: File): Promise<ProductImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data }) => resolve(data as ProductImportRow[]),
      error: reject,
    });
  });
}
```

---

## Editor de Perfil da Loja

### Seções do formulário

**Informações básicas**
```
Nome do negócio *
Descrição (até 500 caracteres)
Categoria *
Telefone / WhatsApp *
Website (opcional)
```

**Localização**
```
CEP → autocomplete via ViaCEP API
Endereço, número, complemento
Bairro, cidade, estado
MapPicker → clicar no mapa para ajustar coordenadas precisas
```

**Links sociais**
```
Instagram, Facebook, TikTok, LinkedIn (opcionais)
```

**Horários de funcionamento**
```typescript
// Para cada dia da semana:
interface DayHours {
  day: 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM';
  isOpen: boolean;
  openTime: string;    // "08:00"
  closeTime: string;   // "18:00"
  hasLunchBreak?: boolean;
  lunchStart?: string;
  lunchEnd?: string;
}
```

### MapPicker
```typescript
// Usa @vis.gl/react-google-maps para selecionar localização
// Mostra mapa com pin arrastável
// Ao arrastar, atualiza lat/lng e endereço via reverse geocoding
```

---

## Promoções

```typescript
const promotionSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED', 'FREE_ITEM', 'CUSTOM']),
  discountValue: z.number().positive().optional(),
  startDate: z.date(),
  endDate: z.date(),
  isActive: z.boolean().default(true),
});

// Exemplos de promoções:
// - "20% de desconto em todos os pães na sexta-feira"
// - "Compre 2 leve 3 nas cervejas"
// - "Frete grátis acima de R$ 50"
```

---

## Analytics da Loja

### Métricas disponíveis

```
📊 Visitas ao perfil      → por dia / semana / mês
📞 Cliques no WhatsApp    → intenção de contato
🛒 Pedidos recebidos      → por período
💰 Receita                → por período
⭐ Avaliação média         → evolução ao longo do tempo
👁 Impressões nos anúncios → se tiver anúncios ativos
🏆 Produtos mais vendidos  → ranking por quantidade e receita
```

### DateRangePicker
```typescript
// Períodos pré-definidos:
const PRESETS = [
  { label: 'Hoje',           days: 0 },
  { label: 'Últimos 7 dias', days: 7 },
  { label: 'Este mês',       days: 30 },
  { label: 'Últimos 3 meses',days: 90 },
  { label: 'Este ano',       days: 365 },
];
// + seleção personalizada via calendário
```

---

## Gestão de Vagas

```typescript
const jobSchema = z.object({
  title: z.string().min(5),
  description: z.string().min(50),
  requirements: z.string().optional(),
  categoryId: z.string().uuid(),
  type: z.enum(['CLT', 'PJ', 'FREELANCE', 'INTERNSHIP', 'TEMPORARY']),
  modality: z.enum(['PRESENTIAL', 'REMOTE', 'HYBRID']),
  salaryMin: z.number().positive().optional(),
  salaryMax: z.number().positive().optional(),
  showSalary: z.boolean().default(true),
  benefits: z.array(z.string()).optional(),
  expiresAt: z.date(),
});
```

### Gerenciar candidaturas
```typescript
// Status das candidaturas:
enum ApplicationStatus {
  PENDING     // recebida, não visualizada
  VIEWED      // comerciante abriu o currículo
  INTERVIEW   // chamado para entrevista
  APPROVED    // contratado
  REJECTED    // não selecionado
}
```

---

## Plano e Upgrade

```typescript
// Página settings/plan
// Exibe plano atual com recursos usados vs. limites:
// Produtos: 12/30  [====-------] 40%
// Promoções: 2/5
// Fotos: 8/30

// Card de upgrade para plano superior
// Integração com MercadoPago para assinatura recorrente

const PLANS = {
  FREE:         { price: 0,   products: 5,   photos: 5,   promotions: 1 },
  BASIC:        { price: 49,  products: 30,  photos: 30,  promotions: 5 },
  PROFESSIONAL: { price: 129, products: -1,  photos: -1,  promotions: -1 }, // -1 = ilimitado
  MARKETPLACE:  { price: 249, products: -1,  photos: -1,  promotions: -1, hasOrders: true },
};
```

---

## Onboarding de Novo Comerciante

Wizard em 5 passos que roda na primeira vez após o cadastro:

```
Passo 1: Informações básicas (nome, categoria, telefone)
Passo 2: Localização (endereço + mapa)
Passo 3: Logo e fotos (pelo menos logo obrigatória)
Passo 4: Horários de funcionamento
Passo 5: Convite para adicionar primeiro produto ou promoção
```

```typescript
// Persistir progresso do onboarding
const useOnboarding = () => {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<Partial<OnboardingData>>({});

  const saveStep = (stepData: Partial<OnboardingData>) => {
    setData(prev => ({ ...prev, ...stepData }));
    setStep(prev => prev + 1);
  };

  const complete = async () => {
    await api.post('/businesses/mine/onboarding', data);
    router.push('/overview');
  };

  return { step, data, saveStep, complete };
};
```

---

## Notificações em Tempo Real

```typescript
// store: notifications.store.ts
interface NotificationsStore {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (n: Notification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

// Tipos de notificação para o comerciante:
// 🛒 'order:new'              → Novo pedido recebido
// 👤 'job:application:new'    → Nova candidatura
// ⭐ 'review:new'             → Nova avaliação
// ⚠️ 'product:low_stock'      → Produto com estoque baixo
// 📢 'plan:expiring'          → Plano próximo do vencimento
// ✅ 'plan:renewed'           → Plano renovado com sucesso
```

---

## Configurações de Entrega

```typescript
interface DeliverySettings {
  hasDelivery: boolean;
  deliveryFee: number;                // taxa de entrega em R$
  freeDeliveryAbove?: number;         // grátis acima de X
  deliveryRadiusKm: number;           // raio de entrega em km
  minOrderValue?: number;             // pedido mínimo
  estimatedTimeMin: number;           // tempo estimado mínimo
  estimatedTimeMax: number;           // tempo estimado máximo
  useSulGo: boolean;                  // usar integração SulGo
  hasPickup: boolean;                 // aceita retirada na loja
  pickupTime: number;                 // tempo estimado para retirada (minutos)
}
```

---

## Ordem de Implementação

### Sprint 1 (Semanas 1–2): Base
1. Setup Next.js com layout protegido
2. Login e registro de comerciante
3. Overview com dados mock/estáticos
4. Sidebar e navegação

### Sprint 2 (Semanas 3–4): Perfil e Catálogo
1. Editor de perfil completo (todas as seções)
2. Upload de logo e fotos com drag&drop
3. Editor de horários
4. MapPicker de localização
5. CRUD de produtos com upload de imagem

### Sprint 3 (Semanas 5–6): Pedidos
1. Kanban de pedidos
2. WebSocket para pedidos em tempo real
3. Som de novo pedido
4. Detalhe do pedido com ações de status
5. Histórico de pedidos

### Sprint 4 (Semanas 7–8): Features Comerciais
1. CRUD de promoções
2. CRUD de vagas e gestão de candidaturas
3. Anúncios / destaques (contratar)
4. Analytics com gráficos Recharts

### Sprint 5 (Semanas 9–10): Finalização
1. Onboarding wizard
2. Gestão de plano e upgrade
3. Gestão de equipe (staff)
4. Configurações de entrega
5. Notificações in-app
6. Importação de CSV de produtos
