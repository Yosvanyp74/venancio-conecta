# Handoff: port de Marketplace_venancio → venancio-conecta

> Informe para la próxima sesión de Claude abierta en este repo. Escrito al cerrar la sesión que hizo el port
> (20/12/2026, trabajando desde `~/Dev/Marketplace_venancio`). **Nada está commiteado**: todo está en el working tree.
> Lee esto, luego `CLAUDE.md` (ya actualizado), y revisa `git status` antes de tocar nada.

## 1. Contexto

Había dos repos con la misma idea (super app de Venâncio Aires):

- `~/Dev/Marketplace_venancio`: monorepo pnpm (apps/backend, apps/web, apps/admin, **apps/dashboard**, apps/mobile), menos avanzado, pero con marketplace (productos/pedidos), panel del comerciante y modelo multi-ciudad, más los documentos de negocio.
- `~/Dev/venancio-conecta` (**este repo**): mucho más avanzado (NestJS 11, Prisma 6, i18n pt/es, marca, refresh tokens, etc.), pero sin marketplace.

Se decidió quedarse con **venancio-conecta** y traer 4 cosas: (1) modelos y lógica de productos/pedidos, (2) panel del comerciante, (3) multi-ciudad, (4) documentos de negocio. Todo eso está hecho y verificado. `Marketplace_venancio` no se modificó y puede archivarse.

## 2. ⚠️ Cambios del usuario que ya existían (no son del port, no revertir)

Antes del port ya había cambios sin commitear. Algunos de estos archivos los toqué después también:

- Modificados: `backend/src/common/utils/language.ts`, `backend/src/main.ts` (CORS para `http://10.43.101.186`), `backend/src/modules/{businesses,coupons,events,jobs,listings,messages,reviews}/*.controller.ts`, `backend/src/modules/uploads/uploads.service.ts` (heic…), `backend/src/prisma/prisma.service.ts`, `docker-compose.yml`.
- Sin seguimiento: `assets/`, `backend/uploads/`, `package.json` y `pnpm-lock.yaml` de la raíz.

Al commitear conviene separar los cambios del usuario de los del port, o preguntarle cómo prefiere hacerlo.

## 3. Base de datos

- **Backup previo al port**: `~/Dev/venancio-conecta-db-backup-antes-port-2026-12-20.sql` (pg_dump; la BD tenía 7 usuarios, 1 negocio y 9 anuncios).
- Migración nueva: `backend/prisma/migrations/20261220210000_marketplace_and_cities/` (generada con `prisma migrate diff` y aplicada con `prisma migrate deploy`, **no** con `migrate dev`, para no resetear). Incluye:
  - el seed de la ciudad `city_venancio_aires` (slug `venancio-aires`, isDefault);
  - el backfill de `cityId` en negocios, anuncios, eventos y usuarios;
  - `orders_number_seq` reiniciada en 1001.
- `seed.ts` actualizado y ejecutado: ciudad, comerciante y negocio demo con 5 productos.
- Credenciales del seed (solo desarrollo):
  - admin: `admin@venancioconecta.com` / `admin123456`
  - moderador: `moderador@venancioconecta.com` / `moderator123456`
  - usuario: `usuario@venancioconecta.com` / `user123456`
  - **comerciante**: `comercio@venancioconecta.com` / `comercio123456` (negocio `armazem-do-chimarrao`, VERIFIED, acepta pedidos)
- Datos de prueba que quedaron en la BD de desarrollo: pedidos #1001–#1005 (de los tests y de la prueba en el navegador) y negocio(s) de QA de los tests (p. ej. "Erva Mate Central QA").

## 4. Qué se hizo

### Backend (`backend/`)

- **Schema**:
  - Enums nuevos: `ProductUnit`, `OrderType`, `OrderStatus`. `PaymentMethod` gana `DEBIT_CARD` y `PIX`; `NotificationType` gana `NEW_ORDER` y `ORDER_UPDATE`.
  - Modelos nuevos: `City`, `Product`, `Order` (con `number` autoincremental), `OrderItem` (guarda una copia del nombre, la imagen y el precio de cada producto).
  - `cityId` en User, Business, Listing y Event.
  - Campos de marketplace en Business: `acceptsOrders`, `hasDelivery`, `hasPickup`, `deliveryFee`, `minOrderValue`, `deliveryRadiusKm`, `preparationMinutes`, `totalOrders`.
  - `Payment.orderId`.
