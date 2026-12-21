# Venancio Conecta — Documento Mestre Técnico

> Plataforma de Economia Local para cidades médias do Brasil.
> Versão técnica fundacional — guia completo para desenvolvimento com IA.

---

## O que é este projeto

Venancio Conecta é uma plataforma **multi-tenant** que centraliza a economia digital de uma cidade: diretório de empresas, classificados, empregos, marketplace local com pedidos online, publicidade e logística integrada via SulGo.

O modelo de receita é **SaaS B2B2C**: comerciantes pagam planos mensais, a plataforma conecta eles com os cidadãos da cidade.

---

## Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                         USUÁRIOS FINAIS                         │
├───────────────┬──────────────────┬──────────────────────────────┤
│  Web Pública  │  App Móvel       │  Dashboards                  │
│  (Next.js)    │  (React Native)  │  Admin + Comerciante (Next)  │
└───────────────┴──────────────────┴──────────────────────────────┘
                           │
                    HTTPS + WebSocket
                           │
              ┌────────────────────────┐
              │      Backend API       │
              │   NestJS + Prisma      │
              │   REST + WebSockets    │
              └────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
   PostgreSQL           Redis             AWS S3 / R2
   (dados)              (cache/filas)     (imagens/arquivos)
```

---

## Aplicações do Monorepo

| App | Tecnologia | Porta | Usuário |
|-----|-----------|-------|---------|
| `apps/backend` | NestJS + Prisma | 3000 | Todos via API |
| `apps/web` | Next.js 14+ | 3001 | Cidadãos / compradores |
| `apps/admin` | Next.js 14+ | 3002 | Admins da plataforma |
| `apps/dashboard` | Next.js 14+ | 3003 | Comerciantes (lojistas) |
| `apps/mobile` | React Native | — | iOS + Android |

### Packages Compartilhados

| Package | Nome | Conteúdo |
|---------|------|----------|
| `packages/types` | `@vc/types` | Tipos TypeScript globais |
| `packages/validations` | `@vc/validations` | Schemas Zod compartilhados |
| `packages/utils` | `@vc/utils` | Funções utilitárias |
| `packages/constants` | `@vc/constants` | Enums e constantes |
| `packages/ui` | `@vc/ui` | Componentes React para web |

---

## Stack Tecnológico (100% JavaScript/TypeScript)

```
Linguagem:        TypeScript em tudo
Monorepo:         Turborepo + pnpm workspaces
Backend:          NestJS + Prisma + PostgreSQL
Web:              Next.js 14+ (App Router)
App Móvel:        React Native 0.73+
Banco de dados:   PostgreSQL 15+
Cache:            Redis 7+
Storage:          AWS S3 ou Cloudflare R2
Auth:             JWT (access + refresh tokens)
Real-time:        Socket.io
Email:            Nodemailer + templates React Email
Pagamentos:       MercadoPago + PIX
Push:             Firebase Cloud Messaging
Mapas:            React Native Maps + Google Maps JS API
Upload:           Multer (backend) + presigned URLs (S3)
Validação:        Zod + class-validator
ORM:              Prisma 5+
Tests:            Vitest + Jest + Testing Library
CI/CD:            GitHub Actions
Deploy:           Railway (backend) + Vercel (webs)
Containers:       Docker + Docker Compose (dev local)
```

---

## Modelo de Dados Principal (Entidades)

```
City                    → uma cidade = um tenant
  ├── Business          → comerciante/empresa na cidade
  │     ├── Product     → produto do catálogo
  │     ├── Order       → pedido recebido
  │     └── Ad          → anúncio pago de destaque
  ├── User              → cidadão da cidade
  │     ├── CartItem    → item no carrinho
  │     ├── Order       → pedido feito
  │     ├── Listing     → classificado publicado
  │     └── Application → candidatura a emprego
  ├── Category          → categoria de produto/serviço
  ├── Listing           → classificado
  ├── Job               → vaga de emprego
  └── Notification      → notificação de sistema
```

---

## Roles do Sistema

```typescript
enum Role {
  SUPER_ADMIN    // Dono da plataforma — acesso total
  CITY_ADMIN     // Admin de uma cidade específica
  BUSINESS_OWNER // Dono do negócio — dashboard próprio
  BUSINESS_STAFF // Funcionário do negócio
  CUSTOMER       // Cidadão / comprador
}
```

---

## Convenções de Desenvolvimento

### Idioma
- **Código**: inglês (variáveis, funções, comentários técnicos)
- **Textos de UI**: português brasileiro (todos os textos visíveis ao usuário)
- **Banco de dados**: inglês (nomes de tabelas e colunas em snake_case)

### Estrutura de Pastas (padrão em todos os apps)
```
src/
  modules/        → funcionalidades agrupadas por domínio
  common/         → código compartilhado dentro do app
  config/         → configurações de ambiente
  types/          → tipos locais do app
```

### Padrão de Resposta da API
```typescript
// Sucesso
{ data: T, message?: string }

// Erro
{ error: string, message: string, statusCode: number }

// Lista paginada
{ data: T[], total: number, page: number, limit: number, totalPages: number }
```

### Variáveis de Ambiente
Cada app tem seu próprio `.env`. Nunca commitar valores reais. Sempre ter `.env.example`.

---

## Fases de Desenvolvimento

### Fase 1 — MVP (Meses 1–4)
Diretório de empresas + Classificados + Empregos + Backend core

### Fase 2 — Marketplace (Meses 5–10)
Catálogos de produtos + Pedidos online + Pagamentos + App móvel completo

### Fase 3 — Escala (Meses 11+)
Multi-cidade + Analytics avançados + API pública + SaaS

---

## Como Usar Estes Documentos com IA

Cada arquivo `.md` deste conjunto é um **contexto completo** para um componente do sistema. Ao abrir um novo chat de IA para trabalhar em um componente específico:

1. Cole o conteúdo de `00-PROJECT-OVERVIEW.md` (este arquivo)
2. Cole o conteúdo do arquivo específico do componente (ex: `01-BACKEND.md`)
3. Descreva a tarefa específica que quer executar

Os documentos foram escritos para que a IA tenha contexto suficiente para gerar código funcional sem perguntas desnecessárias.

---

## Arquivos de Referência

| Arquivo | Componente |
|---------|-----------|
| `00-PROJECT-OVERVIEW.md` | Este arquivo — visão geral |
| `01-BACKEND.md` | NestJS + Prisma API |
| `02-WEB.md` | Next.js site público |
| `03-ADMIN.md` | Next.js painel administrativo |
| `04-DASHBOARD.md` | Next.js painel do comerciante |
| `05-MOBILE.md` | React Native app |
| `06-SCHEMA.md` | Schema Prisma completo |
| `07-MONOREPO.md` | Setup do monorepo |
