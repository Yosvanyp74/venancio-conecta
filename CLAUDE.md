# Venancio Conecta

Super app para una ciudad local: marketplace, directorio de negocios, bolsa de trabajo, eventos, cupones, chat en tiempo real y notificaciones. Proyecto en español; la UI soporta i18n.

## Gestor de paquetes

**Usar siempre pnpm** (no npm ni yarn). No crear `package-lock.json` ni `yarn.lock`; cada paquete tiene su propio `pnpm-lock.yaml` (no hay workspace en la raíz).

## Estructura

| Carpeta | Stack | Puerto |
|---|---|---|
| `backend/` | NestJS 11, Prisma 6, PostgreSQL, Redis, Bull, Socket.IO | 3001 (prefijo `/api`, Swagger) |
| `web-client/` | Next.js 14 (App Router), Tailwind, Zustand, react-query | 3000 |
| `web-admin/` | Next.js 14, Tailwind, Recharts, TanStack Table | 3002 |
| `mobile/` | Expo 54, React Native 0.81, React Navigation | n/a |
| `shared/types/` | Tipos TS compartidos por dominio (auth, listings, jobs...) | n/a |
| `packages/i18n/` | Traducciones compartidas | n/a |
| `docs/` | Especificaciones originales por componente (`*_instructions.md`, `prisma_schema.txt`) | n/a |
| `openapi.json` | Especificación de la API | n/a |

## Comandos

Infraestructura (Postgres 17 en 5432, Redis 7 en host 6380):

```bash
docker compose up -d
```

Backend (`cd backend`; requiere `.env` copiado de `.env.example`):

```bash
pnpm install
pnpm prisma migrate dev     # migraciones
pnpm prisma db seed         # datos iniciales (prisma/seed.ts)
pnpm start:dev              # watch
pnpm lint | pnpm test | pnpm test:e2e | pnpm build
pnpm prisma:studio
```

Webs: `cd web-client` o `cd web-admin`, luego `pnpm install && pnpm dev` (también `build`, `lint` en web-client).

Mobile: `cd mobile && pnpm install && pnpm start` (`pnpm ios` / `pnpm android` compilan app nativa).

## Backend

- Módulos en `backend/src/modules/`: admin, auth, businesses, categories, coupons, events, jobs, listings, messages, notifications, payments, reports, reviews, search, uploads, users. Cada uno con controller/service/dto.
- Código transversal en `src/common` (guards, decorators, filters, interceptors, pipes, utils); config tipada en `src/config`.
- Esquema de datos en `backend/prisma/schema.prisma`: tras cambiarlo, crear migración con `pnpm prisma migrate dev` y mantener `seed.ts` coherente.
- Auth con JWT + Passport; validación con class-validator.
- Las subidas locales van a `backend/uploads/` (no versionar contenido real).

## Mobile

Pantallas en `src/screens/<dominio>`, navegación en `src/navigation`, estado en `src/store` (Zustand), llamadas HTTP en `src/api` (axios + react-query), iconos de categoría en `src/utils/categoryIcons.ts`. La web usa el equivalente en `web-client/src/components/categories/categoryIconMap.ts`: mantener ambos mapas alineados.

## Identidad visual

Fuente única de color en `shared/brand/tokens.js`: **Erva** (verde yerba mate, primario), **Cuia** (ámbar, acento) y neutros cálidos (`neutral`: crema → carbón). Los consumen `mobile/src/theme`, `web-client/tailwind.config.js` y `web-admin/tailwind.config.js` (donde `primary`, `accent` y `gray` apuntan a estos tokens). Para cambiar la paleta se edita solo ese archivo. No usar colores crudos de Tailwind (`blue-*`, `purple-*`) ni hex sueltos, salvo los de marcas sociales.

Logo (pin con dos hojas) en `shared/brand/logo/*.svg`; los PNG de `mobile/assets` se generan desde ahí con ImageMagick. La ciudad (`brand.defaultCity`, coordenadas) es un parámetro del tema para poder expandir a otras ciudades.

## i18n

Idioma por defecto `pt` (Brasil), también `es`. Traducciones en `packages/i18n/locales/{es,pt}/*.json`; el namespace `mobile` es de la app móvil y `web` de las webs. Claves con punto: `t('mobile.login.title')`, `t('web.jobs.title')`. Toda cadena nueva va en **ambos** idiomas; los esquemas zod se construyen con `t` (ver `makeLoginSchema`).

## Equipo del admin

No hay servicio de correo: `POST /admin/team/invitations` crea la invitación y devuelve un enlace (`/register?invite=TOKEN&email=…`) que el admin comparte a mano. El token solo sirve para ese email, vence a los 7 días y al registrarse con él el usuario recibe el rol. Los ajustes de plataforma viven en `system_config` (clave `platform.settings`) y los lee `SettingsService` (caché en Redis, se invalida al guardar). Hoy se aplican `autoApproveListings` (si es `false`, las publicaciones nuevas quedan en `PENDING_APPROVAL`) y `maxImagesPerListing`; `GET /settings/public` expone los datos públicos. Un ajuste nuevo solo debe aparecer en el panel si el backend lo aplica.

## Errores

Nunca tragar errores en silencio: en móvil usar `ErrorState` (listas/detalle) o `Alert`; en web-client `ErrorMessage` o `notifyError`; en web-admin `notifyError` (toast global).

## Convenciones

- Al añadir o cambiar un endpoint, actualizar los tipos en `shared/types/` y los clientes de `mobile/src/api` y web que lo consuman.
- Textos de UI vía i18n, no hardcodeados.
- Credenciales de `docker-compose.yml` son solo para desarrollo local.
- El proyecto se desarrolló antes con Codex; el historial de git es corto, así que conviene revisar `git status` antes de empezar.