- **Módulo `cities`** (global):
  - `GET /cities`, `/cities/current`, `/cities/:slug`, `/cities/admin/all` (ADMIN/MOD), `POST /cities` y `PATCH /cities/:id` (ADMIN).
  - Caché en memoria de 60 s.
  - Middleware `common/city/city-context.ts` para la cabecera `X-City` (AsyncLocalStorage).
- **Filtro por ciudad** en los `findAll` de businesses, listings, events, jobs y coupons, y en search. Al crear negocios, anuncios y eventos se asigna `cityId`.
- **Módulo `products`**: listado público y `manage/:businessId` (dueño, incluye inactivos), CRUD, `PATCH :id/stock {delta}` y borrado lógico.
- **Módulo `orders`**:
  - Rutas: `POST /orders`, `GET /orders/mine`, `/orders/admin/all`, `/orders/business/:id` (`?active=true`, `?status=`), `/orders/business/:id/summary` (resumen del panel: KPIs, serie de 30 días, más vendidos), `GET /orders/:id`, `PATCH /orders/:id/cancel` (cliente), `PATCH /orders/:id/status` (dueño).
  - Stock atómico, transiciones validadas con control de concurrencia optimista y cupones (PERCENTAGE / FIXED_AMOUNT / FREE_SHIPPING; BUY_X_GET_Y se rechaza).
  - Notificaciones en el idioma del destinatario.
  - Zona horaria `BUSINESS_TZ = 'America/Sao_Paulo'` fija.
- **Rutas de gestión del dueño** añadidas al final: `GET /coupons/manage/:businessId` y `GET /jobs/manage/:businessId`. Son necesarias porque los listados públicos solo muestran ACTIVE y no se quería exponer los pausados o cerrados.
- `businesses`: `GET /businesses/mine`; el DTO acepta los campos de marketplace y `logo`/`coverImage`.
- `uploads`: carpeta `products`.
- `main.ts`:
  - CORS para `BUSINESS_URL` (por defecto `http://localhost:4203`) y la cabecera `X-City` permitida.
  - Archivos estáticos en `/uploads/` y helmet con `crossOriginResourcePolicy: cross-origin`.
- `.env.example` gana `BUSINESS_URL`. El `.env` real no se tocó.
- **Bugs que ya existían y se corrigieron**:
  - `search.service.ts` daba 500 en toda búsqueda porque usaba campos inexistentes (`isActive`, `deadline`, `city` en eventos y empleos).
  - Las imágenes subidas daban 404 porque no se servían como estáticos.

### Panel del comerciante (`web-business/`, nuevo, puerto 4203)

- Next 14 + react-query + zustand + recharts. Base copiada de web-admin: tailwind con tokens de marca, i18n, toasts.
- Pantallas:
  - Login: exige que el usuario tenga al menos un negocio; si tiene varios, hay selector en la cabecera.
  - Resumen: KPIs, gráfico de 30 días, más vendidos y avisos si el negocio no está VERIFIED o no acepta pedidos.
  - Pedidos: tablero de 4 columnas con refresco cada 15 s, el título de la pestaña con el número de pendientes y Notification API opcional. Incluye historial paginado y modal de detalle con las acciones de `nextStatuses`, motivo de cancelación, notas internas y WhatsApp.
  - `orders/[id]`: destino de las notificaciones.
  - Productos: tabla, modal de alta/edición con fotos, stock con +/− y casilla de visible.
  - Cupones, Vagas (con candidaturas) y Configuración (pedidos online, horario `openingHours`, perfil, logo y portada).
- Tokens en localStorage: `business-token` y `business-refresh-token`.

### web-client

- Cabecera `X-City` (`NEXT_PUBLIC_CITY`).
- Pestaña **Catálogo** en `/businesses/[id]` cuando `acceptsOrders`.
- Carrito (zustand + localStorage, de un solo negocio; pide confirmación al cambiar de negocio) con icono en la cabecera.
- `/cart` con checkout: retirada o entrega, pago, dirección, teléfono, notas y cupón.
- `/orders` y `/orders/[id]`: seguimiento con refresco cada 20 s y botón de cancelar mientras está PENDING.
- El login acepta `?redirect=` (solo rutas internas).

