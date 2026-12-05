# Mapa de pantallas — Marielisa App (MVP, fase 1)

**Etapa 3 · Arquitectura y diseño** · 05/12/2026
**Alcance:** las 9 historias Must (HU-01, 04, 05, 06, 10, 11, 12, 14 y 15). En la fase 1 la app la usa solo el personal.
**Prototipo:** `prototipo/index.html` (se abre en el navegador) y las imágenes `prototipo/img/`.

## 1. Pantallas y las historias que cubren

| ID | Pantalla | Objetivo | Historias | Perfiles |
|---|---|---|---|---|
| P1 | Inicio de sesión | Entrar con correo y contraseña | HU-01, HU-15 (enlace a la política) | Todos |
| P2 | Recuperar contraseña | Recibir el enlace para crear una contraseña nueva | HU-01 (criterio 4) | Todos |
| P3 | Política de privacidad | Leer la política y aceptarla en el primer ingreso | HU-15 | Pública; aceptación: personal |
| P4 | Inicio (panel) | Ver el resumen del día y acceder a lo principal | HU-01, HU-11; HU-12 (aviso de alertas solo para la administradora y la encargada) | Personal (el contenido cambia por perfil) |
| P5 | Ventas | Ver las ventas del día por canal | HU-06, HU-10, HU-15 (criterio 3) | Administradora y vendedora: completo · Encargada: sin datos de clientas |
| P6 | Nueva venta | Registrar una venta de cualquier canal | HU-06, HU-10, HU-11, HU-15 (criterio 4) | Administradora, vendedora |
| P7 | Aviso de posible duplicado (diálogo) | Decidir si una venta parecida es o no duplicada | HU-10 | Administradora, vendedora |
| P8 | Inventario | Buscar prendas y ver el stock por talla y color | HU-04, HU-05, HU-12 | Personal (la vendedora solo puede consultar) |
| P9 | Prenda (nueva o editar) | Crear una prenda con sus variantes, o desactivarla | HU-04 | Administradora, encargada |
| P10 | Movimiento de stock | Registrar un ingreso o un ajuste con motivo | HU-05 | Administradora, encargada |
| P11 | Alertas de stock | Ver las variantes con stock bajo o agotadas | HU-12 | Administradora, encargada |
| P12 | Asistente IA | Preguntar por stock y ventas en lenguaje natural | HU-14 | Personal |
| P13 | Más | Ver el perfil, la política de privacidad y cerrar sesión | HU-01, HU-15 | Personal |

**Cobertura:** cada historia Must aparece en al menos una pantalla (HU-01 en P1, P2, P4 y P13; HU-04 en P8 y P9; HU-05 en P8 y P10; HU-06 en P5 y P6; HU-10 en P6 y P7; HU-11 en P4 y P6; HU-12 en P4, P8 y P11; HU-14 en P12; HU-15 en P1, P3, P5, P6 y P13).

## 2. Navegación

La barra inferior tiene 5 pestañas: **Inicio · Ventas · Inventario · Asistente · Más**. Las acciones que un perfil no puede hacer no se muestran.

```mermaid
flowchart TD
  P1["P1 Inicio de sesión"] -->|"¿Olvidaste tu contraseña?"| P2["P2 Recuperar contraseña"]
  P2 -->|Volver| P1
  P1 -->|"Política de privacidad"| P3["P3 Política de privacidad"]
  P1 -->|"Ingreso correcto, primera vez"| P3
  P3 -->|"Acepto"| P4
  P1 -->|"Ingreso correcto"| P4["P4 Inicio"]

  subgraph Tabs["Barra inferior"]
    P4
    P5["P5 Ventas"]
    P8["P8 Inventario"]
    P12["P12 Asistente IA"]
    P13["P13 Más"]
  end

  P4 -->|"Ver alertas"| P11["P11 Alertas de stock"]
  P4 -->|"Nueva venta"| P6["P6 Nueva venta"]
  P5 -->|"+ Nueva venta"| P6
  P6 -->|"Posible duplicado"| P7["P7 Aviso de duplicado"]
  P7 -->|"Cancelar"| P6
  P7 -->|"Registrar de todas formas"| P5
  P6 -->|"Venta registrada"| P5
  P8 -->|"+ Prenda / Editar"| P9["P9 Prenda"]
  P8 -->|"Ingreso o ajuste"| P10["P10 Movimiento de stock"]
  P11 -->|"Reponer"| P10
  P9 -->|"Guardar"| P8
  P10 -->|"Guardar"| P8
  P13 -->|"Política de privacidad"| P3
  P13 -->|"Cerrar sesión"| P1
```

## 3. Qué ve cada perfil

| Pantalla / acción | Administradora | Vendedora | Encargada de inventario |
|---|---|---|---|
| P4 Inicio | Ventas del día, alertas y accesos | Ventas del día y botón "Nueva venta" | Alertas y movimientos del día |
| P5 Ventas | Ve todo | Ve todo | Ve prendas, canal y fecha, sin el nombre ni el celular de la clienta |
| P6 y P7 Registrar venta | Sí | Sí | No |
| P8 Inventario | Consulta y edita | Solo consulta | Consulta y edita |
| P9 y P10 Prendas y stock | Sí | No | Sí |
| P11 Alertas | Sí | No (ve "Agotado" en P6 y P8) | Sí |
| P12 Asistente | Sí | Sí | Sí |

## 4. Estados de cada pantalla con datos
Cada pantalla de lista o formulario tiene 4 estados:
- **Cargando:** se muestra un esqueleto gris.
- **Vacío:** por ejemplo, "Aún no hay ventas hoy" o "Todo el stock está sobre el límite".
- **Error o sin conexión:** "Sin conexión. No se guardó; intenta de nuevo", sin borrar lo que ya se llenó en el formulario.
- **Con datos.**

## 5. Fase 2 (no se prototipa ahora)
Catálogo y carrito de clientas, pedido con comprobante, estados del pedido, registro y perfil de clienta, borrado de cuenta, recomendaciones de reconfección y gestión del personal (HU-02, 03, 07, 08, 09, 13, 16, 17, 18, 19 y 20).
