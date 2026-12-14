# Mapa de pantallas — Marielisa App (MVP con compras de clientas)

**Etapa 3 · Arquitectura y diseño** · 05/12/2026 (actualizado a las 12:15 por el cambio de alcance y el 13/12/2026 para la versión 2.1.0)
**Alcance:** las 15 historias Must (HU-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 14, 15, 16 y 18). La app la usan el personal y las clientas.
**Prototipo:** `prototipo/index.html` (se abre en el navegador) y las imágenes `prototipo/img/`.

**App construida (Ruta B, Expo):** cada pantalla es un archivo de `mobile/src/screens/` y conserva el mismo nombre interno (`catalogo`, `nueva-venta`, `gestion-pedido`…) en `mobile/src/navigation/routes.js`. P2 "Recuperar contraseña" pide un código de 6 dígitos en lugar de un enlace. La política (P3) también se abre desde Iniciar sesión, Crear cuenta y Mi cuenta.

## 1. Pantallas y las historias que cubren

| ID | Pantalla | Objetivo | Historias | Perfiles |
|---|---|---|---|---|
| P1 | Inicio de sesión | Entrar con correo y contraseña; ir a crear cuenta o al catálogo | HU-01, HU-02, HU-15 (enlace a la política) | Todos |
| P2 | Recuperar contraseña | Recibir el enlace para crear una contraseña nueva | HU-01 (criterio 4) | Todos |
| P3 | Política de privacidad | Leer la política y aceptarla (primer ingreso o versión nueva) | HU-15 | Pública; aceptación: personal y clientas |
| P4 | Inicio (panel) | Ver el resumen del día y acceder a lo principal | HU-01, HU-09 (aviso de pedidos por verificar), HU-11, HU-12 (aviso de alertas) | Personal (el contenido cambia por perfil) |
| P5 | Ventas | Ver las ventas por periodo y canal, incluido "App" | HU-06, HU-09, HU-10, HU-15 (criterio 3) | Administradora y vendedora: completo · Encargada: sin datos de clientas ni Pedidos |
| P6 | Nueva venta | Registrar una venta de la tienda o de las redes | HU-06, HU-10, HU-11, HU-15 (criterio 4) | Administradora, vendedora |
| P7 | Aviso de posible duplicado (diálogo) | Decidir si una venta parecida es o no duplicada | HU-10 | Administradora, vendedora |
| P8 | Inventario | Buscar prendas y ver el stock por talla y color | HU-04, HU-05, HU-12 | Personal (la vendedora solo consulta) |
| P9 | Prenda (nueva o editar) | Crear una prenda con foto y variantes, o desactivarla | HU-04 | Administradora, encargada |
| P10 | Movimiento de stock | Registrar un ingreso o un ajuste con motivo | HU-05 | Administradora, encargada |
| P11 | Alertas de stock | Ver las variantes con stock bajo o agotadas | HU-12 | Administradora, encargada |
| P12 | Asistente IA | Preguntar por stock y ventas en lenguaje natural | HU-14 | Personal |
| P13 | Más | Perfil, política, contraseña, ajustes (administradora) y cerrar sesión | HU-01, HU-08 (tarifa y datos de transferencia), HU-12 (límite), HU-15 | Personal |
| P14 | Crear cuenta | Registrarse como clienta (cédula opcional) y aceptar la política | HU-02, HU-15 | Público |
| P15 | Catálogo | Ver prendas con foto, precio y disponibilidad; filtrar | HU-07 | Público y clientas |
| P16 | Prenda (clienta) | Elegir talla, color y cantidad; agregar al carrito | HU-07 (C2 y C4), HU-08 | Público y clientas |
| P17 | Carrito | Elegir envío o retiro, dirección y confirmar el pedido | HU-08 (C1, C4, C6 y C7), HU-11 | Público (para confirmar se pide cuenta) y clientas |
| P18 | Pedido y pago | Ver datos de transferencia, subir el comprobante y ver el estado o el motivo de rechazo | HU-08 (C1–C3, C5), HU-18 (C2) | Clienta dueña del pedido |
| P19 | Mis pedidos | Ver los pedidos y su estado | HU-18 | Clientas |
| P20 | Mi cuenta | Ver mis datos, la política, cerrar sesión y eliminar la cuenta | HU-15, HU-16 | Clientas |
| P21 | Pedidos (personal) | Ver los pedidos de la app por estado | HU-09 | Administradora, vendedora |
| P22 | Detalle del pedido | Ver el comprobante y cambiar el estado; cancelar | HU-09 | Administradora, vendedora |
| P23 | Asistente de la clienta *(2.1.0)* | Preguntar por prendas, tallas, precios, pago, entrega y mis pedidos; "Contactar a Marielisa" | HU-21 | Clientas con cuenta |

**Cobertura:** cada historia Must aparece en al menos una pantalla: HU-01 (P1, P2, P4, P13), HU-02 (P1, P14), HU-04 (P8, P9), HU-05 (P8, P10), HU-06 (P5, P6), HU-07 (P15, P16), HU-08 (P16, P17, P18), HU-09 (P4, P5, P21, P22), HU-10 (P6, P7), HU-11 (P4, P6, P17), HU-12 (P4, P8, P11), HU-14 (P12), HU-15 (P1, P3, P5, P6, P13, P14, P20), HU-16 (P20) y HU-18 (P18, P19). Versión 2.1.0: HU-21 (P23).

## 2. Navegación

