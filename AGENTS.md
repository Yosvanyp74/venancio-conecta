# Pertora

Super app para una ciudad local: marketplace, directorio de negocios, bolsa de trabajo, eventos, cupones, chat en tiempo real y notificaciones. Proyecto en español; la UI soporta i18n.

## Cómo trabajar con el dueño

- Responder en español, corto y sencillo, sin mezclar temas ni inventar conclusiones.
- Proponer primero la opción mejor y más barata, incluidas las gratuitas. Ninguna decisión con coste se toma sin preguntar.
- Commit y push solo cuando los pida; commits por tema, en `main`.
- No abrir nunca el simulador de iOS ni compilar la app nativa: él prueba el móvil en Expo Go con su iPhone.
- No cambiar su base de datos local (datos ni migraciones) sin su permiso. Para probar, una base temporal.
- No leer ni mostrar los `.env`; los secretos los pone él.
- No hacer `next build` en las carpetas de las webs mientras corre su servidor (comparten `.next`).
- En diseño, mirar el resultado en tamaño de móvil antes de darlo por hecho. Si da un sitio de referencia, lo que quiere es su aspecto visual, no solo sus ideas.

## Estado al 27-12-2026

Consultar `git status` antes de empezar: puede haber trabajo nuevo sin commit. No usar `git restore`, `git checkout .` ni `git stash` a ciegas: se perdería.

