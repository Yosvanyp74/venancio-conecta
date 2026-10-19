# Textos legales (BORRADORES)

Estos documentos son **borradores** redactados a partir de lo que la aplicación hace hoy (ver el código).
No son asesoría legal: deben ser revisados y completados por un abogado antes de publicarse.

- `termos-de-uso.pt.md` / `terminos-de-uso.es.md`
- `politica-de-privacidade.pt.md` / `politica-de-privacidad.es.md`

## Datos que hay que completar antes de publicar

Marcados como `[[ ... ]]` dentro de los textos:

1. Razón social, CNPJ y domicilio del responsable.
2. Correo del encargado de datos (DPO / canal LGPD) y correo de contacto.
3. Foro y ley aplicable (el borrador propone Brasil, comarca de Venâncio Aires/RS).
4. Edad mínima (el borrador usa 18 años; confirmar si se permite 13-17 con responsable).
5. Si habrá pagos, suscripciones o anuncios destacados de pago (hoy no hay procesamiento de pagos).
6. Proveedores de infraestructura (hosting, correo, notificaciones push) y país donde se alojan los datos.
7. Plazos de conservación de datos.

## Hechos de la aplicación en los que se basan (verificar que sigan siendo ciertos)

- Registro con nombre, apellido, correo, contraseña (guardada con hash), teléfono opcional, ciudad/estado opcionales.
- Perfil opcional: foto, biografía, dirección, coordenadas.
- Contenido del usuario: publicaciones con fotos, negocios, reseñas, mensajes privados, favoritos, denuncias, candidaturas a empleos, RSVP a eventos.
- Ubicación: solo si el usuario la comparte (al registrar un negocio); si no, se usa el centro de la ciudad.
- Dispositivo: token de notificaciones push (`DeviceToken`: token y plataforma).
- Registros técnicos: `ActivityLog` guarda acción, IP y user agent; `SearchHistory` guarda las búsquedas del usuario.
- Sesión: tokens de acceso/refresco guardados en el almacenamiento local del navegador/dispositivo.
- No se detectaron SDK de analítica o publicidad de terceros en el código.
- No hay procesamiento de pagos implementado (existen modelos de pago en la base de datos, sin integración).
