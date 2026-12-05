# Arquitectura — Marielisa App

Generada siguiendo el skill `mobile-app-builder` v1.1.0, Etapa 3 (ver bitácora, fila 10). Es la propuesta inicial y se ajustará durante la construcción (Avance 2).

## 1. Ruta y stack
**Ruta A — PWA**, porque el profesor acepta una app web instalable en la pantalla de inicio, el equipo no necesita Android Studio ni Mac y funciona en Android y en iPhone.

| Capa | Tecnología |
|---|---|
| Interfaz | React + Vite + React Router, instalable como PWA |
| Datos e inicio de sesión | Supabase (PostgreSQL + Auth + Storage + RLS) |
| Función inteligente | Supabase Edge Function que llama a la API de un modelo de IA (Claude) con funciones de consulta predefinidas |
| Despliegue | Vercel (HTTPS) |
| Repositorio | GitHub |

## 2. Modelo de datos

```mermaid
erDiagram
  PROFILES ||--o{ ORDERS : "realiza o registra"
  PRODUCTS ||--|{ VARIANTS : tiene
  CATEGORIES ||--o{ PRODUCTS : agrupa
  ORDERS ||--|{ ORDER_ITEMS : contiene
  VARIANTS ||--o{ ORDER_ITEMS : "se vende en"
  VARIANTS ||--o{ STOCK_MOVEMENTS : registra
  ORDERS ||--o{ PAYMENT_PROOFS : tiene
```

| Entidad | Campos principales | Datos personales |
|---|---|---|
| `profiles` | id (= usuario de Auth), full_name, phone, email, role (`admin`, `seller`, `inventory`, `customer`), id_number (cédula, opcional), shipping_address, created_at | Sí |
| `categories` | id, name (Vestidos, Blusas, Faldas, Pantalones, Bodys, Camisas, Sets, Basics, Accesorios) | No |
| `products` | id, category_id, name, description, price, photo_url, active | No |
| `variants` | id, product_id, size, color, stock, min_stock, sku | No |
| `orders` | id, order_number (único), customer_id, created_by, channel (`store`, `whatsapp`, `instagram`, `tiktok`, `web`, `app`), delivery_type (`shipping`, `pickup`), status, total, tracking_number, idempotency_key (única), cancel_reason, created_at | Referencia |
| `order_items` | id, order_id, variant_id, quantity, unit_price | No |
| `stock_movements` | id, variant_id, change (+/−), reason (`sale`, `restock`, `cancel`, `adjustment`), order_id, user_id, created_at | No |
| `payment_proofs` | id, order_id, file_path (Storage privado), status (`review`, `approved`, `rejected`), reviewed_by | Sí |

**Estados del pedido:** `pending_payment` → `payment_review` → `paid` → `preparing` → `shipped` / `ready_pickup` → `delivered`; además `cancelled` desde cualquier estado anterior a `shipped`.

**Reglas de integridad:**
- El descuento de stock se hace en una **función de base de datos transaccional** (`create_order`) que bloquea las variantes y falla si el stock no alcanza. Así dos vendedoras no pueden vender la última unidad (HU-04, criterio 3).
- `idempotency_key` evita crear dos veces el mismo pedido por doble toque (HU-08).
- Cada cambio de stock deja un `stock_movement`, lo que da trazabilidad y datos para la IA.

## 3. Reglas de acceso (RLS)

| Tabla | Clienta | Vendedora | Inventario | Administradora |
|---|---|---|---|---|
| products / variants | Leer activos | Leer | Leer y editar | Todo |
| orders / order_items | Solo los suyos (leer, crear) | Leer todos, crear | Leer todos, cambiar estado | Todo |
| payment_proofs | Subir y ver los suyos | Leer y aprobar | Leer y aprobar | Todo |
| profiles | Solo el propio | Leer clientas | Leer clientas | Todo, incluido cambiar el rol |
| stock_movements | Sin acceso | Leer | Leer y crear | Todo |

## 4. Función inteligente

```mermaid
flowchart LR
  A[Personal escribe una pregunta] --> B[Edge Function ai-assistant]
  B --> C[API del modelo con herramientas definidas]
  C -->|elige herramienta| D[Consultas SQL predefinidas]
  D --> C
  C --> B --> E[Respuesta con etiqueta Generado por IA]
```

- **Herramientas disponibles para el modelo:** `stock_por_variante(prenda, talla, color)`, `ventas_por_periodo(desde, hasta, agrupar_por)`, `top_vendidos(periodo, n)`, `stock_bajo()`, `recomendar_reconfeccion(dias)`.
- **Por qué así:** el modelo no inventa números, porque todas las cifras salen de la base de datos. Solo interpreta la pregunta y redacta la respuesta.
- **Recomendación de reconfección (lógica base):** velocidad de venta = unidades vendidas en 30 días ÷ 30. Se recomienda una variante si su stock alcanza para menos de 7 días. La cantidad sugerida es la necesaria para cubrir 30 días menos el stock actual, redondeada. La IA redacta el motivo.
- **Límites:** solo perfiles del personal, como máximo 30 consultas por usuario al día, tiempo de espera de 20 s, y la clave en los secretos de Supabase.
- **Costo estimado:** menos de USD 0,01 por consulta; tope mensual de USD 10 (SUPUESTO).

## 5. Diagrama de componentes

```mermaid
flowchart LR
  PWA[PWA en el celular] -->|HTTPS + JWT| SB[(Supabase: Postgres, Auth, Storage)]
  PWA -->|invoke| EF[Edge Function ai-assistant]
  EF --> SB
  EF -->|clave secreta| LLM[API del modelo de IA]
  Vercel[Vercel: hosting de la PWA] --> PWA
```

## 6. Riesgos técnicos
| Riesgo | Mitigación |
|---|---|
| El personal no registra las ventas de redes sociales | Registro en menos de 1 minuto y aviso diario de pedidos sin estado |
| Stock desincronizado con la tienda web actual | En el MVP, las ventas web se registran en la app; después se evaluará conectar la web o reemplazarla por el catálogo de la app |
| Datos personales sensibles (cédula, dirección, comprobantes) | Cédula opcional, Storage privado, RLS, datos ficticios en pruebas, eliminación de cuenta |
| Respuestas erróneas de la IA | Herramientas con consultas fijas, etiqueta visible y la opción de verificar en Inventario |