- **Cuatro mejoras de la web, hechas y probadas:** «Aberto agora», contacto y horarios, utilidad pública en la web, y títulos/SEO (módulo `seo`, `lib/seo.ts`, `sitemap.ts`, un `layout.tsx` por carpeta).
- **Portada de web-client rehecha siguiendo las medidas de naminhacidade.com.br (26-12-2026), pendiente de revisión del dueño.** La primera interpretación con botones pálidos fue rechazada: no volver a reinterpretar. El dueño pidió reproducir proporciones, colores, tarjetas y comparar a igual ancho. Fuente Geist autoalojada, accesos móviles de colores intensos, franjas de tienda, productos horizontales; escritorio con hero claro, contadores, empresas, ofertas, anuncios y columna lateral. Mantiene las cuatro mejoras y los datos existentes. Medidas y capturas: `docs/resumen/referencia-visual-2026-12-26.md`. Archivos principales: `src/app/page.tsx`, `src/app/portal.css`, `src/components/home/`, `src/components/layout/` y tarjetas compartidas de web-client.
- **Carrito y publicaciones (26-12-2026):** el cambio entre tiendas usa `ReplaceCartDialog` centrado, con foco inicial en conservar el carrito; no vaciarlo hasta confirmar. Categorías principales horizontales en `/listings`, sincronizadas con el selector lateral y las subcategorías, reutilizando `changeCategory`. Textos nuevos en pt/es.
- **Desplazamiento y teclado (27-12-2026):** los cambios de filtros conservan scroll (`scroll: false`; la paginación mantiene su comportamiento). Negocios y Shopping conservan resultados durante la recarga y tienen una zona de resultados con altura mínima y sin anclaje de scroll. `AdminLayout` vive una sola vez en el layout raíz del admin; no envolver de nuevo cada página: la barra lateral debe persistir entre rutas. ↑/↓ mueven el foco, Inicio/Fin van a los extremos y Enter abre la sección; el scroll se limita al panel lateral.
- **Directorio y Shopping separados (27-12-2026), aprobados por el dueño:** `/businesses` usa `DirectoryBusinessCard` con foto 16:10, horarios, descripción y acciones; las tarjetas compactas de Inicio siguen en `BusinessCard`. Shopping usa `/products/browse`: productos activos con existencias, de negocios VERIFIED de la ciudad que aceptan pedidos, filtros de texto/tipo de artículo/precio y orden estable. No volver a convertir Shopping en escaparates repetidos por tienda; `StorefrontShelf` queda para Inicio.
- **Clasificación del catálogo (27-12-2026):** Shopping filtra por `Product.kind` (`FOOD`, `GOODS`, `SERVICE`), nunca por `Business.businessType`. Obligatorio al crear en API y formularios web/móvil; al editar se puede omitir, pero no enviar null. Los artículos antiguos sin revisar quedan null y solo salen en Todos. Migración `20261227120000_product_kind` aplicada en local con permiso del dueño; 26 artículos demo revisados mediante `prisma/demo/classify-products.cjs --apply` (idempotente, solo rellena demo sin clasificación). El seed guarda la clasificación explícita en `demo/content.json.productKinds`; no inferirla por negocio ni por control de stock.
- **Servicios sin carrito (27-12-2026):** un artículo `kind: SERVICE` muestra «Solicitar servicio» en web/móvil (WhatsApp si existe, de lo contrario chat con el dueño; nunca envía mensajes automáticamente). Los stores bloquean añadir o reemplazar el carrito con servicios. Catálogo y carrito retiran solo líneas antiguas identificadas como servicios; antes de confirmar se revalidan por ID, conservando productos y cantidades. `OrdersService.create` rechaza también pedidos mixtos con servicios antes de stock, cupones, pagos o escritura. No limitar servicios a cantidad 1 ni volver a tratarlos como compras.
- **Hero de escritorio simplificado (27-12-2026):** por pedido del dueño, quitar los tres contadores de empresas/ofertas/clasificados, también en la vista previa del admin. Conservar título, descripción, foto y degradado verde; no sustituirlos por otro contenido.
- **Zoom real del hero (27-12-2026):** `heroDesktopZoom/heroMobileZoom` (1–300, 100 = llenar) con migración `20261227150000_city_hero_zoom` aplicada localmente dentro de la mejora autorizada. `cityHeroGeometry` calcula el tamaño de la imagen completa y los márgenes de movimiento; no escalar un `<img object-fit:cover>` ya recortado, porque reducir no revelaría la foto. Admin tiene zoom, foto completa/llenar y X/Y; desactiva los ejes sin margen. Portada y vista previa comparten este cálculo.
- **Portada configurable por ciudad (27-12-2026):** Admin → Ciudades → Editar incluye carga/eliminación de foto y encuadres X/Y independientes para escritorio/móvil, con vistas previas. Campos `City.heroImage/heroDesktopX/Y/heroMobileX/Y` (0–100). Migración `20261227140000_city_hero` aplicada localmente con permiso. Foto existente trasladada a uploads/cities y guardada en Venâncio (50/75 en ambos formatos); ya no hay diccionario fijo en web-client. `HomeHero` consulta el slug exacto, sin heredar la foto de otra ciudad; sin foto usa fondo verde. `packages/brand/cityHero.ts` comparte encuadre/veladura con el editor. No eliminar archivos de cities referenciados por `heroImage` en la limpieza.
- **Fondo del hero (27-12-2026):** prueba solicitada por el dueño: el mismo degradado verde y texto blanco en escritorio y móvil; el dueño rechazó el móvil blanqueado por perder presencia. Comparten foto al 100 % del ancho/alto y veladura horizontal continua: no limitar la foto al 58 %, que producía una franja detrás del buscador. Mantener el contenido móvil simplificado aprobado.
- **Accesos de Inicio (27-12-2026), prueba autorizada:** seis tarjetas blancas con iconos verdes, compartidas con escritorio: Negócios `/businesses`, Shopping `/shopping`, Serviços `/shopping?kind=SERVICE`, Classificados `/listings`, Vagas `/jobs` y Utilidade pública `/utilities`. Móvil: altura uniforme de 68 px; no volver a los nueve accesos de colores sin pedirlo. `homeAccess.tsx` concentra destinos e iconos (estilo emoji intercambiable). Ofertas vive en Shopping (`?onSale=1`), combinable con tipo/precio/orden; `/offers` redirige allí y conserva entrada a cupones. Filtros en URL con `scroll:false`.
- **Límite pedido por el dueño:** en Inicio móvil, mostrar como máximo **3 escaparates**, después de aplicar los filtros, con el botón «Ver todas las tiendas» hacia `/shopping`. No volver a listar los diez negocios uno debajo del otro.
- **Referencia visual elegida:** naminhacidade.com.br. Tiene versiones diferentes por User-Agent: la del iPhone es un feed con hero, nueve accesos intensos y escaparates; la de escritorio muestra contadores y filas compactas con columna lateral desde 1024 px. Se midieron ambas, no solo la versión de escritorio estrechada. La fotografía y la marca siguen siendo Pertora; donde la referencia muestra noticias/turismo, se enlazan contenidos existentes (eventos/utilidad pública), sin inventar esos módulos.

Pendiente:

- `GET /businesses` (página «Negócios») muestra también negocios sin aprobar.
- Correos: falta la cuenta de Gmail de la app en el `.env`. Confirmar teléfonos por WhatsApp, para más adelante.
- Los interruptores general y de email de Ajustes no hacen nada; solo funciona el de push.
- Pago en línea de los pedidos con comisión del 3 %: al final. Publicidad de Google: después del lanzamiento.
- Antes de publicar: textos `legal` revisados (son borradores) y sin las contraseñas del seed en producción.

## Gestor de paquetes

**Usar siempre pnpm** (no npm ni yarn). No crear `package-lock.json` ni `yarn.lock`; cada paquete tiene su propio `pnpm-lock.yaml` (no hay workspace en la raíz).

## Estructura

