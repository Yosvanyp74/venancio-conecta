# Colección visual de demostración de Pertora

Contenido ficticio para revisar las pantallas con fotografías, nombres y textos coherentes en portugués. No cambia el diseño ni reemplaza el seed general.

Incluye 10 negocios, 26 productos, 18 anuncios en las categorías visibles, 6 eventos próximos, 8 empleos (2 por días), 6 cupones y 5 perfiles ficticios. Las fotografías fueron generadas con el generador de imágenes integrado; los prompts completos se conservan en prompts.json. Las identidades de negocio y avatares son monogramas SVG originales convertidos a WebP.

## Alcance

- Conexión fija a la base LOCAL definida en docker-compose.yml: 127.0.0.1:5434/venancio_conecta_db. No lee archivos .env ni utiliza sus credenciales.
- Solo crea o actualiza IDs con el prefijo demo_pertora_v1_. Los registros anteriores se conservan.
- Los 10 negocios pertenecen al comerciante de demostración existente del seed. No cambia su contraseña ni ningún otro dato de la cuenta.
- Nuevos perfiles con direcciones .invalid y contraseñas aleatorias no expuestas; avisos, correo y push desactivados.
- No crea reseñas, pedidos, cobros ni contactos reales. No llama servicios de correo, push o SMS.
- No inventa farmacias de guardia, transporte ni datos de utilidad pública.
- La identificación de demostración figura en las descripciones, biografías, condiciones de cupones y leyendas de imágenes. Los nombres se mantienen naturales para poder valorar el diseño.
- Fechas de eventos, empleos y cupones relativas al momento de la carga. Anuncios vigentes durante 90 días.
- Un negocio de lanches 24h permite probar «Aberto agora»; el resto tiene horarios distintos.
- Ofertas con precio anterior mayor que el actual, productos con stock y un producto agotado.
- Algunas fotos se reutilizan de forma coherente en catálogos, portadas y anuncios; no representan vistas distintas del mismo objeto.

## Comandos

Desde apps/backend:

```sh
node prisma/demo/seed-demo.cjs --plan
node prisma/demo/seed-demo.cjs
node prisma/demo/seed-demo.cjs --apply
node prisma/demo/seed-demo.cjs --verify
node prisma/demo/verify-http.cjs
```

Sin --apply, la base no se modifica. La carga es transaccional y los IDs estables evitan duplicados al repetirla. Antes de aplicar se guarda una copia de los registros anteriores de esta colección en uploads/demo/backups/ (no de cuentas ajenas). No realiza migraciones.

Las fotos finales, miniaturas, logos, avatares y manifiesto están en apps/backend/uploads/demo/, carpeta ya excluida de Git. Para trasladar la colección a otro equipo, copiar también esa carpeta. No basta con llevar solo los JSON.

Para preparar las imágenes iniciales, el comando --prepare-images recibe un JSON que relaciona cada clave de fotografía con la ruta absoluta de su PNG original generado:

```sh
node prisma/demo/seed-demo.cjs --prepare-images /ruta/generated-sources.json
```

Este paso utiliza optimizeImage, la misma conversión del backend: WebP hasta 1600 px, sin metadatos, y miniaturas de hasta 480 px. Se ejecuta una vez: no sobrescribe archivos existentes. Las rutas almacenadas en la base son relativas (/uploads/demo/...), compatibles con las URLs de la API en web y teléfono.

Para verificar después de un tiempo, volver a cargar la colección renueva las fechas; --verify exige eventos futuros y ofertas vigentes. No ejecutar el seed general para reiniciar esta colección.
