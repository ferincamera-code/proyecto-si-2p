# Mapa de pantallas — Marielisa App

Generado siguiendo el skill `mobile-app-builder` v1.1.0, Etapa 3 (ver bitácora, fila 10). La app tiene dos zonas: la **zona clienta** y la **zona del personal**. Según el perfil con el que se inicia sesión, se muestra una u otra.

## Pantallas

| ID | Pantalla | Perfil | Qué hace | Historias |
|---|---|---|---|---|
| P1 | Inicio de sesión / registro | Todos | Ingresar, crear cuenta, ver la política de privacidad | HU-01, HU-15 |
| P2 | Catálogo | Clienta | Prendas por categoría con filtros de talla y color | HU-05 |
| P3 | Detalle de prenda | Clienta | Fotos, precio, selección de talla y color con disponibilidad, botón "Agregar al carrito" | HU-05 |
| P4 | Carrito y confirmación | Clienta | Resumen, envío o retiro, datos de entrega, confirmar pedido | HU-06 |
| P5 | Mis pedidos y perfil | Clienta | Estado de pedidos, subir comprobante, datos personales, eliminar cuenta | HU-13, HU-14, HU-15 |
| P6 | Panel del personal | Personal | Ventas de hoy y de la semana, stock bajo, top de prendas, recomendaciones | HU-09, HU-11, HU-12 |
| P7 | Registrar venta | Vendedora | Canal, prendas, talla y color, clienta, total; aviso de duplicado | HU-04, HU-08 |
| P8 | Historial de ventas | Personal | Lista de ventas con filtros por fecha y canal | HU-04, HU-11 |
| P9 | Inventario | Inventario | Lista de prendas y variantes con stock y alertas | HU-03, HU-09 |
| P10 | Crear o editar prenda | Inventario | Datos de la prenda, foto, matriz de tallas × colores con stock y mínimo | HU-03 |
| P11 | Pedidos | Inventario / Vendedora | Pedidos por estado, revisión de comprobantes, guía de envío, cancelación | HU-07, HU-13 |
| P12 | Asistente IA | Administradora / Vendedora | Chat de consultas sobre inventario y ventas, recomendaciones de reconfección | HU-10, HU-12 |
| P13 | Usuarios | Administradora | Lista del personal y asignación de perfiles | HU-02 |

## Navegación

```mermaid
flowchart TD
  P1[P1 Inicio de sesión] -->|Clienta| P2
  P1 -->|Personal| P6

  subgraph Zona clienta - barra inferior
    P2[P2 Catálogo] --> P3[P3 Detalle de prenda]
    P3 --> P4[P4 Carrito y confirmación]
    P4 --> P5[P5 Mis pedidos y perfil]
    P2 -.-> P4
    P2 -.-> P5
  end

  subgraph Zona del personal - barra inferior
    P6[P6 Panel] --> P7[P7 Registrar venta]
    P6 --> P9[P9 Inventario]
    P6 --> P11[P11 Pedidos]
    P6 --> P12[P12 Asistente IA]
    P7 --> P8[P8 Historial de ventas]
    P9 --> P10[P10 Crear o editar prenda]
    P6 -->|Solo administradora| P13[P13 Usuarios]
  end
```

**Barra inferior de la clienta:** Catálogo · Carrito · Mis pedidos.
**Barra inferior del personal:** Panel · Vender · Inventario · Pedidos · Asistente. La pantalla de Usuarios se abre desde el menú del Panel y solo la ve la administradora.

## Cobertura del MVP
Todas las historias "Must" (HU-01 a HU-10 y HU-15) están cubiertas por al menos una pantalla y una entidad del modelo de datos (ver `arquitectura.md`).

## Prototipo
Wireframes de baja fidelidad de las pantallas principales en `prototipo/` (archivo HTML e imágenes PNG).