| Carpeta | Stack | Puerto |
|---|---|---|
| `apps/backend/` | NestJS 11, Prisma 6, PostgreSQL, Redis, Bull, Socket.IO | 4200 (prefijo `/api`, Swagger) |
| `apps/web-client/` | Next.js 14 (App Router), Tailwind, Zustand, react-query | 4201 |
| `apps/web-admin/` | Next.js 14, Tailwind, Recharts, TanStack Table | 4202 |
| `apps/web-business/` | Next.js 14 — panel del comerciante (pedidos, catálogo, cupones, vagas, eventos, configuración) | 4203 |
| `apps/mobile/` | Expo 58, React Native 0.88, React Navigation (se prueba en Expo Go, que solo abre la última SDK: al salir una SDK nueva hay que subirla) | n/a |
| `packages/types/` | Tipos TS compartidos por las cuatro apps (enums, usuarios, negocio, catálogo, contenido, mensajes, marketplace, admin). Alias `@shared/types` | n/a |
| `packages/i18n/` | Traducciones compartidas | n/a |
| `packages/brand/` | Tokens de color (`tokens.js`) y logo | n/a |
| `packages/assets/` | Iconos de categorías (webp) compartidos por mobile y web-client | n/a |
| `docs/` | Especificaciones originales por componente (`*_instructions.md`, `prisma_schema.txt`); `docs/negocio/` = documentos de negocio y diseño traídos de Marketplace_venancio | n/a |
| `openapi.json` | Especificación de la API | n/a |

## Comandos

Infraestructura (Postgres 17 en el puerto 5434 del host, Redis 7 en el 6380; el bloque 4200–4203 es de este proyecto para no chocar con otros):

```bash
docker compose up -d
```

Backend (`cd apps/backend`; requiere `.env` copiado de `.env.example`):

```bash
pnpm install
pnpm prisma migrate dev     # migraciones
pnpm prisma db seed         # datos iniciales (prisma/seed.ts)
pnpm start:dev              # watch
pnpm lint | pnpm test | pnpm test:e2e | pnpm build   # pnpm test = jest unitario (orders, cities, gateway, timezone)
pnpm prisma:studio
```

Webs: `cd apps/web-client`, `cd apps/web-admin` o `cd apps/web-business`, luego `pnpm install && pnpm dev` (también `build`, `lint` en web-client).

Verificar claves i18n (usadas en las apps y paridad pt/es): `node packages/i18n/check-keys.mjs`.

Mobile: `cd apps/mobile && pnpm install && pnpm start` (`pnpm ios` / `pnpm android` compilan app nativa). En desarrollo la app deduce la IP del Mac desde Metro (`src/utils/devHost.ts`) y usa el puerto 4200; `EXPO_PUBLIC_API_URL` / `EXPO_PUBLIC_SOCKET_URL` solo hacen falta para otro servidor, para el modo túnel o en un build.

## Backend

- Módulos en `apps/backend/src/modules/`: admin, alerts, auth, businesses, categories, cities, coupons, events, jobs, listings, mail, messages, monetization, notifications, orders, payments (cobro con Mercado Pago), products, reports, reviews, search, seo, settings, uploads, users, utilities. Cada uno con controller/service/dto.
- Código transversal en `src/common` (guards, decorators, filters, interceptors, pipes, utils); config tipada en `src/config`.
- Esquema de datos en `apps/backend/prisma/schema.prisma`: tras cambiarlo, crear migración con `pnpm prisma migrate dev` y mantener `seed.ts` coherente.
- Auth con JWT + Passport; validación con class-validator.
- Las subidas locales van a `apps/backend/uploads/` (no versionar contenido real). En la base se guarda solo la ruta (`/uploads/...`); `UploadUrlsInterceptor` (global) la acorta al recibir y antepone al responder la dirección por la que llegó el cliente, o `APP_URL` si está definida (obligatoria en producción). Lo que sale sin pasar por HTTP (push, sockets) lleva la ruta corta. Toda imagen subida pasa por `uploads/image-optimizer.ts` (sharp; los HEIC se decodifican con `heic-decode`): WebP de 1600 px como máximo, girada y sin metadatos (GPS), y las de anuncios con miniatura `-thumb.webp` (`ListingImage.thumbnail`). El móvil ya las reduce antes de enviarlas (`apps/mobile/src/utils/prepareImage.ts`): toda subida nueva debe usarlo. `pnpm uploads:optimize [--apply]` convierte las fotos de anuncios antiguas.

## Marketplace (pedidos)

