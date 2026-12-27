# Comparación visual medida · 26-12-2026

Implementado localmente y pendiente de la revisión del dueño. Sin commit/push ni cambios de datos durante este rediseño.

## Método

Se inspeccionó https://naminhacidade.com.br con el navegador y su DOM/CSS calculado. La respuesta para iPhone es distinta de la respuesta de escritorio: se obtuvo su HTML con User-Agent de iPhone y se renderizó temporalmente sin scripts para medir el diseño de las capturas del dueño. No se añadió el HTML de la referencia al proyecto. Pertora conserva su marca, fotografía local, catálogo, categorías y datos reales de la API; los contadores no son inventados.

## Medidas verificadas

Móvil a 428 × 926; escritorio a 1440 × 1000. El navegador reserva 15 px para su barra de desplazamiento en ambos sitios.

| Elemento | Referencia | Pertora |
|---|---:|---:|
| Fuente del portal | Geist | Geist (local, OFL) |
| Cabecera móvil | 61 px | 61 px |
| Acceso móvil, contenedor <424 px | 54 px, radio 14 px | 54 px, radio 14 px |
| Franja de tienda | 78 px, radio 16 px | 78 px, radio 16 px |
| Producto de tienda | 160 px de ancho, radio 16 px | 160 px de ancho, radio 16 px |
| Cabecera escritorio | 72 px | 72 px |
| Contenido de escritorio | 1152 px, padding 16 px | 1152 px, padding 16 px |
| Hero escritorio | 172,5 px | 172,5 px |
| Inicio de empresas a 1440 px | y=315,5 px | y=315,5 px |
| Sección de empresas | 186 px | 186 px |
| Tarjeta de empresa | 186 × 150 px | 186 × 150 px |
| Inicio de ofertas | y=517,5 px | y=517,5 px |
| Tarjeta de oferta | 158 × 267 px | 158 × 267 px |
| Sección de ofertas | 303 px | 303 px |
| Inicio de anuncios | y=836,5 px | y=836,5 px |
| Tarjeta de anuncio compacta | 160 × 218 px | 160 × 218 px |
| Sección de anuncios | 254 px | 254 px |
| Columna lateral | 300 px | 300 px |
| Pie de escritorio | 69 px | 69 px |

Los nueve degradados se tomaron de las variables CSS de la referencia y se centralizaron en `packages/brand/tokens.js` → `portal.sections`. El hero móvil usa verde, tal como permitía la indicación original sobre el color cambiante del hero. Su altura puede variar por la longitud de «Venâncio Aires», traducción y contadores. Las secciones y destinos usan los módulos existentes: la franja móvil de actualidad presenta eventos, y el acceso a turismo se sustituye por utilidad pública. No se añadieron noticias ni turismo sin una fuente o módulo funcional.

## Funcionamiento conservado y validación

- Navegador: anchos 320, 390, 428, 720, 1024 y 1440 px; sin desbordamiento horizontal. En los cuatro anchos del registro JSON no había imágenes visibles rotas.
- Búsqueda local por tienda/producto; filtros de tipo de negocio y abiertos; pestañas Shopping, Clasificados y Novedades.
- Búsqueda global «cuca»: navegación correcta y resultados de productos, anuncios y negocios.
- Menú, cierre con Escape, traducción español/portugués y ancla de resumen sin IDs duplicados.
- Ficha de negocio y catálogo comprobados visualmente; ninguna compra/pedido enviado.
- TypeScript de web-client, claves i18n pt/es y `git diff --check`: correctos.
- Verificación HTTP existente: 12 rutas con respuesta 200; aislamiento de ciudad, paginación, búsqueda sin acentos, filtro de restaurantes y cinco consultas inválidas rechazadas.
- Consola del navegador al cierre: sin errores.

## Capturas reales

- [Pertora móvil](capturas/reference-2026-12-26/pertora-mobile.jpg)
- [Pertora tiendas móvil](capturas/reference-2026-12-26/pertora-mobile-stores.jpg)
- [Referencia móvil](capturas/reference-2026-12-26/reference-mobile.jpg)
- [Referencia tiendas móvil](capturas/reference-2026-12-26/reference-mobile-stores.jpg)
- [Pertora escritorio](capturas/reference-2026-12-26/pertora-desktop.jpg)
- [Referencia escritorio](capturas/reference-2026-12-26/reference-desktop.jpg)
- [Cierre de Pertora en escritorio](capturas/reference-2026-12-26/pertora-desktop-footer.jpg)
- [Registro responsive](capturas/reference-2026-12-26/responsive-checks.json)

Las capturas de la referencia conservan sus imágenes y textos solo para comparación. Las fotos/productos que muestra pueden variar en cada carga.