### mobile

- Cabecera `X-City` (`EXPO_PUBLIC_CITY`).
- Pestaña de catálogo en BusinessDetail y botón "Ver carrinho" en la barra inferior.
- Pantallas `Cart` (con checkout), `MyOrders` y `OrderDetail`, registradas en los stacks Home, Search y Profile.
- Entrada "Meus pedidos" en Perfil y carrito persistido en AsyncStorage.

### web-admin

- Páginas **Pedidos** (`/orders`: filtros por estado, ciudad y búsqueda, incluida `#1001`) y **Cidades** (`/cities`: alta y edición con flags de módulos). Ambas en el sidebar.

### i18n

- Namespace nuevo **`marketplace`** (pt + es) registrado en `packages/i18n/index.ts`, más `navigation.adminNav.orders` y `.cities`.
- Script `node packages/i18n/check-keys.mjs`: comprueba las claves usadas en las 4 apps (incluidos los prefijos dinámicos) y la paridad pt/es. Hoy devuelve OK.

### Docs

- `docs/negocio/`: PDFs de negocio, guía de diseño y specs del otro repo, con un README que avisa de que las specs describen la otra arquitectura.
- `CLAUDE.md` actualizado: web-business, módulos nuevos, secciones *Marketplace (pedidos)* y *Multi-ciudad*, namespace `marketplace` y el script de i18n.

## 5. Verificación realizada

- `tsc --noEmit` limpio en backend (salvo `app.controller.spec.ts`, roto de antes), web-business, web-client, web-admin y mobile. `nest build` OK.
- Scripts E2E con curl contra la API: ciudades y filtro X-City, validaciones de pedido, flujo completo hasta DELIVERED con pago COMPLETED, cancelación con reposición de stock, permisos, resumen, admin, CRUD de productos, PATCH de negocio, búsqueda y llamadas del panel (perfil, horario, cupón con pausa, empleo cerrado, rutas `manage` con 403 para otros usuarios).
- En el navegador: login en el panel → resumen, productos y configuración; cliente en web-client → catálogo → carrito → pedido #1005 → aparece en el tablero del comerciante → "Aceitar pedido" → pasa a CONFIRMED.
- **No probado**: la app móvil en el simulador (solo typecheck) y la UI de web-admin en el navegador (solo typecheck; los endpoints sí se probaron).

## 6. Pendientes y problemas conocidos

1. **Pagos online**: no hay. El módulo `payments` solo tiene DTOs; el pago es offline. La spec del otro repo preveía Mercado Pago (Pix y tarjeta) con webhooks.
2. **Tiempo real**: no hay gateway WebSocket para pedidos; el panel y el cliente consultan periódicamente. Habría que emitir eventos por Socket.IO (ya está la dependencia).
3. `shared/types/` está vacío en la práctica: los tipos nuevos viven en cada app (`web-business/src/types`, `web-client/src/types`, `mobile/src/types`). CLAUDE.md pide actualizar `shared/types`; conviene decidir si se adopta de verdad.
4. Faltan tests de `orders` (máquina de estados, stock, cupones). No hay suite útil hoy.
5. `BUSINESS_TZ` está fija en `America/Sao_Paulo`; con ciudades fuera de BRT habría que llevarla a `City`.
6. Detalles cosméticos de UI:
   - En web-client el toast ("adicionado ao carrinho") tapa durante 5 s el botón "Ver carrinho" de la barra inferior.
   - En las páginas de negocio de web-client, la URL usa el id (no el slug).
7. Avisos que ya existían: hack de CORS `10.43.101.186` en `main.ts`, aviso de Nest "Duplicate DTO UpdateUserStatusDto" y `app.controller.spec.ts` que no compila.
8. App de comerciante en el móvil: no existe; la gestión es solo web (`web-business`).
9. En web-admin, el listado de negocios no muestra todavía la ciudad ni los campos de marketplace.

## 6 bis. Actualización (21/12/2026): qué se resolvió de la lista anterior

El port quedó commiteado en `ee80dc4`. Después se cerraron estos puntos (sin commitear al escribir esto):