- `products` (catálogo por negocio, borrado lógico, stock opcional) y `orders` (pedido de un solo negocio, retirada o entrega, pago offline: CASH/PIX/tarjeta al entregar). El stock se descuenta atómicamente al crear el pedido y se repone al cancelar.
- Estados en `orders/order-status.ts`: PENDING → CONFIRMED → PREPARING → READY_FOR_PICKUP | OUT_FOR_DELIVERY (solo DELIVERY) → DELIVERED; CANCELLED desde cualquier activo. El cliente solo cancela en PENDING. Las respuestas incluyen `nextStatuses` (lo que el panel puede ofrecer). Al pasar a DELIVERED el pago queda COMPLETED.
- El negocio vende online si `acceptsOrders` y está VERIFIED (y su ciudad tiene `hasMarketplace`). Notificaciones NEW_ORDER / ORDER_UPDATE en el idioma del destinatario.
- Aprobar o rechazar un negocio (`PATCH /businesses/:id/verify`, motivo obligatorio al rechazar) avisa al dueño (`businesses/business-review.ts`, `data.reviewedBusinessId`); si edita un negocio rechazado, vuelve a `PENDING`.
- Rutas de gestión del dueño: `GET /products/manage/:businessId`, `/coupons/manage/:businessId`, `/jobs/manage/:businessId` (todos los estados; los listados públicos solo muestran lo activo). Propiedad con `common/utils/business-access.ts`.
- Tiempo real: `OrdersGateway` (Socket.IO, namespace `/orders`; auth con el JWT de acceso en `auth.token`, verificada en un middleware). Cada usuario entra a su sala `user:<id>` y el comerciante envía `business:subscribe` con su negocio. Eventos `order:new` (solo negocio) y `order:updated` (cliente y negocio) con `{ orderId, number, status }`: solo avisan, las pantallas vuelven a pedir los datos a la API. Hooks: `apps/web-business/src/lib/realtime.ts`, `apps/web-client/src/lib/realtime.ts`, `apps/mobile/src/utils/ordersSocket.ts`. El polling sigue como respaldo (lento si hay conexión, 15–20 s si no). Los orígenes CORS salen de `main.ts` y se comparten con la API HTTP (`CorsIoAdapter`).
- Push (Expo): `POST/DELETE /notifications/devices` registra/da de baja el token (`DeviceToken`, único: si el móvil cambia de cuenta pasa a la nueva). Toda notificación creada con `NotificationsService.create/createBulk` dispara además un push vía `notifications/push.service.ts` (API de Expo, sin esperar ni lanzar; respeta `User.pushNotifications`; desactiva los tokens `DeviceNotRegistered`). `EXPO_ACCESS_TOKEN` es opcional. Los pedidos incluyen `data.audience` (`business` | `customer`) para decidir a qué pantalla lleva el aviso. En el móvil: `utils/pushNotifications.ts` (`usePushNotifications` en `AppNavigator`; baja el token en `logout`). Limitaciones: no funciona en simuladores, en Android requiere build de desarrollo (Expo Go no recibe push remotos desde SDK 53; en iPhone sí funciona con Expo Go) y el token sale del `extra.eas.projectId` de `app.json` (proyecto de EAS `@yosvanyp74/venancio-conecta`). Los mensajes de chat también generan aviso y push (`MessagesService` → `NotificationsService.createOrReplaceUnread`, que agrupa los avisos sin leer por remitente).
- El resumen del comerciante agrupa las ventas por día en la zona horaria de su ciudad (`City.timezone`, utilidades en `common/utils/timezone.ts`).

## Multi-ciudad

- Modelo `City` (slug, colores, flags `hasMarketplace/hasListings/hasJobs/hasEvents/hasCoupons`, `isDefault`). `cityId` opcional en User, Business, Listing y Event.
- Los clientes envían la cabecera `X-City: <slug>` (`NEXT_PUBLIC_CITY` / `EXPO_PUBLIC_CITY`, por defecto `venancio-aires`). `CityContextMiddleware` la guarda en AsyncLocalStorage; `CitiesService.cityFilterId()` filtra los listados públicos (sin cabecera no filtra; slug desconocido → resultados vacíos) y `cityIdForCreate()` asigna ciudad al crear. web-admin no envía `X-City` (ve todas).

## Mobile

Pantallas en `src/screens/<dominio>`, navegación en `src/navigation`, estado en `src/store` (Zustand), llamadas HTTP en `src/api` (axios + react-query), iconos de categoría en `src/utils/categoryIcons.ts`. La web usa el equivalente en `apps/web-client/src/components/categories/categoryIconMap.ts`: mantener ambos mapas alineados.