**Personal:** barra inferior con 5 pestañas, **Inicio · Ventas · Inventario · Asistente · Más**. Pedidos (P21) se abre desde Ventas o desde el aviso de Inicio.
**Clientas:** barra inferior con 5 pestañas desde la versión 2.1.0, **Catálogo · Carrito · Asistente · Mis pedidos · Cuenta** (antes eran 4). Sin sesión se ven Catálogo y Carrito, y en la barra superior aparece "Ingresar". En la cabecera del Catálogo está el logo "M" junto al título y, a la derecha, un ícono de carrito con el número de prendas (H6). "Contactar a Marielisa" (Instagram del negocio) aparece en Mi cuenta, en el pedido de la clienta y en su asistente (H4).
Las acciones que un perfil no puede hacer no se muestran, y cada pantalla revisa el perfil aunque se escriba su dirección.

```mermaid
flowchart TD
  P1["P1 Inicio de sesión"] -->|"¿Olvidaste tu contraseña?"| P2["P2 Recuperar contraseña"]
  P1 -->|"Crear cuenta"| P14["P14 Crear cuenta"]
  P1 -->|"Ver catálogo"| P15
  P1 -->|"Ingreso, personal"| P4["P4 Inicio"]
  P1 -->|"Ingreso, vendedora"| P6
  P1 -->|"Ingreso, clienta"| P15
  P1 -->|"Primera vez o versión nueva"| P3["P3 Política de privacidad"]
  P14 -->|"Cuenta creada"| P15

  subgraph Clienta["Barra de la clienta"]
    P15["P15 Catálogo"]
    P17["P17 Carrito"]
    P23["P23 Asistente de la clienta"]
    P19["P19 Mis pedidos"]
    P20["P20 Mi cuenta"]
  end
  P15 --> P16["P16 Prenda"] -->|"Agregar"| P17
  P17 -->|"Sin sesión"| P1
  P17 -->|"Confirmar pedido"| P18["P18 Pedido y pago"]
  P19 --> P18
  P20 -->|"Eliminar mi cuenta"| P15
  P15 -->|"Ícono del carrito"| P17
  P23 -->|"Contactar a Marielisa"| IG["Instagram del negocio"]
  P20 -->|"Contactar a Marielisa"| IG
  P18 -->|"Contactar a Marielisa"| IG

  subgraph Personal["Barra del personal"]
    P4
    P5["P5 Ventas"]
    P8["P8 Inventario"]
    P12["P12 Asistente IA"]
    P13["P13 Más"]
  end
  P4 -->|"Ver alertas"| P11["P11 Alertas de stock"]
  P4 -->|"Pedidos por verificar"| P21
  P4 -->|"Nueva venta"| P6["P6 Nueva venta"]
  P5 -->|"+ Nueva venta"| P6
  P5 -->|"Pedidos de la app"| P21["P21 Pedidos"] --> P22["P22 Detalle del pedido"]
  P6 -->|"Posible duplicado"| P7["P7 Aviso de duplicado"]
  P7 -->|"Registrar de todas formas"| P5
  P6 -->|"Venta registrada"| P5
  P8 -->|"+ Prenda / Editar"| P9["P9 Prenda"]
  P8 -->|"Ingreso o ajuste"| P10["P10 Movimiento de stock"]
  P11 -->|"Reponer"| P10
  P13 -->|"Política"| P3
  P13 -->|"Cerrar sesión"| P1
```

## 3. Qué ve cada perfil

| Pantalla / acción | Administradora | Vendedora | Encargada de inventario | Clienta | Sin sesión |
|---|---|---|---|---|---|
| P4 Inicio | Ventas del día, alertas, pedidos por verificar | Ventas del día, pedidos por verificar, "Nueva venta" | Alertas y movimientos del día | No | No |
| P5 Ventas | Todo | Todo | Sin datos de clientas ni acceso a Pedidos | No | No |
| P6 y P7 Registrar venta | Sí | Sí | No | No | No |
| P8 Inventario | Consulta y edita | Solo consulta | Consulta y edita | No | No |
| P9 y P10 Prendas y stock | Sí | No | Sí | No | No |
| P11 Alertas | Sí | No (ve "Agotado" en P6 y P8) | Sí | No | No |
| P12 Asistente | Sí | Sí | Sí | No | No |
| P13 Ajustes (límite, envío, transferencia) | Sí | No | No | No | No |
| P15 y P16 Catálogo | Sí (para revisarlo) | Sí | Sí | Sí, sin cantidades exactas | Sí, sin cantidades exactas |
| P17 Carrito | No | No | No | Sí | Arma el carrito; para confirmar debe ingresar |
| P18, P19 y P20 Pedidos y cuenta | No | No | No | Solo los suyos | No |
| P21 y P22 Pedidos y comprobantes | Sí | Sí | No (tienen datos personales) | No | No |
| P23 Asistente de la clienta | No (usan P12) | No | No | Sí, solo con sus pedidos y sin cantidades | No |

## 4. Estados de cada pantalla con datos
Cada pantalla de lista o formulario tiene 4 estados:
- **Cargando:** se muestra un esqueleto gris.
- **Vacío:** por ejemplo, "Aún no hay ventas hoy", "Aún no tienes pedidos" + "Ver catálogo" o "No hay prendas con esos filtros" + "Quitar filtros".
- **Error o sin conexión:** "Sin conexión. No se guardó; intenta de nuevo", sin borrar lo que ya se llenó (en el carrito, las prendas quedan guardadas en el celular).
- **Con datos.**

## 5. Para después (Should y Could)
Corregir mis datos (HU-17), recomendaciones de reconfección (HU-13), gestión del personal (HU-03), resumen por canal (HU-19) y exportar a Excel (HU-20).
