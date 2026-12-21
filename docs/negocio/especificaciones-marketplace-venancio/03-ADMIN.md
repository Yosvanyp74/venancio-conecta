# 03 — Painel Admin (Next.js 14+)

> Painel para Super Admins e City Admins. Gerencia cidades, comerciantes, conteúdo e métricas da plataforma.
> Leia `00-PROJECT-OVERVIEW.md` antes deste arquivo.

---

## Quem usa este painel

| Role | O que pode fazer |
|------|-----------------|
| `SUPER_ADMIN` | Tudo — criar cidades, ver métricas globais, gerenciar admins |
| `CITY_ADMIN` | Gerenciar comerciantes e conteúdo da sua cidade |

---

## Stack

```
Framework:    Next.js 14+ (App Router)
Estilos:      Tailwind CSS + Shadcn/ui
Tabelas:      TanStack Table v8
Gráficos:     Recharts
Estado:       Zustand
Data:         TanStack Query v5
Auth:         NextAuth.js v5 (roles protegidos)
Formulários:  React Hook Form + Zod
Datas:        date-fns
Export:       xlsx (Excel) + @react-pdf/renderer (PDF)
Upload:       Upload direto para S3/R2 via presigned URL
```

---

## Estrutura de Pastas

```
apps/admin/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                        ← redireciona para /dashboard
│   ├── login/page.tsx
│   │
│   └── (protected)/
│       ├── layout.tsx                  ← sidebar + header + auth check
│       │
│       ├── dashboard/page.tsx          ← métricas gerais da plataforma
│       │
│       ├── cities/
│       │   ├── page.tsx                ← lista de cidades
│       │   ├── new/page.tsx
│       │   └── [id]/
│       │       ├── page.tsx            ← editar cidade (settings, branding)
│       │       └── admins/page.tsx     ← admins da cidade
│       │
│       ├── businesses/
│       │   ├── page.tsx                ← lista geral de comerciantes
│       │   ├── [id]/page.tsx           ← ver/editar comerciante
│       │   └── pending/page.tsx        ← aguardando aprovação
│       │
│       ├── users/
│       │   ├── page.tsx
│       │   └── [id]/page.tsx
│       │
│       ├── listings/
│       │   ├── page.tsx                ← todos os classificados
│       │   └── pending/page.tsx        ← aguardando moderação
│       │
│       ├── jobs/
│       │   └── page.tsx
│       │
│       ├── orders/
│       │   └── page.tsx                ← overview de pedidos da plataforma
│       │
│       ├── ads/
│       │   ├── page.tsx                ← anúncios/publicidade
│       │   └── [id]/page.tsx
│       │
│       ├── categories/
│       │   ├── page.tsx
│       │   └── new/page.tsx
│       │
│       ├── analytics/
│       │   ├── page.tsx                ← overview de analytics
│       │   ├── revenue/page.tsx
│       │   ├── businesses/page.tsx
│       │   └── users/page.tsx
│       │
│       ├── reports/
│       │   └── page.tsx                ← gerar e exportar relatórios
│       │
│       └── settings/
│           ├── page.tsx                ← configurações globais
│           └── plans/page.tsx          ← planos e preços
│
├── components/
│   ├── ui/                             ← Shadcn/ui
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── UserMenu.tsx
│   │   └── Breadcrumbs.tsx
│   ├── dashboard/
│   │   ├── StatsCard.tsx
│   │   ├── RevenueChart.tsx
│   │   ├── BusinessesChart.tsx
│   │   ├── UsersChart.tsx
│   │   ├── TopCities.tsx
│   │   └── RecentActivity.tsx
│   ├── businesses/
│   │   ├── BusinessesTable.tsx
│   │   ├── BusinessDetail.tsx
│   │   ├── ApproveBusiness.tsx
│   │   └── ChangePlanDialog.tsx
│   ├── users/
│   │   ├── UsersTable.tsx
│   │   └── UserDetail.tsx
│   ├── listings/
│   │   ├── ListingsTable.tsx
│   │   └── ModerationActions.tsx
│   ├── analytics/
│   │   ├── DateRangePicker.tsx
│   │   ├── MetricsGrid.tsx
│   │   ├── LineChart.tsx
│   │   ├── BarChart.tsx
│   │   └── PieChart.tsx
│   ├── reports/
│   │   ├── ReportBuilder.tsx
│   │   └── ExportButton.tsx
│   └── common/
│       ├── DataTable.tsx               ← tabela genérica TanStack Table
│       ├── FilterBar.tsx
│       ├── StatusBadge.tsx
│       ├── ConfirmDialog.tsx
│       ├── ImageUpload.tsx
│       └── EmptyState.tsx
│
├── lib/
│   ├── api/
│   │   ├── client.ts
│   │   ├── cities.ts
│   │   ├── businesses.ts
│   │   ├── users.ts
│   │   ├── analytics.ts
│   │   └── reports.ts
│   ├── hooks/
│   │   └── usePermissions.ts
│   └── utils/
│       ├── export.ts                   ← funções de exportação Excel/PDF
│       └── formatters.ts
│
├── middleware.ts                       ← protege todas as rotas /protected
├── next.config.ts
└── package.json
```