**Comerciante en el móvil:** la misma app muestra la pestaña «Meu negócio» (`BusinessTab`) a quien tenga algún negocio (`GET /businesses/mine`, hook `useCurrentBusiness`; el negocio activo se recuerda en `store/merchantStore.ts`). Pantallas en `src/screens/merchant` (resumen, pedidos con tablero e historial, detalle con acciones según `nextStatuses`, productos con stock rápido y fotos, cupones, vagas con candidaturas, eventos, ajustes de pedidos/horario/perfil), API en `src/api/merchant.ts`, tipos en `src/types/merchant.ts`. Los pedidos nuevos llegan por el socket (`MerchantRealtimeSync` en `AppNavigator`, que invalida las consultas `['merchant', …]`) y la pestaña muestra una insignia con los pendientes. Textos en `marketplace.merchant.*`, compartidos con web-business.

## Categorías, eventos y perfiles

- `GET /categories` devuelve principales y subcategorías en una sola lista, con `listingsCount` contado al momento (incluye las subcategorías). En las pantallas usar `rootCategories`, `childCategories` y `groupedCategories` de `@shared/types`, nunca la lista tal cual. Filtrar por una categoría incluye sus subcategorías (`common/utils/category-tree.ts`).
- Toda búsqueda de texto pública usa `common/utils/text-search.ts` (`textSearch`, `businessTextSearch`): ignora acentos y mayúsculas y exige todas las palabras. No usar `contains` de Prisma para eso: distingue acentos. La de negocios mira nombre, descripción y productos a la venta.
- Búsqueda general (`GET /search?q=&entity=`, tipos `SearchEntity` y `SearchResults`): incluye el catálogo de los negocios (`products`) y encuentra anuncios también por el nombre de su categoría. `goods` = catálogo + anuncios que no son servicios; `services` = anuncios de servicio. Un parámetro que no está en el DTO da 400. Las sugerencias miran solo nombres y títulos, por comienzo de palabra (`titleSearch`), y nunca proponen algo sin resultados.
- `GET /users/:id` solo da el perfil público (`PublicProfile`); email, teléfono y estado los ven el propio usuario y la administración. No pide sesión (`OptionalJwtAuthGuard`). Se muestra con sus anuncios en `SellerProfileScreen` (móvil) y `/users/[id]` (web).
- Eliminar la cuenta (`users/account-deletion.service.ts`): cancela los pedidos pendientes, retira los negocios (`BusinessesService.retire`), borra anuncios, trabajos por días, archivos y datos personales, y deja la fila del usuario anónima porque pedidos, chats y valoraciones también son de otros. Responde 409 si hay pedidos en curso. Si se guarda un dato personal nuevo o una columna nueva con archivos, añadirlo ahí. En la web es `/delete-account`, pública porque Google Play pide un enlace para solicitarlo.
- Eventos: los listados públicos piden `upcoming=true`; `currentAttendees` se calcula (la columna no se mantiene) y la respuesta del usuario está en `GET /events/:id/rsvp`. El comerciante los gestiona en «Mi negocio» (`GET /events/manage/:businessId?period=upcoming|past|cancelled`); al cancelar, reactivar o cambiar fecha o lugar, `EventsService` avisa a los asistentes (`events/event-notices.ts`). En web-business: `/events` (`components/events/EventForm.tsx`).
- Calendario en el móvil: `utils/eventCalendar.ts` usa `expo-calendar/legacy` (la API nueva no funciona en Expo Go) y recuerda cada evento guardado (AsyncStorage `calendar:event:<id>`). `useCalendarSync` lo mueve, lo quita o lo repone cuando el organizador cambia, cancela o reactiva el evento; solo ocurre con la app abierta o al volver a ella.

## Horario, contacto y páginas compartidas

- «Aberto agora»: lo calcula solo el servidor con la hora de la ciudad (`common/utils/opening-hours.ts`) y llega en `Business.openStatus` (`null` si no publicó horario); filtro `GET /businesses?openNow=true`. En las pantallas, `OpenBadge` (web-client y móvil). No sabe de feriados, y así se avisa.
- Enlaces de contacto siempre con `packages/types/contact.ts`: `whatsappUrl` (pone el 55 que falte), `mapUrl` (por dirección: las coordenadas pueden ser las del centro) y `externalUrl`.
- Título, descripción y foto de cada página web (Google, WhatsApp): `apps/web-client/src/lib/seo.ts`, desde el `layout.tsx` de cada carpeta porque las páginas son de cliente. Una página pública nueva necesita el suyo y, si procede, entrar en `sitemap.ts`. Los datos salen del módulo `seo` del backend, que no suma visitas ni enseña lo oculto; la foto se sirve en JPEG (`/seo/image/...`). Las personas y los negocios sin verificar llevan `noindex`.
- En producción hay que compilar web-client con `NEXT_PUBLIC_SITE_URL` (la dirección pública) y `NEXT_PUBLIC_API_URL`.

## Portada de la web

