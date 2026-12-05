# Arquitectura — Marielisa App (MVP con compras de clientas)

**Etapa 3 · Arquitectura y diseño** · Equipo: Valeska Montecé y Fernanda Inca · 05/12/2026
**Base:** `caso-negocio.md` y `historias-usuario.md` (15 historias Must). **Actualizada el 05/12/2026 a las 12:15** por el cambio de alcance: las clientas compran desde la app (HU-02, 07, 08, 09, 16 y 18). Los cambios se marcan con *(nuevo)*.

## 1. Ruta y stack

**Ruta elegida: A0, una app web instalable (PWA) que no necesita compilación.** El equipo trabaja solo desde la web de GitHub, sin terminal, y el profesor acepta una app web instalable en el celular. La app usa HTML, CSS y JavaScript con módulos ES, y las librerías se cargan desde un CDN. No hay que instalar nada: los archivos se suben por la web de GitHub y Cloudflare Pages los publica.

| Capa | Tecnología | Cómo se gestiona sin terminal |
|---|---|---|
| Interfaz | HTML + CSS + JavaScript (módulos ES), rutas con `#/` | Se editan y suben los archivos en la web de GitHub |
| Instalación | PWA con `manifest.webmanifest` y `sw.js` (service worker) | Desde el navegador se elige "Agregar a pantalla de inicio" |
| Datos e inicio de sesión | Supabase: Postgres, Auth y reglas de acceso por fila (RLS) | Panel web de Supabase y su editor SQL |
| Función inteligente | Supabase Edge Function `assistant`, que llama a Gemini | Se crea en el editor de funciones del panel de Supabase y la clave se guarda en sus "Secrets" |
| Hosting | Cloudflare Pages, con plan gratuito que permite uso comercial | Se conecta el repositorio, "Root directory" = `app` y el comando de compilación queda vacío |
| Pruebas | `node --test` sobre `js/core/` (Etapa 5) | Se pueden ejecutar con GitHub Actions o en un computador del laboratorio |

**Estructura del repositorio:**
```
docs/                      documentación (esta carpeta)
app/
├── index.html             entrada; registra sw.js y carga js/app.js
├── manifest.webmanifest   nombre, íconos y colores; se instala en la pantalla de inicio
├── sw.js                  guarda la app en caché para que abra sin conexión
├── privacidad.html        política pública (HU-15), sin iniciar sesión
├── css/styles.css
├── icons/                 192×192 y 512×512 (maskable)
└── js/
    ├── app.js             enrutador (#/inicio, #/ventas…), barra inferior y control por perfil
    ├── config.js          URL de Supabase y anon key (públicas por diseño), modo demo sí/no
    ├── core/              lógica pura, sin pantalla y con pruebas
    │   ├── stock.js       validaciones y alertas de stock bajo (HU-05, HU-12)
    │   ├── sales.js       armado y validación de una venta, detección de duplicados (HU-06, HU-10)
    │   ├── insights.js    contexto para la IA y respuestas por reglas (HU-14)
    │   └── validate.js    precio, celular, motivo, etc.
    ├── services/
    │   ├── api.js         interfaz única; elige local.js o cloud.js
    │   ├── local.js       modo demostración con datos ficticios en localStorage
    │   └── cloud.js       Supabase (Auth, tablas, funciones RPC, Edge Function)
    └── views/             una pantalla por archivo (login.js, sales.js, newSale.js…)
supabase/
├── schema.sql             tablas, RLS, funciones y triggers (se pega en el editor SQL)
└── functions/assistant/index.ts   Edge Function (se copia al editor del panel)
```

**Modo demostración:** con `config.js` → `DEMO = true`, la app funciona sin Supabase, con prendas y ventas ficticias guardadas en el navegador. Se usa para la presentación y para probar desde el primer día. Para pasar a la nube solo hay que cambiar la configuración.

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

El diagrama completo está en `mapa-pantallas.md`. En resumen:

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
| ai_daily_limit | 30 | Consultas diarias al asistente por persona (HU-14) |
| privacy_version | 1.0 | Versión vigente de la política (HU-15) |
| duplicate_window_minutes | 10 | Ventana para detectar duplicados (HU-10) |
| shipping_fee | 5.00 | Tarifa de envío (HU-08 C7), `SUPUESTO` *(nuevo)* |
| order_payment_hours | 48 | Plazo para subir el comprobante (HU-08 C5), `SUPUESTO` *(nuevo)* |
| bank_name, bank_account_type, bank_account_number, bank_account_holder | ficticios | Datos para la transferencia que ve la clienta (HU-08 C1), `SUPUESTO` hasta que la administradora los cambie *(nuevo)* |