- **(2) Tiempo real**: `OrdersGateway` con Socket.IO (ver CLAUDE.md) y su integración en web-business (tablero y resumen se actualizan en <2 s), web-client (detalle y lista de pedidos) y mobile (detalle y lista). Probado con sockets reales (`order:new`, `order:updated`, rechazo de tokens inválidos y de suscripción a negocios ajenos) y en el navegador con el panel abierto.
- **(4) Tests**: jest unitario para la máquina de estados, `OrdersService` (stock, cupones, validaciones, cancelación, transiciones), `CitiesService` (filtro `X-City`, caché, defecto), `OrdersGateway` y utilidades de zona horaria. 67 tests.
- **(5) Zona horaria**: `City.timezone` (migración `city_timezone`), editable en web-admin; el resumen del comerciante usa el día de la ciudad (antes el día del servidor para "hoy" y BRT fijo para la serie).
- **(6) Cosmético**: el toast de web-client ya no tapa la barra "Ver carrinho" (ahora arriba a la derecha).
- **(7) Avisos**: renombrado `UpdateUserStatusDto` del admin a `AdminUpdateUserStatusDto` (sin el aviso de DTO duplicado) y reescrito `app.controller.spec.ts`. El hack de CORS `10.43.101.186` se deja: es del usuario.
- **(9) web-admin**: el listado de negocios muestra ciudad y "Pedidos online", con filtro por ciudad si hay más de una. Probado en el navegador junto con Cidades (campo de zona horaria).
- También: `pattern` del slug en Cidades era una regex inválida con el flag `v` del navegador.

Siguen pendientes: (1) pagos online (requieren credenciales y decisiones de Mercado Pago), (3) `shared/types`, (8) app de comerciante en el móvil, la URL de negocio por slug en web-client y probar el flujo móvil en el simulador (solo typecheck y `expo export`).

## 7. Cómo arrancar todo

```bash
docker compose up -d
cd backend && pnpm install && pnpm prisma migrate deploy && pnpm start:dev
cd web-business && pnpm install && pnpm dev   # http://localhost:4203  (comercio@venancioconecta.com)
cd web-client && pnpm dev                      # http://localhost:4201
cd web-admin && pnpm dev                       # http://localhost:4202
cd mobile && pnpm start
```

## 8. Siguientes pasos sugeridos

1. Revisar el diff con el usuario y commitear en commits separados (cambios previos del usuario / backend marketplace+ciudades / web-business / clientes / docs). **Preguntar antes de commitear.**
2. Tests de `orders.service` y de `cities` (filtro y caché).
3. Eventos en tiempo real de pedidos por Socket.IO.
4. Pagos con Mercado Pago (Pix primero).
5. Probar el flujo móvil en el simulador.


## 6 ter. App del comerciante en el móvil (21/12/2026)

Hecha dentro de la app Expo existente (pestaña «Meu negócio», solo si el usuario tiene negocio). Paridad con `web-business`: resumen, pedidos (tablero + historial + detalle con acciones y notas), productos (alta/edición con fotos, stock rápido, ocultar, borrar), cupones, vagas con candidaturas y ajustes (pedidos, horario, perfil). Avisos en vivo por Socket.IO e insignia de pedidos nuevos.
- Verificado: `tsc`, claves i18n, `expo export --platform ios` y un E2E Node contra la API real con los mismos payloads (23 comprobaciones). **No se vio en el simulador** (no hubo acceso al simulador): falta revisar el aspecto y los gestos en un iPhone.
- Falta: notificaciones push con la app cerrada (requieren expo-notifications + servicio de envío), selector de hora nativo (hoy se escribe HH:MM) y edición de vagas ya publicadas (solo cambia el estado, igual que la web).

## 6 quater. URLs de negocio con slug (web-client)
Los enlaces a un negocio usan el slug (`/businesses/armazem-do-chimarrao`); la página acepta también el id (enlaces antiguos) probando primero lo más probable y cayendo en el otro si da 404 (`businessesApi.getByIdOrSlug`). Probado en navegador con slug, id y un valor inexistente. La app móvil navega por id internamente, no tiene URLs.


## 7. Reorganización del repositorio (21/12/2026)

Las apps pasaron a `apps/` y lo compartido a `packages/`:

- `backend`, `web-client`, `web-admin`, `web-business`, `mobile` → `apps/<nombre>` (mismos nombres).
- `shared/types` → `packages/types` (alias `@shared/types`), `shared/brand` → `packages/brand`, `assets/icons` → `packages/assets/icons`; `packages/i18n` queda donde estaba.
- Se eliminaron restos de la raíz: `package.json`, `pnpm-lock.yaml` y `node_modules` (tres dependencias de React Native instaladas por error), la carpeta vacía `iconos/` y `.DS_Store`.
- Rutas actualizadas: `tsconfig.json` (alias `@i18n/*`, `@shared/types`), `mobile/babel.config.js`, `mobile/metro.config.js` (`workspaceRoot` = raíz del repo), imports relativos a `packages/brand` y `packages/assets`, y `packages/i18n/check-keys.mjs`.
- Los textos de las secciones anteriores de este documento usan las rutas antiguas (`web-business/…`, `shared/types`): léelas con el prefijo `apps/` o `packages/`.

## 8. Mobile en Expo SDK 58 (21/12/2026)

`apps/mobile` pasó de la SDK 54 (RN 0.81) a la **58** (RN 0.88, React 19.3, Reanimated 4.7 + `react-native-worklets`, TypeScript 6), porque Expo Go de la App Store solo abre la última SDK (58 desde el 14/12). Cambios de código: `splash` pasó al plugin `expo-splash-screen` en `app.json`; se quitó `baseUrl` de `tsconfig` (obsoleto en TS 6; los `paths` son relativos); el plugin de reanimated ya no va en `babel.config.js` (lo añade `babel-preset-expo`); los `onRefresh={refetch}` y `onPress={handleSubmit(...)}` devuelven `void` por los tipos estrictos de RN 0.88; el ref de `TextInput` usa `ComponentRef`. `expo-doctor` 20/20, `tsc` y `expo export` OK; la UI no se ha visto.

## 9. Puertos propios (21/12/2026)

Para no chocar con otros proyectos (que usan 3000–3002 y 5432): API **4200**, web-client **4201**, web-admin **4202**, web-business **4203**, Postgres **5434** (host; el contenedor sigue en 5432 por dentro), Redis 6380. Cambiados en `docker-compose.yml`, `apps/backend` (`.env.example`, `main.ts`, `app.config.ts`), `package.json` y `next.config.js` de las webs y los valores por defecto de `API_URL` en web y mobile. Los `.env` locales (backend, `web-*/.env.local`, `mobile/.env`) se actualizaron a mano: quien tenga el repo clonado debe cambiar `PORT`, `DATABASE_URL` y las URLs. En Expo Go no hay que configurar la IP: la app la deduce desde Metro.

## 10. Push del chat y proyecto de EAS (21/12/2026)

- Cada mensaje de chat crea (o actualiza, si ya hay uno sin leer de ese remitente) un aviso `NEW_MESSAGE` en el idioma del destinatario y manda push; al tocarlo, la app abre el chat. Los adjuntos muestran un texto genérico. Un fallo del aviso no impide enviar el mensaje.
- `eas init` creó el proyecto `@yosvanyp74/venancio-conecta` (projectId en `apps/mobile/app.json`, `owner: yosvanyp74`). Con eso el push funciona en iPhone con Expo Go. Pendiente para Android: proyecto de Firebase + `google-services.json` + clave FCM en EAS, y un build de desarrollo (Expo Go no recibe push remotos en Android).

## 11. IP automática y fotos en el teléfono (21/12/2026)

- La app móvil deduce la IP del Mac desde Metro (`apps/mobile/src/utils/devHost.ts`).
- Las fotos se guardaban con `http://localhost:…`, que el teléfono no puede abrir. Ahora se guarda la ruta y la API completa la dirección en cada respuesta; lo antiguo se corrige al leer, sin migración. `DELETE /uploads` ya no acepta rutas fuera de `uploads/`.

## 12. Fotos optimizadas y arreglos vistos en el iPhone (22/12/2026)

- Las fotos se guardan en WebP (máx. 1600 px, sin GPS) y las de anuncios con miniatura de 480 px. Límite de subida 12 MB, comprobado al recibir; `folder` solo admite las carpetas de `UploadFolder`.
- `GET /listings/mine` (todos los estados) y `GET /listings/favorites/ids`; `GET /listings` ya aplica `userId` y `businessId`. No se puede guardar en favoritos un anuncio propio.
- Pendiente antes de producción: `DELETE /uploads` no comprueba de quién es el archivo.