- `apps/web-client/src/app/page.tsx` y `src/components/home`: foto de la ciudad con buscador, «Hoje em…» (`TodayBlock`), ofertas (`GET /products?onSale=true`: precio anterior mayor, con existencias, negocio aprobado y de la ciudad) con cupones, «Onde comer» (negocios `RESTAURANT`), anuncios, negocios y vagas. Un bloque sin datos no sale. Textos en `common.home.*`.
- La foto va por ciudad en `src/lib/cityPhoto.ts` (archivos en `public/cities`, solo de uso libre o propias); sin foto queda el fondo verde.

## Trabajos por días

- `Job` tiene dos dueños posibles: un negocio (`businessId`) o, si `type` es `DAILY`, una persona (`userId`, con su propio `cityId`). Todo permiso pasa por `ownerOf()` en `jobs.service.ts`; en las pantallas `job.business` puede faltar.
- Rutas: `POST /jobs/day`, `PATCH /jobs/day/:id`, `POST /jobs/day/:id/close|reopen`, `GET /jobs/mine`, `GET /jobs/:id/my-application`. Los días viajan como `AAAA-MM-DD` y se guardan a mediodía de la zona de la ciudad; `salaryMin` es el pago por persona y día (null = a convenir). Máximo 3 abiertos por persona.
- Vencen al acabar el último día (`expiresAt`, que filtran los listados) y pasan a `FILLED` al aceptar a tantas personas como `positions`. Avisos `JOB_APPLICATION` con `data.audience` `owner` (particular) | `business` (dueño del negocio) | `applicant`, en los dos tipos de empleo.
- Entre particulares no se da correo ni teléfono: el contacto es por el chat. Denuncias con `jobId` en `POST /reports` (`ReportModal` en el móvil, `ReportDialog` en la web); el admin puede borrar el empleo desde Reportes.
- Móvil: `MyDayJobs`, `DayJobForm` y `DayJobApplicants` en la pestaña Perfil; se llega también desde Empleos y desde «Nueva publicación». La categoría de anuncios `empleos` está oculta (`isVisible: false`). En la web: `/profile/day-jobs` (lista, `new`, `[id]` interesados, `[id]/edit`), con los textos de `mobile.dayJobs.*`.

## Utilidad pública

- Módulo `utilities`: farmacias y sus guardias (`PharmacyDuty`, de un instante a otro), líneas de ómnibus (salidas `HH:MM` en hora local, por tipo de día) y teléfonos, todo por ciudad. `GET /utilities` devuelve lo público en una respuesta; se carga en web-admin → Utilidad pública (ADMIN y MODERATOR).
- Los números nacionales de emergencia están en `packages/types/utilities.ts` (`EMERGENCY_NUMBERS`), junto con la lógica compartida (`dutiesNow`, `nextDepartures`). No cargar datos locales sin fuente: los teléfonos y horarios de los PDF de `docs/negocio` son ejemplos inventados.
- Web: `/utilities` y `TodayBlock` en la portada (textos de `mobile.utilities.*`). Móvil: `UtilitiesCard` en Inicio y `PublicUtilitiesScreen`. La respuesta se guarda en AsyncStorage y sirve sin internet. Si no hay guardia vigente se dice; nunca se muestra una farmacia que no toca.

## Alertas, caducidad y barrios

- Alertas (`alerts`, `SavedAlert`): «avísame cuando publiquen…» un empleo (palabra, solo por días) o un anuncio (palabra, categoría con sus subcategorías, precio máximo). `AlertsService.notifyNewJob/notifyNewListing` se llaman al publicar y al aprobar un anuncio en moderación; nunca lanzan. La comparación (`alert-match.ts`) ignora acentos, plural, género y palabras vacías. Aviso `ALERT_MATCH` con `jobId` o `listingId`. Máximo 10 por persona. En las pantallas: `AlertButton` con lo que se estaba buscando.
- Anuncios: duran 30 días (`listing-expiry.ts`), `expiresAt` null = no caduca. Todo listado público debe incluir `notExpired()` (`common/utils/not-expired.ts`). Se renuevan con `POST /listings/:id/renew`; `ListingExpiryService` revisa cada hora y avisa 3 días antes (`LISTING_UPDATE`), solo de 9 a 20 h de la ciudad. En las pantallas, `listingExpiry()` de `@shared/types`.
- Barrios: `City.neighborhoods` (se editan en web-admin → Ciudades), `Listing.neighborhood` (debe ser uno de ellos) y `User.neighborhood`. Los selectores (`NeighborhoodPicker` en el móvil) no aparecen si la ciudad no tiene barrios. Solo clasifican anuncios. En la web, `NeighborhoodSelect` (filtro en `/listings?neighborhood=`, publicar y editar perfil).

## Datos y filtros por categoría