---

## Variáveis de Ambiente (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api

NEXTAUTH_URL=http://localhost:3002
NEXTAUTH_SECRET=your-admin-nextauth-secret

# Apenas roles SUPER_ADMIN e CITY_ADMIN têm acesso
ADMIN_ROLES=SUPER_ADMIN,CITY_ADMIN
```

---

## Layout Protegido

```typescript
// app/(protected)/layout.tsx
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session) redirect('/login');
  if (!['SUPER_ADMIN', 'CITY_ADMIN'].includes(session.user.role)) {
    redirect('/login?error=unauthorized');
  }

  return (
    <div className="flex h-screen">
      <Sidebar role={session.user.role} cityId={session.user.cityId} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header user={session.user} />
        <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
}
```

---

## Sidebar — Navegação por Role

```typescript
// components/layout/Sidebar.tsx
const SUPER_ADMIN_MENU = [
  { label: 'Dashboard',    icon: LayoutDashboard, href: '/dashboard' },
  { label: 'Cidades',      icon: MapPin,          href: '/cities' },
  { label: 'Comerciantes', icon: Store,           href: '/businesses' },
  { label: 'Usuários',     icon: Users,           href: '/users' },
  { label: 'Classificados',icon: Tag,             href: '/listings' },
  { label: 'Empregos',     icon: Briefcase,       href: '/jobs' },
  { label: 'Pedidos',      icon: ShoppingBag,     href: '/orders' },
  { label: 'Publicidade',  icon: Megaphone,       href: '/ads' },
  { label: 'Categorias',   icon: Grid,            href: '/categories' },
  { label: 'Analytics',    icon: BarChart2,       href: '/analytics' },
  { label: 'Relatórios',   icon: FileText,        href: '/reports' },
  { label: 'Configurações',icon: Settings,        href: '/settings' },
];