### ai_usage: control del límite diario del asistente
| Campo | Tipo | Obligatorio | Descripción | Dato personal |
|---|---|---|---|---|
| user_id | uuid → profiles | Sí | PK compuesta (user_id, day) | No |
| day | date | Sí | | No |
| count | integer | Sí | Consultas hechas ese día | No |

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
| **Autenticación** | Supabase Auth con correo y contraseña. Incluye recuperar contraseña por correo (HU-01, criterio 4). *(nuevo)* El registro público queda **habilitado** para las clientas, sin confirmación de correo (`SUPUESTO`, HU-02 C1): toda cuenta nueva nace como `customer` y el personal sigue asignándose en el panel. |
| **Almacenamiento** | Bucket público `product-photos` para las fotos de las prendas (no tienen datos personales). Solo admin e inventory pueden subir archivos. *(nuevo)* Bucket **privado** `payment-proofs` (imagen o PDF de hasta 5 MB): cada clienta sube y ve solo su carpeta (`<su id>/…`); admin y seller los ven con enlaces temporales. |
| **Función inteligente** | Ver el detalle debajo de la tabla. |
| **Alertas de stock (HU-12)** | Las calcula la app con `js/core/stock.js` a partir de las variantes y de `low_stock_threshold`. No usan IA. |
| **Sin conexión (HU-11)** | `sw.js` guarda la app en caché para que abra sin internet. Las operaciones de datos requieren conexión: si no la hay, la app muestra "Sin conexión. No se guardó; intenta de nuevo" y mantiene lo que se llenó en el formulario. |
| **Notificaciones** | No hay en la fase 1 (están en la lista Won't). |

**Función inteligente: Edge Function `assistant` (HU-14)**
1. En la app, `js/core/insights.js` arma un **contexto precalculado** de 60 KB como máximo, a partir de los datos que el personal ya puede leer. Incluye el stock por prenda, talla y color, las ventas de los últimos 7 y 30 días por prenda, variante y canal, y el top de más vendidos. **No incluye datos de clientas**, porque no se lee `sale_customers`.
2. La app envía `{ question, context }` a `assistant` junto con la sesión de la usuaria.
3. La Edge Function verifica que la usuaria pertenezca al personal, revisa el límite de 30 consultas diarias en `ai_usage` y valida el tamaño. Luego llama a Gemini con la instrucción "Responde solo con el contexto; si no está, di que no tienes esa información".
   - Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent` con el encabezado `x-goog-api-key`.
   - Secretos: `GEMINI_API_KEY`, y `GEMINI_MODEL` = `gemini-flash-lite-latest`, que es un alias que se actualiza solo. Si se prefiere fijar una versión, se usa un modelo Flash-Lite estable (en la Etapa 4 se confirma el nombre vigente en Google AI Studio).
   - No se envían `temperature`, `top_p` ni `top_k`. Las respuestas tienen 300 tokens como máximo y la espera es de 15 segundos como máximo.
4. Si la IA responde, la app muestra la respuesta con la etiqueta **"Generado por IA"**. Si hay error, se supera el tiempo o se alcanza el límite, `insights.js` responde por reglas las preguntas frecuentes y avisa "respuesta calculada sin IA".
5. **Costo estimado:** unas 3.000 palabras de contexto por consulta. El nivel gratuito de Gemini cubre el uso del MVP (15 personas × 30 consultas como máximo). Se confirmará en la Etapa 4, con un tope de gasto de $10 al mes.

**Por qué el contexto se arma en la app:** el equipo no usa terminal, así que la Edge Function debe ser un solo archivo editable desde el panel. Las funciones de cálculo quedan en `js/core/`, donde se prueban con `node --test`. Si alguien manipula el contexto, solo afecta su propia respuesta: no da acceso a otros datos, porque las RLS no cambian.

## 7. Diagrama de componentes

```mermaid
flowchart LR
  subgraph Celular["Celular (PWA)"]
    UI["views/ (pantallas)"] --> API["services/api.js"]
    API --> LOCAL["local.js · modo demo (localStorage)"]
    API --> CLOUD["cloud.js"]
    UI --> CORE["core/ (stock, sales, insights)"]
    SW["sw.js (caché de la app)"]
  end
  CF["Cloudflare Pages (archivos estáticos, HTTPS)"] --> Celular
  CLOUD -->|"Auth + consultas con RLS + RPC"| SB[("Supabase Postgres")]
  CLOUD -->|"functions.invoke('assistant')"| EF["Edge Function assistant"]
  EF -->|"verifica perfil y límite"| SB
  EF -->|"clave secreta"| GEM["API de Gemini"]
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
| El equipo no puede ejecutar pruebas sin terminal | Se puede usar un workflow de GitHub Actions con `node --test` (creado desde la web) o un computador del laboratorio. |