- Cada categoría tiene sus datos propios (marca, habitaciones, talla…), definidos solo en `listings/listing-fields.ts` por slug (una subcategoría sin nada propio hereda de la que la contiene). `GET /listings/fields` los devuelve por id y las pantallas se dibujan solas (`AttributeFields` en móvil y web-client). Un campo u opción nueva se añade ahí y su texto en `common.fields` (hay una prueba que lo comprueba).
- Se guardan en `Listing.attributes` con códigos (`FLEX`, `HOUSE`) o el nombre tal cual (marcas, tallas); el servidor los valida, quita los que no tocan y fija `type` y `condition`. Los anuncios anteriores no los tienen y no salen al filtrar por ellos.
- Filtros en `GET /listings` como `a.<campo>` (`a.brand=Fiat,Ford`, `a.year=2015-2020`, `a.bedrooms=2`), con los mismos nombres en la dirección de la web. Lógica compartida de las pantallas en `packages/types/listing-fields.ts`; en el móvil, `ListingFilters`.
- Editar un anuncio usa el mismo formulario que publicarlo (`ListingForm`): `EditListingScreen` en el móvil (en las pilas Home, Search y Profile) y `/listings/[id]/edit` en la web. `PATCH /listings/:id` con `imageUrls` recibe todas las fotos que quedan, en orden; las quitadas se borran del disco si nadie más las usa (`uploads/unused-files.ts`). Con `autoApproveListings` en `false`, cambiar el contenido (no el precio) lo devuelve a `PENDING_APPROVAL`; rechazar (con motivo obligatorio) lo deja en `REJECTED` con sus fotos, avisa al dueño y cualquier edición suya lo devuelve a revisión. Lo pendiente o rechazado (`HIDDEN_STATUSES`, `listings/listing-review.ts`) solo lo ven su dueño y el equipo, también por enlace.
- «Marcar como vendido» (`PATCH` con `status: SOLD`, reversible con `ACTIVE`) y borrar (`DELETE`, lógico, con sus fotos salvo que haya una denuncia sin resolver): `OwnListingActions` en el móvil y en la web. En un alquiler se lee «Alquilado» (`soldKind`) y un servicio solo se borra. Denunciar un anuncio: `ReportModal` (móvil) y `ReportDialog` (web); si lo borra el equipo desde Reportes, sus denuncias quedan resueltas, y las fotos guardadas se quitan al cerrar la última. Quien tiene el anuncio en revisión no puede cambiarle el estado. Toda consulta o recuento de anuncios lleva `deletedAt: null`.
- Marcas y modelos: `listings/vehicle-catalog.ts` (tabla FIPE agrupada, dic. 2026; `GET /listings/vehicles/:kind`). No depende de ningún servicio, pero los modelos nuevos hay que añadirlos. Siempre existe «Otro».

## Visitantes en el móvil

- La app se abre sin cuenta. `Auth` es una pantalla modal por encima de `App`; al entrar se vuelve a donde se estaba. Toda acción que necesite cuenta va dentro de `useRequireAuth()`, toda consulta privada lleva `enabled` con la sesión y las pestañas privadas se envuelven con `withAccount` (`GuestGate`).
- La sesión se abre con el usuario guardado en el teléfono (`sessionUser`), sin esperar a la red; un fallo de red nunca cierra la sesión, solo un 401 que no se puede renovar. Al cerrarla cambia `sessionId` y la navegación empieza de cero.
- `WelcomeScreen` sale una vez (AsyncStorage `welcomeSeen`) y no a quien ya tenía sesión.

## Identidad visual

La marca es **Pertora** (`brand.name` en `packages/brand/tokens.js`; el backend, `APP_NAME` en `common/constants`), femenino en portugués («a Pertora»). La ciudad va aparte y sale de la configuración: «Pertora · Venâncio Aires». Conservan el nombre anterior, a propósito, la carpeta, el repositorio, el `slug` de Expo (de él dependen los push), la base de datos, el bucket y los correos del seed.

Fuente única de color en `packages/brand/tokens.js`: **Erva** (verde yerba mate, primario), **Cuia** (ámbar, acento) y neutros cálidos (`neutral`: crema → carbón). Los consumen `apps/mobile/src/theme`, `apps/web-client/tailwind.config.js` y `apps/web-admin/tailwind.config.js` (donde `primary`, `accent` y `gray` apuntan a estos tokens). Para cambiar la paleta se edita solo ese archivo. No usar colores crudos de Tailwind (`blue-*`, `purple-*`) ni hex sueltos, salvo los de marcas sociales. Excepción autorizada por el dueño para reproducir la referencia: la web pública usa el objeto `portal` de ese mismo archivo (verde, neutros y nueve degradados medidos), y Geist en `public/fonts` con licencia OFL. Las otras apps conservan Erva/Cuia y su tipografía. Los estilos medidos del portal viven en `src/app/portal.css`.

