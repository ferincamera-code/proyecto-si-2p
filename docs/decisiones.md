# Decisiones técnicas — Marielisa App (MVP, fase 1)

**Etapa 4 · Construcción** · Equipo: Valeska Montecé y Fernanda Inca · 05/12/2026
**Base:** `arquitectura.md`, `mapa-pantallas.md` e `historias-usuario.md` (15 historias Must desde el cambio de alcance de las 12:07; las decisiones D34–D49 son de esa ampliación).

Cada decisión indica su motivo. Las que se apartan de `arquitectura.md` están marcadas con **Cambio**.

**06/12/2026:** la app pasó a React Native con Expo SDK 54 (sección 9, D54–D66). Las decisiones de datos, reglas, pedidos y asistente (D2 en adelante) siguen vigentes; las propias de la PWA (D1, el service worker, `#/` y CSP de la app) quedan reemplazadas por D54–D66.

## 1. Estructura y tecnología

| # | Decisión | Motivo |
|---|---|---|
| D1 | Ruta A0: HTML, CSS y JavaScript con módulos ES, sin compilación ni dependencias. La única librería externa (supabase-js) se carga desde un CDN y **solo en modo nube**. | El equipo trabaja solo desde la web de GitHub. El modo demostración funciona sin internet y sin CDN. |
| D2 | Código en `app/` (lo que se publica), base de datos y función de IA en `supabase/`, pruebas de navegador en `tests-e2e/` y el workflow en `.github/workflows/`. | Cloudflare publica solo `app/`; las pruebas SQL y la Edge Function no se publican como parte de la web. |
| D3 | Una interfaz de datos única (`js/services/api.js`) con dos implementaciones: `local.js` (demostración) y `cloud.js` (Supabase). Las pantallas no llaman a Supabase directamente. | Pasar a la nube es solo cambiar `js/config.js`; las pantallas son las mismas. |
| D4 | `local.js` reproduce las reglas del servidor: permisos por perfil, revisión de stock al guardar, aviso de duplicados, doble toque, límite del asistente y ocultar los datos de clientas a la encargada. | Así la demostración se comporta como la app real y se puede probar desde el primer día. |
| D5 | Lógica pura en `js/core/` (validaciones, stock, ventas, alertas, asistente por reglas y permisos), sin acceso a pantalla ni a datos. | Se prueba con `node --test` sin instalar nada. |
| D6 | Rutas con `#/` y enrutador propio en `js/app.js`, que revisa el perfil en **cada** cambio de pantalla. | Funciona en cualquier hosting estático; escribir la dirección de una pantalla no salta el control (HU-01 C2). |

## 2. Modo demostración

| # | Decisión | Motivo |
|---|---|---|
| D7 | `CONFIG.DEMO = true` por defecto. Los datos ficticios (8 prendas, unas 70 ventas de las últimas 3 semanas en los 5 canales y 5 cuentas) se generan en el navegador, se guardan en `localStorage` y se pueden restablecer en **Más**. | El equipo pidió ver la app funcionando desde el inicio. |
| D8 | Cuentas de demostración: `admin@demo.ec`, `vendedora@demo.ec`, `vendedora2@demo.ec`, `inventario@demo.ec` y `clienta@demo.ec`, todas con la contraseña `demo1234`, visibles en la pantalla de inicio de sesión solo en modo demostración. | Facilita la presentación. Son cuentas ficticias que solo existen en el navegador; en modo nube esa caja no aparece. |
| D9 | En demostración el asistente **no** llama a Gemini: responde por reglas con el mismo contexto y lo indica ("Modo demostración: respuesta calculada sin IA"). | La clave de Gemini nunca puede estar en el celular. La llamada real se hace desde la Edge Function. |
| D10 | La marca de agua "DEMO" aparece en la barra superior mientras `DEMO = true`. | Evita confundir datos ficticios con datos reales. |

## 3. Pantallas y comportamiento

