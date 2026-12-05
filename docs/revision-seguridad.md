# Revisión de seguridad — Marielisa App (MVP, fase 1)

**Etapa 5 · Pruebas y seguridad** · 05/12/2026 (actualizada con las compras de clientas) · Lista de `skill/mobile-app-builder/references/pruebas-y-seguridad.md`.
Estados: **Cumple**, **No cumple**, **No aplica** o **Pendiente** (se completa al configurar Supabase y Cloudflare).

| # | Verificación | Estado | Evidencia |
|---|---|---|---|
| 1 | No hay claves secretas en el código del cliente | **Cumple** | `revisar_secretos.py app/` y `supabase/`: sin hallazgos. La clave de Gemini solo existe como secreto `GEMINI_API_KEY` de la Edge Function. `js/config.js` solo admite la URL y la clave pública (anon/publishable), que son públicas por diseño. Una prueba comprueba que la respuesta de la función nunca incluye la clave. |
| 2 | `.env` no está en el repositorio | **Cumple** | La Ruta A0 no usa archivos `.env`; no hay ninguno en el proyecto. |
| 3 | RLS activado en todas las tablas con datos | **Cumple** (en local) / **Pendiente** (en Supabase) | `schema.sql` activa RLS en las 12 tablas y quita todos los permisos de tabla a visitantes sin sesión (solo pueden llamar al catálogo y a los datos de la tienda). 96 pruebas SQL pasan. Al configurar Supabase, revisar en *Table Editor* que cada tabla muestre "RLS enabled". |
| 4 | Una usuaria no puede ver datos de otra ni subir su perfil | **Cumple** | Una clienta no ve pedidos, comprobantes ni carpetas de otra (T65–T66, T70–T72) ni el stock exacto (T58). Pruebas SQL T03–T09 (clienta y visitante), T21 y T04 (nadie cambia su perfil), T37 (la encargada no ve clientas), T40 (siempre queda una administradora), T45–T46 (cuenta desactivada). |
| 5 | La app solo pide los permisos que usa | **Cumple** | El manifest no pide permisos. La cámara solo se usa al elegir "Tomar o elegir foto" (el sistema pregunta). `_headers` bloquea ubicación, micrófono y pagos. |
| 6 | Solo datos ficticios en las pruebas | **Cumple** | `seed.js`, `fixtures.js` y `pruebas.sql` usan nombres de ejemplo ("María Ejemplo"), celulares `09900000xx`, una cédula inventada con dígito verificador válido (`1203456783`), datos bancarios marcados "(cambiar)" y comprobantes de ejemplo. Las cuentas de demostración solo existen en el navegador. |
| 7 | Todo el tráfico es HTTPS | **Pendiente** (se cumple al publicar) | Cloudflare Pages, Supabase, la Edge Function, Gemini y el CDN usan HTTPS. La CSP de `_headers` solo permite conexiones a `*.supabase.co` y `cdn.jsdelivr.net`. |
| 8 | El contenido de IA está etiquetado y es corregible | **Cumple** | Cada respuesta lleva "Generado por IA" o "Respuesta calculada sin IA". La IA solo recibe cifras ya calculadas por la app y no modifica datos: es una consulta, no registra nada. |
| 9 | Se limita el uso de la API de IA | **Cumple** | 30 consultas por persona al día (`consume_ai_quota()` en la base, prueba T44), pregunta de hasta 500 caracteres, contexto de hasta 60 KB, respuesta limitada y espera máxima de 12 s. Recomendado: no activar facturación en Google AI Studio mientras se use el nivel gratuito (tope de gasto $10 del caso de negocio). |
| 10 | Se puede borrar la cuenta o pedir el borrado | **Cumple** | HU-16: "Eliminar mi cuenta" borra comprobantes (Storage), cédula, celular, dirección y la cuenta de Auth, y deja las compras como "Clienta eliminada" (T88–T91 y recorrido). Quien compró sin cuenta lo pide por WhatsApp o correo (`privacidad.html`; **falta completar** el número y el correo). |
| 11 | Dependencias sin vulnerabilidades críticas | **Cumple** | No hay dependencias instaladas (`npm audit` no aplica). La única librería, supabase-js v2, se carga desde jsDelivr solo en modo nube. |

## Revisiones adicionales

| Tema | Resultado |
|---|---|
| Inyección de HTML (XSS) | Todo dato escrito por una usuaria se escapa con `esc()` antes de mostrarse; el recorrido creó una prenda llamada `<b>Prueba</b>` y se mostró como texto. La CSP no permite scripts en línea ni de otros dominios. |
| Totales manipulados desde el celular | `register_sale()` calcula el total con los precios de la base; la app no envía precios (prueba U con Supabase simulado y T24a). |
| Stock manipulado | Nadie puede escribir en `product_variants`; solo cambian `register_sale()` y `adjust_stock()`, que dejan un movimiento con su autora (T18, T47). |
| Ventas simultáneas | Bloqueo `FOR UPDATE` probado con dos conexiones reales (`prueba_concurrencia.sh`). |
| Datos de clientas | Están en `sale_customers`, que solo leen la administradora y las vendedoras. El asistente no los recibe (prueba U del contexto) y la Edge Function no registra preguntas ni contexto. |
| Registro de cuentas | Abierto para clientas y sin confirmación de correo (`SUPUESTO`, D35). Toda cuenta nueva nace como "clienta", sin acceso al personal, y nadie puede subirse de perfil (T04, T21). Si aparecen cuentas falsas: activar confirmación de correo y CAPTCHA en Supabase. |
| Comprobantes de pago | Bucket privado `payment-proofs` con carpeta por clienta, límite de 5 MB e imagen o PDF en la app y en el servidor; el personal los ve con enlaces temporales de 10 minutos. |
| Pedidos manipulados desde el celular | `place_order()` recalcula subtotal, envío y total con los precios de la base y solo acepta clientas; el estado solo cambia con funciones que validan el orden de HU-09 (T76, T81). |
| Stock reservado por pedidos falsos | Las reservas vencen a las 48 horas y el stock vuelve (T86–T87). |
| Cédula | Opcional, validada con dígito verificador, visible solo para la propia clienta (enmascarada en "Mi cuenta"); no se envía al asistente. |
| Recuperar contraseña | El mensaje es igual exista o no el correo, para no revelar cuentas. |
| Datos personales y Gemini | El plan gratuito de Gemini puede usar las solicitudes para mejorar sus servicios; por eso el contexto solo lleva cifras de stock y ventas, sin datos personales. |
| Ley Orgánica de Protección de Datos Personales | Política pública, aceptación con versión y fecha, mínimo de datos (nombre y celular opcionales) y acceso por perfil. Antes de producción, el negocio debe completar los datos de contacto y los plazos de `privacidad.html`. |