Logo (pin con dos hojas) en `packages/brand/logo/*.svg`; los PNG de `apps/mobile/assets` se generan desde ahí con ImageMagick. La ciudad (`brand.defaultCity`, coordenadas) es un parámetro del tema para poder expandir a otras ciudades.

## i18n

Idioma por defecto `pt` (Brasil), también `es`. Traducciones en `packages/i18n/locales/{es,pt}/*.json`; el namespace `mobile` es de la app móvil, `web` de las webs y `marketplace` de todo lo de pedidos/catálogo/carrito/panel del comerciante (compartido por las cuatro apps). `legal` son los Términos y la Privacidad (web `/terms` y `/privacy`, móvil `LegalScreen`): si cambia qué datos se guardan o quién los ve, actualizarlos. Claves con punto: `t('mobile.login.title')`, `t('web.jobs.title')`. El idioma en uso se guarda en la cuenta (`User.language`, el de los avisos) con `useSyncLanguage`, en el móvil, web-client y web-business: manda la última app usada. Toda cadena nueva va en **ambos** idiomas; los esquemas zod se construyen con `t` (ver `makeLoginSchema`).

## Correos

- `modules/mail`: SMTP con nodemailer (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`), así que Gmail, Brevo o el correo del hosting se cambian sin programar. Sin `SMTP_HOST` no sale nada: en desarrollo el mensaje (con su código) se ve en la consola de la API; en producción no se ofrece nada que dependa de un correo.
- Códigos de 6 números (`email-codes.service.ts`, en Redis solo la huella): `reset` 15 min, `verify` 60 min; 5 intentos, uno por minuto y 5 por hora. Rutas: `POST /auth/forgot-password`, `/auth/reset-password` (`email`, `code`, `newPassword`), `/auth/verify-email` y `/auth/resend-verification` (con sesión). `forgot-password` responde igual exista o no la cuenta.
- Con SMTP configurado, crear un anuncio, un trabajo por días o un negocio exige el correo confirmado (`VerifiedEmailGuard`). `GET /auth/me` da `emailVerification` (`none | optional | required`); en las pantallas, `withVerifiedEmail` (móvil) y `VerifiedEmailGate` (web-client).
- Textos en `mail-templates.ts` (pt y es), sin datos escritos por usuarios. Para avisos que no deben frenar nada, `sendInBackground`.

## Equipo del admin

Las invitaciones no se mandan por correo: `POST /admin/team/invitations` crea la invitación y devuelve un enlace (`/register?invite=TOKEN&email=…`) que el admin comparte a mano. El token solo sirve para ese email, vence a los 7 días y al registrarse con él el usuario recibe el rol. Los ajustes de plataforma viven en `system_config` (clave `platform.settings`) y los lee `SettingsService` (caché en Redis, se invalida al guardar). Hoy se aplican `autoApproveListings` (si es `false`, las publicaciones nuevas quedan en `PENDING_APPROVAL`) y `maxImagesPerListing`; `GET /settings/public` expone los datos públicos. Un ajuste nuevo solo debe aparecer en el panel si el backend lo aplica.

## Monetización (apagada)

Planes, destacados, banners y cobro con Mercado Pago. Todo nace apagado y lo enciende un ADMIN en web-admin → Monetización. **Leer `docs/monetizacion.md` antes de tocar algo de esto.** Nunca dar por pagado lo que diga el navegador: siempre se consulta a Mercado Pago.

## Errores

Nunca tragar errores en silencio: en móvil usar `ErrorState` (listas/detalle) o `Alert`; en web-client `ErrorMessage` o `notifyError`; en web-admin y web-business `notifyError` (toast global).

## Convenciones

- Al añadir o cambiar un endpoint, actualizar los tipos en `packages/types/` y los clientes de `apps/mobile/src/api` y web que lo consuman.
- Los tipos de dominio viven **solo** en `packages/types/` (siguen el esquema Prisma; los `Decimal` llegan como string → `Money`). Cada app los reexporta desde su `src/types/index.ts` (`export * from '@shared/types'`) y solo guarda ahí lo propio (navegación en mobile, alias del panel en web-business). Los enums son objetos `as const` + tipo unión del mismo nombre (`UserRole.ADMIN` y `role: UserRole`). El alias `@shared/types` está en el `tsconfig` de cada app y en `apps/mobile/babel.config.js`; si cambias el esquema Prisma, actualiza `packages/types/enums.ts` y el modelo afectado.
- Textos de UI vía i18n, no hardcodeados.
- Credenciales de `docker-compose.yml` son solo para desarrollo local.
- El proyecto se desarrolló antes con Codex; el historial de git es corto, así que conviene revisar `git status` antes de empezar.