| # | Decisión | Motivo |
|---|---|---|
| D11 | **Cambio:** la vendedora entra directamente a "Nueva venta" (P6) al iniciar sesión; la administradora y la encargada entran a "Inicio" (P4). La vendedora sigue teniendo la pestaña Inicio. | HU-01 C1 dice que la vendedora "entra a Registrar venta"; el mapa de pantallas llevaba a todas a P4. Se siguió el criterio de aceptación. |
| D12 | El formulario de venta se guarda como borrador en `sessionStorage` mientras se llena. | HU-11 C2: si no hay conexión o hay un error, lo llenado no se borra, aunque se cambie de pantalla. |
| D13 | Cada intento de venta lleva un `client_request_id` nuevo; si se cambia el contenido de la venta, se genera otro. El botón se bloquea mientras se guarda. | HU-10 C2: un doble toque o un reintento tras perder la conexión devuelve la misma venta en lugar de crear otra. |
| D14 | Una venta se considera posible duplicado si en los últimos 10 minutos hay otra con el mismo canal y exactamente las mismas prendas y cantidades; si la nueva venta tiene celular, también debe coincidir el celular. | Interpretación de HU-10 C1 ("y el mismo celular, si se ingresó"). |
| D15 | Las prendas nunca se eliminan: "Desactivar" las oculta de Nueva venta y conserva sus ventas. Las variantes guardadas no se borran; se pueden agregar tallas y colores nuevos. | HU-04 C4 y la tabla RLS (borrar: nadie). |
| D16 | Las fotos se reducen en el celular a 640 px (JPEG) antes de subirlas al bucket público `product-photos`. | Ahorra datos móviles y espacio del plan gratuito; las fotos de prendas no tienen datos personales. |
| D17 | La administradora puede cambiar el límite de stock bajo desde **Más**. | HU-12 lo marca como `SUPUESTO` "que se puede cambiar". |
| D18 | El texto de la política vive en `privacidad.html` (pública, sin iniciar sesión) y la app lo carga desde ahí para mostrarlo y pedir la aceptación. | Un solo texto: no se desactualiza entre la página pública y la app (HU-15 C1 y C2). |
| D19 | **Color de marca `SUPUESTO`:** `#8B3A62` (ciruela). Se cambia en `app/css/styles.css` (`--brand`) y en `manifest.webmanifest` (`theme_color`). El ícono es una "M" generada para el MVP, no el logo real. | No se pudo confirmar el color ni obtener el logo oficial; el equipo debe reemplazarlos si el negocio los entrega. |

## 4. Base de datos (Supabase)

| # | Decisión | Motivo |
|---|---|---|
| D20 | `schema.sql` crea las 9 tablas, RLS, triggers y funciones. Se pega una sola vez en el editor SQL. | El equipo no usa la CLI de Supabase. |
| D21 | **Cambio:** se agregaron 4 funciones al diseño: `save_product()` (crea la prenda y sus variantes en una sola operación), `staff_directory()` (nombres del personal para "quién registró"), `consume_ai_quota()` (cuenta las consultas del asistente) y `setting_int()` (lee la configuración). | `profiles` solo deja leer la propia fila, así que hacía falta una forma segura de mostrar el nombre de quien registró una venta o un movimiento. El conteo del asistente con una función evita guardar la clave secreta de Supabase en la Edge Function. |
| D22 | Permisos por columna además de RLS: el personal solo puede editar `full_name`, `role` y `active` en `profiles` (con el trigger `protect_role`) y `value` en `settings`. Nadie puede escribir directamente en ventas, variantes ni movimientos. | Defensa en dos capas: aunque alguien modifique el código del celular, la base rechaza el cambio. |
| D23 | Los mensajes de error de las funciones del servidor están escritos para la usuaria ("Ya no hay stock de Falda short M / Beige") y la app los muestra tal cual. | Mismo texto en demostración y en la nube; se prueban en ambos. |
| D24 | ~~El registro público de cuentas queda desactivado~~ **Reemplazada por D35.** El personal se sigue creando desde el panel y su perfil se asigna con una línea de SQL (ver `configuracion-nube.md`). | No existe HU-03 todavía. |

## 5. Asistente con IA (HU-14)

