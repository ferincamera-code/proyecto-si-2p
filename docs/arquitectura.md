# Arquitectura — Marielisa App (MVP con compras de clientas)

**Etapa 3 · Arquitectura y diseño** · Equipo: Valeska Montecé y Fernanda Inca · 05/12/2026
**Base:** `caso-negocio.md` y `historias-usuario.md` (15 historias Must y HU-21 en la versión 2.1.0). **Actualizada el 13/12/2026** para la versión 2.1.0 (asistente de la clienta, sección 6). **Actualizada el 06/12/2026** a la Ruta B (Expo SDK 54 y Expo Go, sección 1). **Actualizada el 05/12/2026 a las 12:15** por el cambio de alcance: las clientas compran desde la app (HU-02, 07, 08, 09, 16 y 18). Los cambios se marcan con *(nuevo)*.

## 1. Ruta y stack

**Ruta elegida: B, app nativa con React Native y Expo SDK 54, probada con Expo Go** *(cambio del 06/12/2026)*. El profesor exige que la app se pruebe con **Expo Go**, así que se dejó la PWA (Ruta A0, sección 1.1) y se pasó a la Ruta B del skill. Se usa **Expo SDK 54** porque es la versión de Expo Go que está en la App Store y en Google Play: con SDK 55 o posterior las compañeras con iPhone no podrían abrir la app. El equipo sigue sin terminal: la app se abre en **Expo Snack** (en el navegador) con el contenido de la carpeta `mobile/` y cualquiera la abre en su teléfono escaneando el QR con Expo Go. *(07/12/2026: como Snack deshabilitó la importación desde GitHub, los archivos se suben arrastrándolos y Snack y GitHub son dos copias que se actualizan a la vez; ver `configuracion-nube.md`, 2.1 y 2.4.)*

| Capa | Tecnología | Cómo se gestiona sin terminal |
|---|---|---|
| Interfaz | React Native 0.81 + Expo SDK 54 (JavaScript, sin TypeScript), navegación propia por nombre de pantalla | Se editan los archivos en la web de GitHub y el mismo cambio en Snack (Raw → copiar → pegar) |
| Prueba en teléfonos | **Expo Go** (App Store y Google Play) con el QR de **Expo Snack**; alternativa en clase: `npx expo start --tunnel` | Snack funciona en el navegador; el túnel sí necesita un computador con Node (ver `configuracion-nube.md`) |
| Datos en el teléfono | AsyncStorage (modo demostración, carrito y sesión de Supabase) | Nada que instalar: viene en Expo Go |
| Fotos | `expo-image-picker` (galería y cámara, incluido en Expo Go). Las 16 fotos del modo demostración van en la app y, si el teléfono no las carga (pasó en Expo Go desde Snack en iPhone), la app las toma del repositorio público (`PHOTOS_URL`). Con Supabase vienen del bucket público `product-photos`. | — |
| Datos e inicio de sesión | Supabase: Postgres, Auth y reglas de acceso por fila (RLS) **(sin cambios)** | Panel web de Supabase y su editor SQL |
| Función inteligente | Supabase Edge Function `assistant`, que llama a Gemini **(sin cambios)** | Editor de funciones del panel; la clave en sus "Secrets" |
| Política de privacidad pública | `web/privacidad.html` publicada en Cloudflare (la URL que pide el Avance 2) | El mismo despliegue de Cloudflare, ahora con la carpeta `web` |
| Pruebas | `node --test` sobre la lógica (`tests/`), SQL con RLS y un recorrido automático de las pantallas en un navegador | GitHub Actions (pestaña Actions), sin terminal |

**Qué se reutilizó de la PWA:** toda la lógica de `js/core/` (sin cambios, ahora en `mobile/src/core/`), el modo demostración (`local.js` y `seed.js`, con dos agregados), el servicio de Supabase (`cloud.js`, adaptado a React Native), el backend completo (`supabase/`), las 72 pruebas automáticas y los documentos de las etapas 1 a 3. Se reescribieron las pantallas (de HTML a componentes de React Native) y la navegación.