const CITY_ADMIN_MENU = [
  // Igual, mas sem 'Cidades', 'Configurações' e 'Planos'
  // Todos os dados filtrados automaticamente pela cidade do admin
];
```

---

## Dashboard Principal (`/dashboard`)

### Métricas do topo (cards)
```
Total de Cidades ativas
Total de Comerciantes (crescimento % vs mês anterior)
Total de Usuários registrados
MRR — Receita Mensal Recorrente
```

### Gráficos
```
Receita por mês (últimos 12 meses) — LineChart
Novos comerciantes por mês — BarChart
Distribuição por plano — PieChart (Grátis / Básico / Profissional / Marketplace)
Top 5 cidades por receita — BarChart horizontal
```

### Alertas e ações pendentes
```
Comerciantes aguardando aprovação — link direto
Classificados para moderar
Anúncios aguardando aprovação
```

---

## Componente DataTable (TanStack Table)

```typescript
// components/common/DataTable.tsx
import {
  useReactTable, getCoreRowModel, getPaginationRowModel,
  getSortedRowModel, getFilteredRowModel, ColumnDef, flexRender
} from '@tanstack/react-table';

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({ data, columns, totalCount, page, pageSize, onPageChange, isLoading, onRowClick }: DataTableProps<T>) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,   // paginação server-side
    rowCount: totalCount,
  });

  if (isLoading) return <TableSkeleton />;

  return (
    <div className="rounded-md border bg-white">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map(headerGroup => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <TableHead key={header.id}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map(row => (
            <TableRow
              key={row.id}
              className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
              onClick={() => onRowClick?.(row.original)}
            >
              {row.getVisibleCells().map(cell => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <PaginationControls
        page={page}
        totalPages={Math.ceil(totalCount / pageSize)}
        onPageChange={onPageChange}
      />
    </div>
  );
}
```

---

## Gestão de Comerciantes

### Colunas da tabela
```typescript
const businessColumns: ColumnDef<Business>[] = [
  { accessorKey: 'logo', header: '', cell: ({ row }) => <BusinessLogo src={row.original.logoUrl} /> },
  { accessorKey: 'name', header: 'Nome', enableSorting: true },
  { accessorKey: 'category.name', header: 'Categoria' },
  { accessorKey: 'city.name', header: 'Cidade' },
  { accessorKey: 'plan', header: 'Plano', cell: ({ row }) => <PlanBadge plan={row.original.plan} /> },
  { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  { accessorKey: 'createdAt', header: 'Cadastrado em', cell: ({ row }) => formatDate(row.original.createdAt) },
  {
    id: 'actions',
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => router.push(`/businesses/${row.original.id}`)}>Ver detalhes</DropdownMenuItem>
          <DropdownMenuItem onClick={() => openChangePlanDialog(row.original)}>Alterar plano</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => toggleStatus(row.original)} className="text-red-600">
            {row.original.status === 'ACTIVE' ? 'Suspender' : 'Reativar'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }
];
```

---

## Analytics — Gráficos com Recharts

```typescript
// components/analytics/LineChart.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface RevenueChartProps {
  data: { month: string; revenue: number; businesses: number }[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
        <YAxis tickFormatter={v => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} />
        <Tooltip formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Receita']} />
        <Legend />
        <Line type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2} dot={{ r: 4 }} name="Receita" />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

---

## Exportação de Relatórios

```typescript
// lib/utils/export.ts
import * as XLSX from 'xlsx';

export function exportToExcel<T extends Record<string, unknown>>(
  data: T[],
  columns: { key: keyof T; label: string }[],
  filename: string
) {
  const rows = data.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach(col => { obj[col.label] = row[col.key]; });
    return obj;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Dados');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

// Uso:
exportToExcel(businesses, [
  { key: 'name', label: 'Nome' },
  { key: 'plan', label: 'Plano' },
  { key: 'city', label: 'Cidade' },
  { key: 'status', label: 'Status' },
  { key: 'createdAt', label: 'Cadastrado em' },
], 'comerciantes-venancio-conecta');
```

---

## Gestão de Categorias

```typescript
// Categorias com suporte a ícones SVG
interface Category {
  id: string;
  name: string;
  slug: string;
  iconUrl: string;
  color: string;       // hex — usado no frontend como cor de fundo
  parentId?: string;   // hierarquia (subcategorias)
  isActive: boolean;
  _count: { businesses: number; listings: number };
}
```

---

## Moderação de Conteúdo

### Classificados
```typescript
// Ações disponíveis por status
const MODERATION_ACTIONS = {
  PENDING:  ['APPROVE', 'REJECT'],
  ACTIVE:   ['SUSPEND'],
  SUSPENDED:['REACTIVATE', 'REMOVE'],
};

// Componente de ação rápida
function ModerationActions({ listing }: { listing: Listing }) {
  const actions = MODERATION_ACTIONS[listing.status] || [];
  return (
    <div className="flex gap-2">
      {actions.includes('APPROVE') && (
        <Button size="sm" variant="default" onClick={() => moderate(listing.id, 'APPROVE')}>
          Aprovar
        </Button>
      )}
      {actions.includes('REJECT') && (
        <Button size="sm" variant="destructive" onClick={() => moderate(listing.id, 'REJECT')}>
          Reprovar
        </Button>
      )}
    </div>
  );
}
```

---

## Configurações de Cidade

```typescript
// O SUPER_ADMIN configura cada cidade:
interface CitySettings {
  name: string;
  slug: string;
  state: string;
  logoUrl: string;
  primaryColor: string;         // cor primária do tema
  secondaryColor: string;
  domain?: string;              // domínio customizado (ex: venancio.venancioconecta.com.br)
  contactEmail: string;
  isActive: boolean;
  features: {
    marketplace: boolean;       // ativar/desativar marketplace
    jobs: boolean;
    listings: boolean;
    delivery: boolean;
  };
  plans: {                      // valores dos planos para esta cidade
    basic: number;
    professional: number;
    marketplace: number;
  };
}
```

---

## Ordem de Implementação

### Sprint 1 (Semanas 1–2): Base
1. Setup Next.js com layout protegido (sidebar + header)
2. Login com NextAuth.js (roles SUPER_ADMIN, CITY_ADMIN)
3. Componente DataTable genérico
4. Dashboard com cards de métricas estáticas

### Sprint 2 (Semanas 3–4): Gestão Core
1. CRUD de Cidades
2. Listagem e gestão de Comerciantes
3. Listagem de Usuários
4. Aprovação e moderação de conteúdo

### Sprint 3 (Semanas 5–6): Analytics e Relatórios
1. Gráficos de receita e crescimento (Recharts)
2. Métricas por cidade
3. Exportação Excel e PDF
4. Filtros de data e comparações

### Sprint 4 (Semanas 7–8): Features Avançadas
1. Gestão de publicidade/anúncios
2. Configurações de planos e preços
3. Gestão de categorias com ícones
4. Notificações em tempo real (WebSocket)
