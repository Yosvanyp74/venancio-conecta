# Venancio Conecta — Super App Local

Super App para ciudad local que centraliza marketplace, directorio de negocios, bolsa de trabajo, eventos comunitarios, cupones, chat en tiempo real y más.

## Stack Tecnológico

| Componente | Tecnología | Puerto |
|---|---|---|
| Backend API | NestJS 10 + PostgreSQL 15 + Prisma + Redis | 3001 |
| Web Client | Next.js 14 (App Router) + Tailwind + shadcn/ui | 3000 |
| Web Admin | Next.js 14 + Tailwind + Recharts + TanStack Table | 3002 |
| Mobile | React Native (Expo) + React Navigation | — |

## Requisitos Previos

- **Node.js** 18+ (recomendado 20 LTS)
- **npm** 9+
- **Docker** y **Docker Compose**
- **Git**

## Inicio Rápido

### 1. Levantar servicios (PostgreSQL + Redis)

```bash
docker compose up -d
```

### 2. Configurar variables de entorno

```bash
cp apps/backend/.env.example apps/backend/.env
```

### 3. Instalar dependencias e inicializar la base de datos

```bash
cd apps/backend
npm install
npx prisma migrate dev --name init
npx prisma db seed
```

### 4. Iniciar el backend en modo desarrollo

```bash
npm run start:dev
```

La API estará disponible en `http://localhost:3001/api`

## Estructura del Proyecto

```
venancio-conecta/
├── apps/
│   ├── backend/        # NestJS API
│   ├── web-client/     # Next.js (usuarios)
│   ├── web-admin/      # Next.js (admin)
│   ├── web-business/   # Next.js (panel del comerciante)
│   └── mobile/         # React Native (Expo)
├── packages/
│   ├── types/          # Tipos TS compartidos (alias @shared/types)
│   ├── brand/          # Tokens de color y logo
│   ├── i18n/           # Traducciones pt/es
│   └── assets/         # Iconos de categorías
├── docs/               # Documentación del proyecto
├── docker-compose.yml  # PostgreSQL + Redis para desarrollo
└── README.md
```

## Licencia

Proyecto privado — Todos los derechos reservados.