| # | Decisión | Motivo |
|---|---|---|
| D25 | Modelo en el secreto `GEMINI_MODEL`, por defecto `gemini-flash-lite-latest` (alias que Google actualiza solo). Para fijar una versión estable se puede poner, por ejemplo, `gemini-3.5-flash-lite` o `gemini-3.1-flash-lite`, que figuran en la lista de modelos de la documentación de Gemini consultada el 05/12/2026. **Confirmar en Google AI Studio** antes de la entrega. | Los nombres de modelo cambian varias veces al año; cambiarlo no requiere tocar código. |
| D26 | **Cambio:** `maxOutputTokens` = 1024 (secreto opcional `GEMINI_MAX_TOKENS`) en lugar de 300; la instrucción pide máximo 80 palabras. | Los modelos recientes pueden gastar parte del límite de salida en "pensar"; con 300 la respuesta podía quedar vacía. La longitud se controla con la instrucción. |
| D27 | La Edge Function verifica ella misma la sesión de la usuaria (`auth.getUser`) y usa la clave pública del proyecto (anon o publishable). Funciona con "Verify JWT" activado o desactivado. | Supabase anunció que las claves `anon`/`service_role` se retirarán a inicios de 2027 en favor de las claves *publishable*/*secret*; así la función sigue funcionando con ambas. |
| D28 | La Edge Function no guarda ni registra la pregunta ni el contexto; solo registra códigos de error. El contexto se arma en la app sin leer `sale_customers`. | Privacidad (HU-14 C5). |
| D29 | Espera máxima: 12 s en la función y 15 s en la app; después, respuesta por reglas con la etiqueta "El asistente no está disponible; respuesta calculada sin IA". | HU-14 C4. |

## 6. Publicación y sin conexión

| # | Decisión | Motivo |
|---|---|---|
| D30 | Cloudflare Pages con: comando de compilación `exit 0` (o vacío) y carpeta de salida `app`. | Equivale a lo definido en `arquitectura.md` ("Root directory = app"); indicar la carpeta de salida es la forma que la documentación de Cloudflare describe para sitios sin compilación. La elección de Cloudflare (uso comercial permitido en el plan gratuito) se revisó el 04/12/2026 (bitácora, fila 2). |
| D31 | `app/_headers` agrega encabezados de seguridad en Cloudflare: CSP que solo permite scripts propios y de `cdn.jsdelivr.net`, conexiones a `*.supabase.co`, sin iframes, `nosniff` y sin permisos de ubicación, micrófono ni pagos. | Reduce el riesgo de inyección de código y de que la app se incruste en otra página. |
| D32 | Service worker "red primero": siempre intenta descargar la versión nueva y usa la copia guardada solo sin conexión. | Un cambio publicado en Cloudflare llega de inmediato a los celulares sin tener que cambiar números de versión. |
| D33 | En modo nube, la app abre sin conexión y avisa "Sin conexión"; consultar y guardar datos requiere internet (como define `arquitectura.md`). Si se abre por primera vez en el día sin internet, muestra "Revisa tu internet y recarga". | Guardar ventas sin conexión para sincronizarlas después pondría en riesgo el stock (dos ventas de la última unidad). |

## 7. Compras de clientas (cambio de alcance del 05/12/2026)

| # | Decisión | Motivo |
|---|---|---|
| D34 | El catálogo, la ficha de la prenda y el carrito se ven **sin cuenta**; la cuenta se pide al confirmar el pedido, y después de crearla o iniciar sesión la clienta vuelve a su carrito. | Una clienta nueva puede mirar antes de registrarse; así no se pierden ventas por pedir la cuenta demasiado pronto. |
| D35 | **Cambio:** el registro público de Supabase queda activado y sin confirmación de correo (`SUPUESTO`). Toda cuenta nueva nace como `customer` y no ve nada del personal. | HU-02 C1 pide entrar al catálogo al crear la cuenta. Si aparecen cuentas falsas, se activa la confirmación de correo y el CAPTCHA de Supabase. |
| D36 | Las clientas y los visitantes no leen `products` ni `product_variants`: el catálogo sale de la función `catalog()`, que entrega "Disponible", "Últimas unidades" (3 o menos) o "Agotado". | HU-07 C4: nunca ven la cantidad exacta, aunque modifiquen la app. |
| D37 | Al confirmar el pedido se **reservan** las unidades (se descuentan del stock con un movimiento "Pedido (reserva)"). Si se cancela o vence, vuelven con "Pedido cancelado". Al confirmar el pago no se descuenta otra vez. | HU-08 C1, C5 y HU-09 C4; evita vender en la tienda lo que una clienta ya pidió. |
| D38 | Vencimiento de 48 horas sin tareas programadas: `expire_overdue_orders()` se ejecuta al abrir el catálogo, al listar pedidos y al crear o revisar uno. | El equipo no usa terminal ni tareas programadas; el stock vuelve en cuanto alguien abre la app. |
| D39 | "Pago confirmado" crea una venta del canal **App** con las prendas del pedido, por el valor de las prendas (sin el envío). El canal App no se puede elegir en "Nueva venta". | HU-09 C1; el envío no es venta de prendas y así los reportes de prendas y canales no se inflan. |
| D40 | Si se cancela un pedido ya pagado, su venta queda **anulada** (se muestra tachada y no cuenta en los totales ni en el asistente). | HU-09 C4 permite cancelar cualquier pedido no entregado; la devolución de la transferencia se hace fuera de la app. |
| D41 | El pedido guarda una copia del nombre, celular y dirección de la clienta, y de nombre, talla y color de cada prenda. | El personal despacha sin leer los perfiles de las clientas, y la clienta ve su pedido aunque la prenda cambie después. |
| D42 | Comprobantes en el bucket **privado** `payment-proofs`, en la carpeta de cada clienta; el personal los ve con enlaces que vencen en 10 minutos. Límite de 5 MB e imagen o PDF en la app y en el bucket. | HU-08 C2 y C3, y privacidad de datos bancarios de las clientas. |
| D43 | Rechazar un pago exige motivo, devuelve el pedido a "Pendiente de pago" y reinicia el plazo de 48 horas (`SUPUESTO`). | HU-09 C2 y HU-18 C2: la clienta necesita tiempo para subir otro comprobante. |
| D44 | Tarifa de envío fija de $5,00 a todo Ecuador (`SUPUESTO`); retiro en tienda sin costo. La administradora la cambia en **Más → Ajustes**. | El equipo no indicó cómo se cobra el envío. |
| D45 | Datos para la transferencia ficticios (`SUPUESTO`) hasta que la administradora escriba los reales en **Más → Ajustes**; se muestran a la clienta al pedir. | El equipo no entregó los datos bancarios; así no se escriben en el código. |
| D46 | La cédula se valida con el dígito verificador (módulo 10) en la app y en la base. | HU-02 C3. |
| D47 | "Eliminar mi cuenta" primero borra los comprobantes con la API de Storage, luego cancela los pedidos pendientes, anonimiza pedidos y ventas ("Clienta eliminada") y borra la cuenta de Auth. Con un pedido pagado, enviado o listo para retirar, no se permite. | HU-16; Supabase no permite borrar archivos de Storage con SQL (lección del skill). |
| D48 | Pantallas de pedidos del personal dentro de Ventas (aviso en Inicio y acceso en Ventas), sin agregar una sexta pestaña. La encargada no ve pedidos. | Una barra con 6 pestañas no cabe bien en teléfonos de 320 px; los pedidos tienen datos personales. |
| D49 | En modo demostración las fotos de las prendas son ilustraciones originales generadas por la app y los comprobantes de ejemplo son imágenes ficticias. | No hay fotos reales del negocio en el proyecto; la administradora las reemplaza en Inventario → Editar prenda. |

## 8. Catálogo real (05/12/2026, 16:35)

| # | Decisión | Motivo |
|---|---|---|
| D50 | El modo demostración usa las 16 prendas reales de Marielisa con las fotos que entregó el equipo, reducidas a 750 × 1000 px en JPEG (ahora en `mobile/assets/productos/`, 1,1 MB en total). Nombres y categorías salen del código de cada foto (V = vestido, B = blusa, P = pantalón, C = conjunto); precios, tallas (S, M y L), un color por prenda y stock son `SUPUESTO`. | El equipo entregó las fotos pero no los precios ni las tallas. |
| D51 | Para Supabase, `supabase/catalogo_inicial.sql` carga las mismas 16 prendas con stock 0 y su foto en `product-photos/products/`. | Evita crear 16 prendas a mano y no exige terminal. |
| D52 | Bellini y Magnolia tienen una segunda foto (espalda). La app guarda una foto por prenda, así que se usa la de frente; una galería de fotos queda para después (requiere una tabla de fotos). | Mantener el modelo de datos aprobado. |
| D53 | Las fotos de producto se muestran en formato vertical 3:4, recortadas desde arriba. | Son fotos verticales con modelo; en formato cuadrado se veían pequeñas. |

## 9. Cambio de ruta a Expo (06/12/2026)

El profesor pide que la app se pruebe con **Expo Go**. Se pasa de la Ruta A0 (PWA) a la Ruta B (React Native con Expo).

| # | Decisión | Motivo |
|---|---|---|
| D54 | **Expo SDK 54** (React Native 0.81.5, React 19.1.0) con las versiones de dependencias que Expo fija para ese SDK. | Expo Go de la App Store se quedó en SDK 54 (las versiones 55 y posteriores no están en la App Store) y Google Play también ofrece SDK 54: con otra versión las compañeras con iPhone no podrían abrir la app. Lo pidió el equipo. |
| D55 | La app vive en `mobile/` y se prueba con **Expo Snack** importando esa carpeta del repositorio de GitHub; la alternativa en clase es `npx expo start --tunnel`. | El equipo no usa terminal: Snack compila en la nube y muestra un QR para Expo Go a cualquier hora. |
| D56 | Solo dependencias incluidas en Expo Go: AsyncStorage, NetInfo, expo-image-picker, safe-area-context, vector-icons y status-bar, más supabase-js (JavaScript puro). Sin módulos nativos propios ni compilación. | Expo Go solo trae un conjunto fijo de módulos nativos; un módulo fuera de ese conjunto exige una compilación propia (EAS), que no cabe en Snack. |
| D57 | Navegación propia (`src/navigation/routes.js` + `App.js`) en lugar de React Navigation, con los mismos nombres de pantalla de la PWA. | Menos dependencias para Snack; las reglas de acceso quedan en un módulo sin React que se prueba con `node --test`, y los documentos y pruebas conservan los nombres. |
| D58 | Recuperar contraseña con un **código de 6 dígitos** del correo (`verifyOtp` tipo `recovery`) y la contraseña nueva en la misma pantalla. En demostración el código es 123456. | Expo Go no puede abrir el enlace de recuperación de la web. Requiere agregar `{{ .Token }}` a la plantilla "Reset Password" de Supabase. |
| D59 | `src/services/storage.js` carga AsyncStorage en memoria al abrir la app y guarda cada cambio en segundo plano, en orden. Borradores, filtros y chat del asistente quedan solo en memoria y **se borran al cerrar sesión**. | `local.js` y el carrito leen de forma inmediata como en la web y se reutilizan sin cambios. Borrar al cerrar sesión evita que otra persona del negocio vea el chat o el borrador con el celular de una clienta (Error 12). |
| D60 | En demostración, las fotos tomadas en el teléfono (prenda o comprobante) se guardan como dirección del archivo en el teléfono, no dentro de los datos; las fotos de las 16 prendas van incluidas en la app (`assets/productos/`). | En Android AsyncStorage falla con valores de más de 2 MB; una foto en base64 dentro de los datos lo superaría. |
| D61 | Con Supabase, las fotos se suben en base64 convertido a bytes (`src/services/base64.js`). | Es la forma que funciona en React Native con supabase-js; no hay `Blob` de archivos como en el navegador. |
| D62 | El comprobante se sube como **foto o captura** (galería). El servidor sigue aceptando PDF. | Elegir un PDF necesitaría `expo-document-picker` y leer el archivo con `expo-file-system`; las clientas suelen tener una captura de la transferencia. |
| D63 | Sesión de Supabase en AsyncStorage, sin leer enlaces (`detectSessionInUrl: false`) y renovándose solo con la app en pantalla (AppState). | Recomendación de Supabase para React Native. |
| D64 | La política de privacidad se publica en `web/privacidad.html` (Cloudflare, misma configuración con `wrangler.jsonc` → `./web`) y la app muestra el mismo texto (`src/content/privacyPolicy.js`). Una prueba automática compara los dos textos. | El Avance 2 pide una URL pública y la app ya no es una página web. |
| D65 | Recorrido automático de las 22 pantallas en un navegador con piezas de reemplazo de React Native (`tests-e2e/expo-web/`), además de la prueba manual con Expo Go. Las piezas fallan si hay texto fuera de `<Text>` o imágenes sin tamaño, dos errores que cierran la app en un teléfono. | Sin terminal ni teléfono en el agente, es la forma de comprobar automáticamente los flujos completos; GitHub Actions lo ejecuta en cada cambio. |
| D66 | Se retiran la PWA (`app/`), su service worker y su prueba de instalabilidad; sus capturas quedan en `evidencia/etapa5-pwa/`. | Mantener dos apps duplicaría el trabajo; la PWA queda en el historial de GitHub. |

## 9b. Ajustes al probar en un iPhone y conectar la nube (06–07/12/2026)

| # | Decisión | Motivo |
|---|---|---|
| D67 | El código se sube a Snack arrastrando el contenido de `mobile/`; Snack y GitHub son dos copias y cada cambio se hace en las dos. | Expo deshabilitó "Import git repository" en Snack (Error 13). |
| D68 | Sin `index.js` ni `"main"` en `package.json`: Expo arranca desde `App.js`. | Snack no usa `registerRootComponent` y mostraba "No default export" (Error 14). |
| D69 | Sin `react-native-url-polyfill`. | Expo SDK 54 ya trae `URL`; el polyfill rompía `createClient` en Expo Go (Error 15). |
| D70 | Si una foto incluida no carga, la app la toma del repositorio público (`PHOTOS_URL`). | En Expo Go desde Snack las fotos incluidas no cargaban en el iPhone (Error 16). |
| D71 | La recuperación de contraseña por correo queda para cuando haya un SMTP propio; mientras tanto, la administradora la cambia desde Supabase. | El plan gratuito no permite editar plantillas desde el 03/06/2026 (Error 17). |
| D72 | La cuenta de desarrollador es la de **expo.dev** (`ferincamera`), no la de Google Play. | Indicación del profesor: la app se prueba con Expo Go; Google Play ($25) queda fuera del MVP. |
| D73 | El recorrido automático fuerza el modo demostración aunque `config.js` apunte a Supabase. | El recorrido no tiene red ni backend; así Actions sigue en verde con la app conectada. |

## 9c. Versión 2.1.0: hallazgos de la prueba cerrada (13/12/2026)

Hallazgos de `prueba-cerrada-expo-go.md`. H1 (cuentas de Expo) y H5 (pocos productos) no son de código.

| # | Decisión | Motivo |
|---|---|---|
| D74 | **H3 no se corrige en código:** se siguen aceptando cuentas con correos que no se verifican ("Confirm email" desactivado, D35). | Para confirmar un correo, Supabase tiene que enviar un mensaje. En el plan gratuito, sin un SMTP propio, los correos de Supabase están muy limitados y las plantillas no se pueden editar (D71, Error 17), así que activar la confirmación dejaría a clientas reales sin poder entrar. Se mitiga así: toda cuenta nueva nace como clienta (no ve nada del personal), un pedido necesita celular válido y comprobante de pago, y la vendedora verifica cada pago. Cuando el negocio tenga un SMTP propio (por ejemplo, el correo de su dominio), se activa **Confirm email** en Supabase sin cambiar la app: ya muestra "Te enviamos un correo para confirmar tu cuenta". |
| D75 | **HU-21:** la misma Edge Function `assistant` atiende a clientas y personal. El modo lo decide la base de datos con la sesión de quien llama: `consume_ai_quota()` devuelve `mode` = `staff` o `customer` según su perfil. El teléfono de la clienta solo envía la pregunta; si manda un contexto o un "modo", la función los ignora. | Una clienta no puede pedir el modo del personal ni ver stock o ventas aunque modifique la app. Una sola función, un solo secreto de Gemini y un solo contador. |
| D76 | El contexto de la clienta lo arma el servidor (`customer_assistant_context()`, SQL): catálogo con "Disponible"/"Agotada" por talla y color, reglas de compra y sus pedidos (número, estado, prendas y total). La app arma el mismo contexto (`core/customerAssistant.js`) solo para responder por reglas en demostración, sin conexión o si falla la IA, y nunca lo envía. | Mismo patrón de contexto precalculado del asistente del personal (Gemini solo redacta), pero con la seguridad en el servidor: la consulta usa `auth.uid()` y solo lee los pedidos de esa clienta. |
| D77 | En el contexto de la clienta, "Últimas unidades" se muestra como "Disponible". | "Últimas unidades" insinúa cuántas quedan (3 o menos); el requisito es dar solo "Disponible" o "Agotada". El catálogo de la app sigue mostrando "Últimas unidades" (HU-07). |
| D78 | Límite de **10 preguntas al día por clienta** (`SUPUESTO`, ajuste `customer_ai_daily_limit`), contado en la misma tabla `ai_usage`. El personal mantiene sus 30. | Controla el costo de Gemini con muchas clientas; el valor se cambia en la tabla `settings` sin tocar la app. |
| D79 | Si la respuesta no está en los datos, Gemini debe empezar con "No tengo esa información"; la función marca `unknown` y la app muestra "Contactar a Marielisa". Las respuestas por reglas hacen lo mismo. | Requisito de HU-21 C5: nunca inventar (horarios, cambios, tiempos de entrega). |
| D80 | **H4:** "Contactar a Marielisa" abre https://instagram.com/marielisa.ec (constante `CONTACT_URL`) en Mi cuenta, en el pedido de la clienta y en su asistente. | Es el canal que el negocio ya atiende. Si después prefieren WhatsApp, se cambia solo la constante. |
| D81 | **H2:** en Ingresar, 5 contraseñas incorrectas seguidas bloquean el botón 60 s ("Demasiados intentos. Espera 1 minuto."). El contador se guarda en el teléfono, sigue al cerrar la app y vuelve a 0 al entrar bien. Solo cuentan las contraseñas incorrectas (no los errores de conexión). | Lo pidió la tester. Es una barrera visible en la app, no la protección principal: quien reinstale la app la reinicia. La protección del servidor son los límites de intentos de Supabase Auth (revisar en **Authentication → Rate Limits**). |
| D82 | **H6:** en la cabecera del Catálogo, el logo "M" junto al título y, a la derecha, el ícono del carrito con el número de prendas (lleva al Carrito). El título pasa de "Marielisa · Catálogo" a "Catálogo" para que quepa con el logo, "Ingresar" y el carrito. La pestaña Carrito se queda. El personal no ve el ícono (no compra). | Lo pidió la tester. |
| D83 | La política de privacidad pasa a la **versión 1.1** (explica qué recibe Gemini del asistente de la clienta). Al subir la versión, el personal y las clientas la vuelven a aceptar al entrar (HU-15 C2). | Las clientas que aceptaron la 1.0 no conocían este uso de sus pedidos. |
| D84 | Para un proyecto de Supabase que ya existe, los cambios de la base van en `supabase/actualizacion-2.1.0.sql` (se puede ejecutar dos veces sin error); `schema.sql` ya los incluye para proyectos nuevos. | El equipo no puede volver a ejecutar `schema.sql` sobre su base con datos. |

## 10. Pendientes que debe completar el equipo

- `web/privacidad.html` **y** `mobile/src/content/privacyPolicy.js`: número de WhatsApp y correo del negocio, y los plazos marcados como **[por confirmar]** (la prueba "política" avisa si quedan distintos).
- Después de publicar la política, escribir su dirección en `mobile/src/config.js` → `PRIVACY_URL`.
- Datos reales para la transferencia y la tarifa de envío (en la app: **Más → Ajustes**, con la cuenta de administradora).
- Precios, tallas, colores y stock reales de las 16 prendas (en `mobile/src/services/seed.js` para la demostración y en la app o `catalogo_inicial.sql` para Supabase).
- Autorización de Marielisa para usar las fotos: obtenida; guardar la captura en `docs/evidencia/`.
- Confirmar el color de marca y, si existe, reemplazar los íconos de `mobile/assets/` por el logo real.
- Confirmar el nombre del modelo de Gemini en Google AI Studio (D25).
- Probar la app con Expo Go en un **Android** (el iPhone se probó el 06–07/12/2026) y los casos pendientes de `plan-pruebas.md`, sección 4.
- Configurar un SMTP propio si se quiere recuperar la contraseña por correo (D71) y confirmar los correos nuevos (D74).
- Versión 2.1.0: ejecutar `supabase/actualizacion-2.1.0.sql` y desplegar la Edge Function `assistant` nueva (`configuracion-nube.md`, sección 10); confirmar el límite de 10 preguntas al día de las clientas (D78).