**Estructura del repositorio:**
```
docs/                         documentación (esta carpeta)
mobile/                       la app Expo (es la carpeta que se sube a Snack)
├── App.js                    entrada: arranque, reglas de acceso, encabezado, barra inferior, avisos
├── app.json                  nombre, ícono, paquete Android (ec.marielisa.app), permisos de fotos
├── package.json              dependencias con las versiones de Expo SDK 54
├── assets/                   íconos, 16 fotos de prendas y el comprobante de ejemplo
└── src/
    ├── config.js             DEMO sí/no, URL de Supabase y anon key (públicas por diseño), URL de la política
    ├── core/                 lógica pura reutilizada de la PWA (stock, ventas, pedidos, permisos, asistente por reglas)
    ├── navigation/routes.js  pantallas, barras por perfil y reglas de acceso (probadas con node --test)
    ├── services/
    │   ├── api.js            interfaz única; elige local.js o cloud.js
    │   ├── local.js          modo demostración (datos ficticios en el teléfono)
    │   ├── cloud.js          Supabase (Auth, tablas, RPC, Storage, Edge Function)
    │   ├── storage.js        AsyncStorage con lectura inmediata (copia en memoria)
    │   ├── network.js        estado de la conexión (NetInfo)
    │   └── cartStore.js      carrito guardado en el teléfono
    ├── screens/              una pantalla por archivo (P1–P22)
    ├── content/privacyPolicy.js  texto de la política (igual a web/privacidad.html)
    └── ui/                   componentes, colores, fotos y selector de imágenes
tests/                        91 pruebas automáticas (node --test)
tests-e2e/expo-web/           recorrido automático de las pantallas en un navegador
web/                          página pública: privacidad.html (Cloudflare)
supabase/                     schema.sql, pruebas SQL y Edge Function "assistant" (sin cambios)
```

**Modo demostración:** con `src/config.js` → `DEMO: true`, la app funciona sin Supabase, con las 16 prendas reales y ventas ficticias guardadas en el teléfono. Para pasar a la nube solo se cambia la configuración.

### 1.1 Ruta anterior (PWA, hasta el 05/12/2026)
La primera versión fue una PWA sin compilación (Ruta A0) publicada en Cloudflare. Se reemplazó porque el profesor exige probar con Expo Go; su código queda en el historial de GitHub y sus capturas en `evidencia/etapa5-pwa/`.

## 2. Mapa de pantallas

El detalle (22 pantallas, navegación y permisos por perfil) está en `mapa-pantallas.md` y el prototipo en `prototipo/index.html`.

| Pantalla | Historias |
|---|---|
| P1 Inicio de sesión | HU-01, HU-02, HU-15 |
| P2 Recuperar contraseña | HU-01 |
| P3 Política de privacidad | HU-15 |
| P4 Inicio | HU-01, HU-09, HU-11, HU-12 |
| P5 Ventas | HU-06, HU-09, HU-10, HU-15 |
| P6 Nueva venta | HU-06, HU-10, HU-11, HU-15 |
| P7 Aviso de duplicado | HU-10 |
| P8 Inventario | HU-04, HU-05, HU-12 |
| P9 Prenda | HU-04 |
| P10 Movimiento de stock | HU-05 |
| P11 Alertas de stock | HU-12 |
| P12 Asistente IA | HU-14 |
| P13 Más | HU-01, HU-08, HU-12, HU-15 |
| P14 Crear cuenta *(nuevo)* | HU-02, HU-15 |
| P15 Catálogo *(nuevo)* | HU-07 |
| P16 Prenda (clienta) *(nuevo)* | HU-07, HU-08 |
| P17 Carrito *(nuevo)* | HU-08, HU-11 |
| P18 Pedido y pago *(nuevo)* | HU-08, HU-18 |
| P19 Mis pedidos *(nuevo)* | HU-18 |
| P20 Mi cuenta *(nuevo)* | HU-15, HU-16 |
| P21 Pedidos (personal) *(nuevo)* | HU-09 |
| P22 Detalle del pedido *(nuevo)* | HU-09 |

## 3. Navegación

El diagrama completo está en `mapa-pantallas.md`. En la app Expo, `src/navigation/routes.js` aplica antes de mostrar cada pantalla las mismas reglas que la PWA aplicaba a las direcciones `#/`: perfil, política pendiente y cuenta desactivada. La flecha ← lleva a la pantalla de arriba y el botón atrás de Android vuelve a la anterior. En resumen:

```mermaid
flowchart LR
  P1[Inicio de sesión] --> P4[Inicio]
  P1 --> P15[Catálogo]
  P14[Crear cuenta] --> P15
  P15 --> P16[Prenda] --> P17[Carrito] --> P18[Pedido y pago]
  P19[Mis pedidos] --> P18
  P20[Mi cuenta]
  P4 --- P5[Ventas]
  P4 --- P8[Inventario]
  P4 --- P12[Asistente]
  P4 --- P13[Más]
  P5 --> P6[Nueva venta] --> P7[Aviso duplicado]
  P5 --> P21[Pedidos] --> P22[Detalle del pedido]
  P8 --> P9[Prenda]
  P8 --> P10[Movimiento de stock]
  P4 --> P11[Alertas] --> P10
```

## 4. Modelo de datos

```mermaid
erDiagram
  PROFILES ||--o{ SALES : registra
  PROFILES ||--o{ STOCK_MOVEMENTS : registra
  PRODUCTS ||--|{ PRODUCT_VARIANTS : tiene
  PRODUCT_VARIANTS ||--o{ SALE_ITEMS : se_vende_en
  PRODUCT_VARIANTS ||--o{ STOCK_MOVEMENTS : cambia
  SALES ||--|{ SALE_ITEMS : contiene
  SALES ||--o| SALE_CUSTOMERS : clienta_opcional
  SALES ||--o{ STOCK_MOVEMENTS : genera
  PROFILES ||--o{ AI_USAGE : consume
  PROFILES ||--o| CUSTOMER_PROFILES : clienta
  PROFILES ||--o{ ORDERS : pide
  ORDERS ||--|{ ORDER_ITEMS : contiene
  PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : se_pide_en
  ORDERS ||--o| SALES : al_pagarse_genera
  ORDERS ||--o{ STOCK_MOVEMENTS : reserva_y_devuelve
```

`SETTINGS` es una tabla independiente de configuración.

**Convenciones:** las tablas y columnas están en inglés y en `snake_case`. Todas las tablas tienen `created_at timestamptz default now()`. "Dato personal" indica si el campo identifica a una persona.

### profiles: una fila por usuaria (se crea al registrarse en Auth)
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | uuid (PK, FK → auth.users) | Sí | Mismo id que la cuenta de Auth | No |
| full_name | text | Sí | Nombre de la trabajadora | Sí |
| role | enum `admin`, `seller`, `inventory`, `customer` | Sí | Perfil; por defecto `customer` (sin acceso al personal) | No |
| active | boolean | Sí | `false` = cuenta desactivada (HU-03, fase 2) | No |
| privacy_version | text | No | Versión de la política aceptada (HU-15) | No |
| privacy_accepted_at | timestamptz | No | Fecha de aceptación | No |

El correo se guarda solo en `auth.users`, no se duplica aquí.

### products: prenda
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | bigint identity (PK) | Sí | | No |
| name | text | Sí | Por ejemplo, "Vestido Amelie" | No |
| category | enum `vestido`, `blusa`, `corset`, `conjunto`, `pantalon`, `falda`, `body`, `accesorio` | Sí | | No |
| price | numeric(8,2), check > 0 | Sí | Precio de venta (HU-04, criterio 2) | No |
| photo_path | text | No | Ruta en el bucket público `product-photos` | No |
| active | boolean | Sí | `false` = desactivada; no se borra si tiene ventas (HU-04, criterio 4) | No |
| created_by | uuid → profiles | Sí | | No |

### product_variants: combinación de talla y color, con su stock
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | bigint identity (PK) | Sí | | No |
| product_id | bigint → products | Sí | | No |
| size | text | Sí | S, M, L, XL… | No |
| color | text | Sí | | No |
| stock | integer, check ≥ 0 | Sí | Unidades disponibles; solo lo cambian las funciones del servidor | No |
| active | boolean | Sí | | No |

Restricción `unique (product_id, size, color)`, para que no haya variantes duplicadas (HU-04, criterio 3).

### stock_movements: historial de cada cambio de stock
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | bigint identity (PK) | Sí | | No |
| variant_id | bigint → product_variants | Sí | | No |
| type | enum `entry`, `adjustment`, `sale`, `order`, `order_cancel` | Sí | Ingreso, ajuste por conteo, venta, reserva de un pedido *(nuevo)* o devolución al cancelarlo *(nuevo)* | No |
| quantity | integer | Sí | Cambio con signo (+5, −1) | No |
| stock_after | integer | Sí | Stock resultante | No |
| reason | text | Sí en ingresos y ajustes | Motivo (HU-05, criterio 3) | No |
| sale_id | bigint → sales | No | Si el movimiento viene de una venta | No |
| order_id | bigint → orders | No | Si el movimiento viene de un pedido *(nuevo)* | No |
| created_by | uuid → profiles | Sí | Quién lo hizo | No |

