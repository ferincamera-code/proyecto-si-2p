# Decisiones técnicas — Marielisa App (MVP, fase 1)

**Etapa 4 · Construcción** · Equipo: Valeska Montecé y Fernanda Inca · 05/12/2026
**Base:** `arquitectura.md`, `mapa-pantallas.md` e `historias-usuario.md` (15 historias Must desde el cambio de alcance de las 12:07; las decisiones D34–D49 son de esa ampliación).

Cada decisión indica su motivo. Las que se apartan de `arquitectura.md` están marcadas con **Cambio**.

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
| D50 | El modo demostración usa las 16 prendas reales de Marielisa con las fotos que entregó el equipo, reducidas a 750 × 1000 px en JPEG (`app/img/productos/`, 1,2 MB en total). Nombres y categorías salen del código de cada foto (V = vestido, B = blusa, P = pantalón, C = conjunto); precios, tallas (S, M y L), un color por prenda y stock son `SUPUESTO`. | El equipo entregó las fotos pero no los precios ni las tallas. |
| D51 | Para Supabase, `supabase/catalogo_inicial.sql` carga las mismas 16 prendas con stock 0 y su foto en `product-photos/products/`. | Evita crear 16 prendas a mano y no exige terminal. |
| D52 | Bellini y Magnolia tienen una segunda foto (espalda). La app guarda una foto por prenda, así que se usa la de frente; una galería de fotos queda para después (requiere una tabla de fotos). | Mantener el modelo de datos aprobado. |
| D53 | Las fotos de producto se muestran en formato vertical 3:4, recortadas desde arriba. | Son fotos verticales con modelo; en formato cuadrado se veían pequeñas. |

## 9. Pendientes que debe completar el equipo

- `app/privacidad.html`: número de WhatsApp y correo del negocio, y los plazos de conservación marcados como **[por confirmar]**.
- Datos reales para la transferencia y la tarifa de envío (en la app: **Más → Ajustes**, con la cuenta de administradora).
- Precios, tallas, colores y stock reales de las 16 prendas (en `seed.js` para la demostración y en la app o `catalogo_inicial.sql` para Supabase).
- Confirmar con Marielisa la autorización para usar en la app las fotos de la modelo.
- Confirmar el color de marca y, si existe, reemplazar los íconos de `app/icons/` por el logo real (192×192, 512×512 y 512×512 *maskable*).
- Confirmar el nombre del modelo de Gemini en Google AI Studio (D25).
- Probar la app en un teléfono real con los pasos de `plan-pruebas.md`, sección 4.
