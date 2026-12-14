# Revisión de seguridad — Marielisa App (MVP, fase 1)

**Etapa 5 · Pruebas y seguridad** · 05/12/2026, actualizada el 06/12/2026 para la app Expo (Ruta B) y **el 07/12/2026 con Supabase y Gemini configurados** · Lista de `skill/mobile-app-builder/references/pruebas-y-seguridad.md`.
Estados: **Cumple**, **No cumple**, **No aplica** o **Pendiente** (se completa al configurar Supabase y publicar la política).

| # | Verificación | Estado | Evidencia |
|---|---|---|---|
| 1 | No hay claves secretas en el código de la app | **Cumple** | `revisar_secretos.py mobile/`, `supabase/` y `web/`: sin hallazgos (también en GitHub Actions). La clave de Gemini solo existe como secreto `GEMINI_API_KEY` de la Edge Function. `mobile/src/config.js` solo tiene la URL del proyecto y la clave **publishable** (`sb_publishable_…`), públicas por diseño; nunca la *secret* ni la *service_role*. El secreto `GEMINI_API_KEY` se guardó el 06/12/2026 en **Edge Functions → Secrets** (solo se ve su huella SHA256). Una prueba automática revisa que ningún archivo de la app contenga `GEMINI_API_KEY` ni una clave de Google (`AIza…`), y otra que la respuesta de la función nunca incluya la clave. |
| 2 | `.env` no está en el repositorio | **Cumple** | La app no usa archivos `.env`; `.gitignore` excluye `node_modules/` y `.expo/`. **Ojo con Snack:** el código de Snack es público si el Snack es público, por eso en él solo va lo mismo que en GitHub (nunca la clave de Gemini). |
| 3 | RLS activado en todas las tablas con datos | **Cumple** | `schema.sql` activa RLS en las 12 tablas; 96 pruebas SQL en verde. En Supabase (06/12/2026) ninguna tabla muestra el aviso "Unrestricted"; `payment-proofs` es privado y `product-photos` público. En el iPhone, la clienta solo vio su pedido y el personal vio el comprobante. |
| 4 | Una usuaria no puede ver datos de otra ni subir su perfil | **Cumple** | Base: T03–T09, T21, T04, T37, T40, T45–T46, T58, T65–T66 y T70–T72. App: las reglas de pantallas por perfil se prueban sin teléfono (`tests/routes.test.js`) y en el recorrido (la vendedora, la encargada y la clienta no abren pantallas ajenas). La seguridad real la da la base, no la pantalla. |
| 5 | La app solo pide los permisos que usa | **Cumple** | Solo fotos y cámara (`expo-image-picker`), con el texto del motivo en `app.json`; se piden al tocar "Subir comprobante", "Tomar foto" o "Elegir foto". Sin ubicación, contactos ni micrófono. Si la persona niega el permiso, la app explica cómo activarlo. |
| 6 | Solo datos ficticios en las pruebas | **Cumple** | `seed.js`, `tests/fixtures.js` y `pruebas.sql` usan nombres de ejemplo, celulares `09900000xx`, una cédula inventada y datos bancarios marcados "(cambiar)". Los datos de demostración solo existen en el teléfono de quien la usa. |
| 7 | Todo el tráfico es HTTPS | **Cumple** (Supabase, Gemini, Expo, Cloudflare) | supabase-js, la Edge Function, Gemini, Expo Snack y la página de Cloudflare usan HTTPS. La página pública solo tiene HTML y CSS, con una CSP que no permite scripts (`web/_headers`). |
| 8 | El contenido de IA está etiquetado y es corregible | **Cumple** | Cada respuesta lleva "Generado por IA" o "Respuesta calculada sin IA" (recorrido). La IA solo recibe cifras ya calculadas y no modifica datos. |
| 9 | Se limita el uso de la API de IA | **Cumple** | 30 consultas por persona al día (`consume_ai_quota()`, T44), pregunta de hasta 500 caracteres, contexto de hasta 60 KB, respuesta limitada y espera máxima de 12 s en la función y 15 s en la app. |
| 10 | Se puede borrar la cuenta o pedir el borrado | **Cumple** | HU-16 en la app Expo (recorrido): borra comprobantes, datos y la cuenta, y deja las compras como "Clienta eliminada". Quien compró sin cuenta lo pide por mensaje directo a @marielisa.ec en Instagram (`web/privacidad.html`, completada el 06/12/2026). |
| 11 | Dependencias sin vulnerabilidades críticas | **Pendiente** | Las dependencias son las que Expo fija para SDK 54 más supabase-js 2 (`mobile/package.json`). El equipo no instala nada (Snack las resuelve). Si se usa `npx expo start`, ejecutar `npm audit` en `mobile/` y revisar solo las críticas. |
| 12 | Política de privacidad en una URL pública | **Cumple** | https://proyecto-si-2p.ferincamera.workers.dev/privacidad.html (versión 1.0, 06/12/2026). La app muestra el mismo texto y enlaza a la versión publicada; una prueba automática verifica que sean iguales. |

## Revisiones adicionales