### sales: venta de cualquier canal
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | bigint identity (PK) | Sí | Número de venta (#0154) | No |
| channel | enum `store`, `instagram`, `whatsapp`, `tiktok`, `web`, `app` | Sí | Canal (HU-06, criterio 4). `app` solo lo crea un pedido pagado *(nuevo)* | No |
| payment_method | text, default `transfer` | Sí | Único medio de pago actual | No |
| total | numeric(10,2) | Sí | Lo calcula el servidor con los precios de la base | No |
| client_request_id | uuid, unique | Sí | Lo genera la app por intento: un doble toque no crea dos ventas (HU-10, criterio 2) | No |
| duplicate_confirmed | boolean | Sí | `true` si se eligió "Registrar de todas formas" (HU-10, criterio 3) | No |
| seller_id | uuid → profiles | Sí | Quién registró la venta (en el canal `app`, quien confirmó el pago) | No |
| cancelled_at | timestamptz | No | Si el pedido que la originó se canceló después de pagado; no cuenta en los totales *(nuevo)* | No |

### sale_items: prendas de la venta
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | bigint identity (PK) | Sí | | No |
| sale_id | bigint → sales | Sí | | No |
| variant_id | bigint → product_variants | Sí | | No |
| quantity | integer, check > 0 | Sí | | No |
| unit_price | numeric(8,2) | Sí | Precio al momento de la venta, copiado del producto | No |

### sale_customers: datos opcionales de la clienta, separados a propósito
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| sale_id | bigint (PK, FK → sales) | Sí | | No |
| customer_name | text | No | Nombre de la clienta | **Sí** |
| customer_phone | text, check de 10 dígitos que empiecen con 09 | No | Celular; también sirve para detectar duplicados | **Sí** |

Estos datos están en su propia tabla para que la encargada de inventario pueda leer `sales` sin ver datos personales (HU-15, criterio 3). Si no se ingresa ningún dato, no se crea la fila (HU-15, criterio 4).

### settings: configuración (una fila por clave)
| key | value | Uso |
|---|---|---|
| low_stock_threshold | 3 | Límite de stock bajo (HU-12), `SUPUESTO` |
| ai_daily_limit | 30 | Consultas diarias al asistente por persona del personal (HU-14) |
| customer_ai_daily_limit | 10 | Preguntas diarias al asistente por clienta (HU-21), `SUPUESTO` *(versión 2.1.0)* |
| privacy_version | 1.1 | Versión vigente de la política (HU-15); 1.1 desde la versión 2.1.0 |
| duplicate_window_minutes | 10 | Ventana para detectar duplicados (HU-10) |
| shipping_fee | 5.00 | Tarifa de envío (HU-08 C7), `SUPUESTO` *(nuevo)* |
| order_payment_hours | 48 | Plazo para subir el comprobante (HU-08 C5), `SUPUESTO` *(nuevo)* |
| bank_name, bank_account_type, bank_account_number, bank_account_holder | ficticios | Datos para la transferencia que ve la clienta (HU-08 C1), `SUPUESTO` hasta que la administradora los cambie *(nuevo)* |

### ai_usage: control del límite diario del asistente
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| user_id | uuid → profiles | Sí | PK compuesta (user_id, day) | No |
| day | date | Sí | | No |
| count | integer | Sí | Consultas hechas ese día (personal o clienta; desde 2.1.0 también clientas) | No |

### customer_profiles *(nuevo)*: datos de la clienta (HU-02)
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| user_id | uuid (PK, FK → profiles, borrado en cascada) | Sí | | No |
| phone | text, 10 dígitos que empiezan con 09 | Sí | Celular | **Sí** |
| cedula | text | No | Solo si desea factura; se valida el dígito verificador (HU-02 C3) | **Sí** |
| address | text | No | Última dirección de envío usada | **Sí** |

### orders *(nuevo)*: pedido de una clienta (HU-08, HU-09, HU-18)
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| id | bigint identity (PK) | Sí | Número de pedido (#0012) | No |
| customer_id | uuid → profiles, `on delete set null` | No | Queda vacío si la clienta borra su cuenta | No |
| status | enum `pending_payment`, `payment_review`, `paid`, `shipped`, `ready_for_pickup`, `delivered`, `cancelled` | Sí | Orden obligatorio de HU-09 C3 | No |
| delivery_method | enum `shipping`, `pickup` | Sí | Envío o retiro en tienda | No |
| customer_name, customer_phone, shipping_address | text | Nombre y celular sí; dirección solo con envío | Copia al momento del pedido, para que el personal despache sin leer `profiles` | **Sí** |
| subtotal, shipping_fee, total | numeric(10,2) | Sí | Calculados en el servidor con los precios de la base | No |
| client_request_id | uuid, unique | Sí | Un doble toque no crea dos pedidos | No |
| payment_due_at | timestamptz | Sí | Creación + 48 h; se reinicia al rechazar un pago | No |
| proof_path, proof_uploaded_at | text, timestamptz | No | Comprobante en el bucket privado | Sí (comprobante) |
| rejection_reason | text | No | Motivo que ve la clienta (HU-09 C2) | No |
| sale_id | bigint → sales | No | Venta del canal `app` creada al confirmar el pago | No |
| customer_deleted | boolean | Sí | "Clienta eliminada" (HU-16 C2) | No |

### order_items *(nuevo)*
`id`, `order_id` → orders, `variant_id` → product_variants, `quantity` (> 0) y `unit_price` (copiado del producto).

**Para después:** `recommendation_dismissals` (HU-13).

## 5. Reglas de acceso (RLS)

Funciones de ayuda: `my_role()` devuelve el perfil de la usuaria con sesión iniciada y `is_staff()` = `my_role() in ('admin','seller','inventory') and active`.

| Tabla | Leer | Crear | Editar | Borrar |
|---|---|---|---|---|
| profiles | Su propia fila; admin: todas | Trigger al registrarse en Auth | La propia: solo nombre y aceptación de la política; el `role` y `active` solo los cambia admin (trigger de protección) | Nadie desde la app |
| products | is_staff | admin, inventory | admin, inventory | Nadie (se desactiva) |
| product_variants | is_staff | admin, inventory | Solo con `adjust_stock()` y `register_sale()`; directo: nadie | Nadie |
| stock_movements | is_staff | Solo con funciones del servidor | Nadie | Nadie |
| sales | is_staff (encargada incluida) | Solo con `register_sale()` | Nadie | Nadie |
| sale_items | is_staff | Solo con `register_sale()` | Nadie | Nadie |
| sale_customers | **admin y seller** (la encargada no) | Solo con `register_sale()` | Nadie | Nadie |
| settings | is_staff | Nadie desde la app | admin | Nadie |
| ai_usage | La propia fila | Solo la Edge Function | Solo la Edge Function | Nadie |
| customer_profiles *(nuevo)* | La propia fila | Trigger al registrarse | Solo con `place_order()` (dirección) | Con la cuenta (`delete_my_account()`) |
| orders *(nuevo)* | La clienta, los suyos; admin y seller, todos | Solo con `place_order()` | Solo con funciones del servidor | Nadie (se anonimizan) |
| order_items *(nuevo)* | Igual que su pedido | Solo con `place_order()` | Nadie | Nadie |

Para las clientas y los visitantes, `products` y `product_variants` siguen cerrados: el catálogo se lee con la función `catalog()`, que no devuelve cantidades exactas (HU-07 C4).

**Funciones del servidor** (`security definer`, validan el perfil y bloquean las filas con `FOR UPDATE`):
- `register_sale(channel, items[], customer_name, customer_phone, client_request_id, force_duplicate)`. Valida que la persona sea admin o seller y que el canal exista. Si `client_request_id` ya existe, devuelve esa misma venta (doble toque). Bloquea las variantes y, si falta stock, rechaza la venta con "Ya no hay stock de …" (HU-06, criterio 3). Busca una venta igual en los últimos 10 minutos y, si `force_duplicate` es falso, rechaza con `possible_duplicate` y el número de esa venta (HU-10). Si todo está bien, calcula el total con los precios de la base, descuenta el stock y registra los movimientos en una sola transacción.
- `adjust_stock(variant_id, type, value, reason)`. Solo admin o inventory. En un ingreso suma `value`; en un ajuste fija el stock en `value`. Exige motivo y rechaza que el stock quede negativo.
- `accept_privacy(version)`. Guarda la versión y la fecha de aceptación.
- *(nuevo)* `catalog()`: prendas activas con foto, precio y, por variante, "available", "last_units" (3 o menos) o "sold_out". La pueden llamar visitantes y clientas.
- *(nuevo)* `store_info()`: tarifa de envío, plazo de pago y datos para la transferencia.
- *(nuevo)* `place_order(items[], delivery_method, address, client_request_id)`: solo clientas. Exige dirección si es envío, bloquea las variantes, rechaza si falta stock, calcula subtotal, envío y total con los precios de la base, **reserva** las unidades (movimiento `order`) y fija el plazo de pago. Guarda la dirección para la próxima vez.
- *(nuevo)* `submit_payment_proof(order_id, path)`: solo la dueña, si el pedido está "Pendiente de pago"; pasa a "Pago por verificar".
- *(nuevo)* `review_payment(order_id, approve, reason)`: admin o seller. Si aprueba, el pedido pasa a "Pagado" y se crea una venta del canal `app` con sus prendas (sin volver a descontar stock). Si rechaza, exige motivo, vuelve a "Pendiente de pago" y reinicia el plazo.
- *(nuevo)* `set_order_status(order_id, status)`: aplica solo las transiciones válidas (Pagado → Enviado si es envío o Listo para retirar si es retiro → Entregado).
- *(nuevo)* `cancel_order(order_id)`: admin o seller, si no está entregado; devuelve las unidades (movimiento `order_cancel`) y, si ya había venta, la marca como anulada.
- *(nuevo)* `expire_overdue_orders()`: cancela los pedidos sin comprobante después del plazo y devuelve el stock. Como el equipo no usa tareas programadas, se ejecuta al abrir el catálogo, los pedidos y al crear o revisar un pedido.
- *(nuevo)* `delete_my_account()`: solo la propia clienta y sin pedidos "Pagado", "Enviado" o "Listo para retirar". Cancela sus pedidos pendientes, borra su celular, cédula, dirección y nombre de pedidos y ventas ("Clienta eliminada") y elimina su cuenta de Auth. Antes, la app borra sus comprobantes con la API de Storage (Supabase no permite borrarlos con SQL).
- *(nuevo)* El trigger de registro crea también `customer_profiles` con el celular y la cédula validada, y guarda la aceptación de la política marcada en el registro (HU-02 C5, HU-15 C2).
- Trigger `protect_role`: impide que una usuaria cambie su propio `role` o `active`, y que se quede sin ninguna admin activa (HU-03, criterio 4, reforzado desde la fase 1).

## 6. Servicios

| Servicio | Detalle |
|---|---|
| **Autenticación** | Supabase Auth con correo y contraseña. Incluye recuperar contraseña por correo (HU-01, criterio 4) con un **código de 6 dígitos** (`verifyOtp`), porque Expo Go no puede abrir el enlace de recuperación; la plantilla "Reset Password" de Supabase debe incluir `{{ .Token }}`. La sesión se guarda en el teléfono con AsyncStorage. *(nuevo)* El registro público queda **habilitado** para las clientas, sin confirmación de correo (`SUPUESTO`, HU-02 C1): toda cuenta nueva nace como `customer` y el personal sigue asignándose en el panel. |
| **Almacenamiento** | Bucket público `product-photos` para las fotos de las prendas (no tienen datos personales). Solo admin e inventory pueden subir archivos. *(nuevo)* Bucket **privado** `payment-proofs` (foto o captura de hasta 5 MB; la app Expo sube fotos, el servidor también acepta PDF): cada clienta sube y ve solo su carpeta (`<su id>/…`); admin y seller los ven con enlaces temporales. |
| **Función inteligente** | Ver el detalle debajo de la tabla. |
| **Alertas de stock (HU-12)** | Las calcula la app con `src/core/stock.js` a partir de las variantes y de `low_stock_threshold`. No usan IA. |
| **Sin conexión (HU-11)** | Si la conexión se cae con la app abierta, NetInfo lo avisa y lo ya cargado se puede consultar; el modo demostración y el carrito están guardados en el teléfono. Abrir la app por primera vez desde Snack sí necesita internet (Expo Go la descarga). Las operaciones de datos requieren conexión: si no la hay, la app muestra "Sin conexión. No se guardó; intenta de nuevo" y mantiene lo que se llenó en el formulario. |
| **Notificaciones** | No hay en la fase 1 (están en la lista Won't). |

**Función inteligente: Edge Function `assistant` (HU-14)**
1. En la app, `src/core/insights.js` arma un **contexto precalculado** de 60 KB como máximo, a partir de los datos que el personal ya puede leer. Incluye el stock por prenda, talla y color, las ventas de los últimos 7 y 30 días por prenda, variante y canal, y el top de más vendidos. **No incluye datos de clientas**, porque no se lee `sale_customers`.
2. La app envía `{ question, context }` a `assistant` junto con la sesión de la usuaria.
3. La Edge Function verifica que la usuaria pertenezca al personal, revisa el límite de 30 consultas diarias en `ai_usage` y valida el tamaño. Luego llama a Gemini con la instrucción "Responde solo con el contexto; si no está, di que no tienes esa información".
   - Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent` con el encabezado `x-goog-api-key`.
   - Secretos: `GEMINI_API_KEY`, y `GEMINI_MODEL` = `gemini-flash-lite-latest`, que es un alias que se actualiza solo. Si se prefiere fijar una versión, se usa un modelo Flash-Lite estable (en la Etapa 4 se confirma el nombre vigente en Google AI Studio).
   - No se envían `temperature`, `top_p` ni `top_k`. Las respuestas tienen 300 tokens como máximo y la espera es de 15 segundos como máximo.
4. Si la IA responde, la app muestra la respuesta con la etiqueta **"Generado por IA"**. Si hay error, se supera el tiempo o se alcanza el límite, `insights.js` responde por reglas las preguntas frecuentes y avisa "respuesta calculada sin IA".
5. **Costo estimado:** unas 3.000 palabras de contexto por consulta. El nivel gratuito de Gemini cubre el uso del MVP (15 personas × 30 consultas como máximo). Se confirmará en la Etapa 4, con un tope de gasto de $10 al mes.

**Asistente de la clienta (HU-21, versión 2.1.0): la misma Edge Function, con el modo decidido en el servidor**
1. La app de la clienta envía solo `{ question }` con su sesión.
2. `consume_ai_quota()` revisa el perfil de quien llama y devuelve `mode`: `staff` (límite `ai_daily_limit`) o `customer` (límite `customer_ai_daily_limit`). Cualquier otra cuenta recibe 403. El "modo" o el contexto que mande el teléfono se ignoran.
3. En modo `customer`, la función pide a la base `customer_assistant_context()`, que arma el contexto con `auth.uid()`: el catálogo público con "Disponible" o "Agotada" por talla y color (nunca cantidades; "Últimas unidades" se muestra como "Disponible"), las reglas de compra (transferencia, comprobante, plazo, envío y retiro) y **los pedidos de esa clienta** (número, fecha, estado, entrega, prendas y total). No incluye ventas, stock exacto, datos de otras clientas ni su nombre, cédula, correo, celular o dirección.
4. Gemini recibe otra instrucción: responder solo con ese contexto y, si no está, empezar con "No tengo esa información". La función devuelve `unknown: true` y la app muestra **Contactar a Marielisa** (Instagram).
5. Si la IA falla, tarda o la app está en demostración, `src/core/customerAssistant.js` responde por reglas con el mismo tipo de contexto, armado en el teléfono con lo que la clienta ya ve (catálogo, datos de la tienda y sus pedidos). Ese contexto nunca se envía.

**Por qué el contexto del personal se arma en la app:** el equipo no usa terminal, así que la Edge Function debe ser un solo archivo editable desde el panel. Las funciones de cálculo quedan en `src/core/`, donde se prueban con `node --test`. Si alguien manipula el contexto, solo afecta su propia respuesta: no da acceso a otros datos, porque las RLS no cambian.

## 7. Diagrama de componentes

```mermaid
flowchart LR
  subgraph Celular["Teléfono con Expo Go"]
    UI["screens/ (pantallas)"] --> API["services/api.js"]
    API --> LOCAL["local.js · modo demo (AsyncStorage)"]
    API --> CLOUD["cloud.js (supabase-js)"]
    UI --> CORE["core/ (stock, ventas, pedidos, insights)"]
    UI --> NAV["navigation/routes.js (acceso por perfil)"]
  end
  SNACK["Expo Snack (copia de mobile/)"] -->|"QR / enlace"| Celular
  CLOUD -->|"Auth + consultas con RLS + RPC + Storage"| SB[("Supabase Postgres")]
  CLOUD -->|"functions.invoke('assistant')"| EF["Edge Function assistant"]
  EF -->|"verifica perfil y límite"| SB
  EF -->|"clave secreta"| GEM["API de Gemini"]
  CF["Cloudflare (web/privacidad.html, HTTPS)"]
```

## 8. Riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| Dos vendedoras venden la última unidad al mismo tiempo | `register_sale()` bloquea la variante (`FOR UPDATE`) y valida el stock dentro de la transacción. Se probará con el script de SQL local en la Etapa 5. |
| El stock se descuadra si alguien lo modifica directamente | Nadie puede editar `product_variants.stock` por RLS: solo cambia con funciones del servidor que dejan un movimiento con su autor. |
| Datos de clientas a la vista de quien no corresponde | Están separados en `sale_customers`, que solo leen admin y seller. El asistente no lee esa tabla. |
| Una usuaria intenta subir su propio perfil | El trigger `protect_role` lo impide, y se probará con casos que deben fallar. |
| Gemini cambia o retira modelos | El nombre del modelo va en un secreto (`GEMINI_MODEL`) y existe el modo por reglas como respaldo. |
| La clave de Gemini se expone | Solo existe como secreto de la Edge Function; la app nunca la tiene. Se revisará con `revisar_secretos.py`. |
| Límites de los planes gratuitos (Supabase pausa los proyectos inactivos) | Usar la app con regularidad y, si llega a producción, evaluar el plan de pago. |
| *(nuevo)* Pedidos sin pagar bloquean stock que otra clienta o la tienda podría vender | Plazo de 48 h (`SUPUESTO`) y `expire_overdue_orders()`, que devuelve las unidades al abrir el catálogo o los pedidos. |
| *(nuevo)* Comprobantes falsos o de otro monto | La vendedora verifica cada comprobante contra la cuenta bancaria antes de "Pago confirmado"; puede rechazar con motivo. |
| *(nuevo)* Una clienta ve pedidos o comprobantes ajenos | RLS por `customer_id` y carpetas privadas por usuaria en Storage; se prueba con casos que deben fallar. |
| *(nuevo)* Cuentas falsas creadas en masa | Solo pueden ver el catálogo y pedir con su propio stock reservado por 48 h; si ocurre, activar la confirmación de correo y el CAPTCHA de Supabase. |
| *(Ruta B)* Expo Go deja de admitir SDK 54 en las tiendas | Hoy la App Store solo tiene Expo Go para SDK 54. Si cambia, se actualiza `mobile/package.json` a la versión que indique Expo Go y se cambia la versión en Snack; la lógica no cambia. |
| *(Ruta B)* Snack no importa el repositorio *(ocurrió: Expo deshabilitó la importación desde GitHub)* | Se suben los archivos arrastrándolos y se mantienen dos copias (Snack y GitHub); si Snack falla, `npx expo start --tunnel` desde un computador del laboratorio. |
| *(Ruta B, nuevo)* Una librería o un archivo funciona en el navegador pero no en Expo Go *(ocurrió: `index.js`, `react-native-url-polyfill` y las fotos incluidas)* | Probar cada cambio en un iPhone y un Android reales; Snack arranca desde `App.js`, Expo SDK 54 ya trae `URL` y las fotos tienen respaldo en el repositorio público. |
| *(nuevo)* El plan gratuito de Supabase no permite editar las plantillas de correo (desde el 03/06/2026) | La recuperación de contraseña por correo con código queda para cuando haya un SMTP propio; mientras tanto, la administradora cambia la contraseña desde el panel. |
| *(Ruta B)* Diferencias entre Android y iPhone (teclado, permisos de fotos) | Prueba manual con teléfonos reales de las dos plataformas (M1–M23 de `plan-pruebas.md`). |
| El equipo no puede ejecutar pruebas sin terminal | Se puede usar un workflow de GitHub Actions con `node --test` (creado desde la web) o un computador del laboratorio. |