| Tema | Resultado |
|---|---|
| Inyección de HTML (XSS) | React Native muestra todo texto como texto (no interpreta HTML); el recorrido creó una prenda llamada `<b>Prueba</b>` y se vio tal cual. Una prueba revisa que la app no use `innerHTML` ni código de navegador. |
| Datos que quedan en el teléfono | Al cerrar sesión se borran el borrador de venta (con el celular de la clienta), los filtros y el chat del asistente (Error 12, D59); el recorrido lo comprueba al cambiar de usuaria. El carrito queda en el teléfono a propósito (HU-08 C6) y no tiene datos personales. La sesión de Supabase queda en AsyncStorage, que no está cifrado: es lo habitual en Expo, y "Cerrar sesión" la borra. |
| Fotos en el teléfono | En modo demostración la app guarda solo la dirección de la foto elegida; con Supabase sube la foto y no la guarda en el teléfono. |
| Totales manipulados desde el celular | `register_sale()` y `place_order()` calculan con los precios de la base; la app no envía precios (pruebas con Supabase simulado y T24a, T76). |
| Stock manipulado | Nadie puede escribir en `product_variants`; solo cambian las funciones del servidor, que dejan un movimiento con su autora (T18, T47). |
| Ventas simultáneas | Bloqueo `FOR UPDATE` probado con dos conexiones reales (`prueba_concurrencia.sh`, 06/12/2026). |
| Comprobantes de pago | Bucket privado `payment-proofs` por clienta, 5 MB como máximo; el personal los ve con enlaces de 10 minutos. |
| Recuperar contraseña | El código de 6 dígitos vence (lo controla Supabase), un código equivocado no cambia nada (prueba U y recorrido) y el mensaje inicial es igual exista o no el correo. **Limitación conocida (07/12/2026):** en el plan gratuito de Supabase no se puede editar la plantilla para enviar el código (cambio de Supabase del 03/06/2026) y el correo solo llega a direcciones del equipo. Hasta configurar un SMTP propio, la administradora cambia la contraseña desde el panel; funciona completo en el modo demostración. |
| Registro de cuentas | Abierto para clientas y sin confirmación de correo (`SUPUESTO`, D35); toda cuenta nueva nace como "clienta". Si aparecen cuentas falsas: activar confirmación y CAPTCHA en Supabase. |
| Expo Snack | Snack muestra el código a quien tenga el enlace y es una copia de `mobile/`. Solo contiene lo mismo que GitHub (URL y clave publishable); la clave de Gemini nunca se pegó en Snack ni en el chat con el agente. |
| Cuentas de prueba | Las 3 cuentas del personal usan correos ficticios (`tucorreo+…@gmail.com`) auto-confirmados; la contraseña no está en el repositorio ni en los documentos. |
| Fotos desde el repositorio | `PHOTOS_URL` apunta a `raw.githubusercontent.com` del repositorio público; solo son fotos de prendas autorizadas por Marielisa, sin datos personales. |
| Datos personales y Gemini | El contexto solo lleva cifras de stock y ventas, sin datos personales. |
| Ley Orgánica de Protección de Datos Personales | Política pública, aceptación con versión y fecha, mínimo de datos y acceso por perfil. Datos de contacto y plazos completados el 06/12/2026 (1 año para el personal, 2 años para clientas). |

## Versión 2.1.0 (13/12/2026)

| Tema | Resultado |
|---|---|
| Claves secretas | **Cumple.** `revisar_secretos.py` en `mobile/`, `supabase/` y `web/`: sin hallazgos. La clave de Gemini sigue solo en los secretos de la Edge Function. |
| Una clienta pide el modo del personal | **Cumple.** El modo lo decide `consume_ai_quota()` con la sesión y el perfil en la base; la función ignora el `mode` y el contexto que mande el teléfono (prueba de la Edge Function, T06 y T98–T100). |
| Qué recibe Gemini del asistente de la clienta | **Cumple.** Solo el contexto que arma `customer_assistant_context()` con `auth.uid()`: catálogo con "Disponible"/"Agotada" (sin cantidades), reglas de compra y sus pedidos. Pruebas automáticas: sin cantidades exactas ni claves de stock, sin pedidos ni datos de otras clientas y sin su nombre, cédula, correo, celular o dirección (U y T94–T96). |
| Costo y abuso de la IA | **Cumple.** 10 preguntas al día por clienta (`customer_ai_daily_limit`), preguntas de hasta 300 caracteres en la app y 500 en la función, respuesta limitada y espera máxima de 12 s. |
| Respuestas inventadas | **Mitigado.** Instrucción de responder solo con el contexto y empezar con "No tengo esa información"; la app ofrece "Contactar a Marielisa". Las respuestas llevan "Generado por IA". Se revisa con M26–M27. |
| Contraseñas por fuerza bruta (H2) | **Mitigado.** Bloqueo de 60 s tras 5 contraseñas incorrectas en el teléfono (se puede saltar reinstalando la app); la protección del servidor son los límites de intentos de Supabase Auth (**Authentication → Rate Limits**). |
| Correos inventados (H3) | **Riesgo aceptado** (D74): sin SMTP propio no se confirman los correos. Toda cuenta nueva es clienta, no ve datos del personal y sus pedidos necesitan comprobante verificado. |
| Enlace externo (H4) | El botón abre solo la dirección fija de Instagram del negocio; no envía datos de la clienta. |
| Política de privacidad | **Cumple.** Versión 1.1 en la web y en la app (prueba "política"), con lo que recibe Gemini del asistente de la clienta; todas la vuelven a aceptar. |
