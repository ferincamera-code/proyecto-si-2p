# Historias de usuario — Marielisa App

Generadas siguiendo el skill `mobile-app-builder` v1.1.0, Etapa 2 (ver bitácora, fila 10).

## Roles
| Rol | Objetivo principal |
|---|---|
| Administradora (propietaria) | Ver el negocio completo, gestionar usuarios y decidir qué confeccionar |
| Vendedora | Registrar ventas de cualquier canal en menos de un minuto |
| Encargada de inventario y pedidos | Mantener el stock correcto y despachar pedidos |
| Clienta | Ver qué hay disponible en su talla y color y comprar desde el celular |

## Resumen y priorización (MoSCoW)

| ID | Historia | Rol | Prioridad | Estimación |
|---|---|---|---|---|
| HU-01 | Iniciar sesión según mi perfil | Todos | Must | M |
| HU-02 | Gestionar usuarios y perfiles | Administradora | Must | S |
| HU-03 | Registrar prendas con tallas, colores y stock | Inventario | Must | M |
| HU-04 | Registrar una venta de cualquier canal | Vendedora | Must | M |
| HU-05 | Consultar el catálogo con disponibilidad | Clienta | Must | M |
| HU-06 | Hacer un pedido desde la app | Clienta | Must | L |
| HU-07 | Gestionar el estado de los pedidos | Inventario | Must | M |
| HU-08 | Evitar pedidos duplicados | Vendedora | Must | S |
| HU-09 | Recibir alertas de stock bajo | Inventario | Must | S |
| HU-10 | Preguntar al asistente de IA | Administradora / Vendedora | Must | L |
| HU-11 | Ver el panel de ventas | Administradora | Should | M |
| HU-12 | Recibir recomendaciones de reconfección | Administradora | Should | M |
| HU-13 | Subir el comprobante de pago | Clienta | Should | S |
| HU-14 | Consultar mis pedidos | Clienta | Should | S |
| HU-15 | Ver la política de privacidad y eliminar mi cuenta | Clienta | Must | S |
| — | Pasarela de pago con tarjeta | — | Won't (esta versión) | — |
| — | Integración automática con Instagram/WhatsApp/web | — | Won't (esta versión) | — |
| — | Facturación electrónica SRI | — | Won't (esta versión) | — |

**MVP (Must):** HU-01 a HU-10 y HU-15.

---

### HU-01 · Iniciar sesión según mi perfil
**Como** usuaria de la app, **quiero** iniciar sesión con mi correo y contraseña **para** ver solo las funciones de mi perfil.

**Prioridad:** Must   **Estimación:** M   **Pantallas:** P1, P2, P6

**Criterios de aceptación**
1. **Dado** que soy vendedora registrada, **cuando** inicio sesión con datos correctos, **entonces** entro al Panel del personal y no veo la opción "Usuarios".
2. **Dado** que soy clienta, **cuando** inicio sesión, **entonces** entro al Catálogo y no puedo abrir ninguna pantalla del personal aunque escriba su dirección.
3. **Dado** que escribo una contraseña incorrecta, **cuando** presiono "Ingresar", **entonces** veo "Correo o contraseña incorrectos" y sigo en la pantalla de inicio de sesión.
4. **Dado** que cerré la app con la sesión iniciada, **cuando** la vuelvo a abrir, **entonces** sigo dentro de mi perfil sin volver a escribir la contraseña.

### HU-02 · Gestionar usuarios y perfiles
**Como** administradora, **quiero** asignar a cada trabajadora un perfil (vendedora o inventario) **para** controlar qué puede hacer cada una.

**Prioridad:** Must   **Estimación:** S   **Pantallas:** P13

**Criterios de aceptación**
1. **Dado** que una trabajadora se registró, **cuando** le asigno el perfil "Vendedora", **entonces** en su siguiente inicio de sesión ve las funciones de vendedora.
2. **Dado** que soy la única administradora, **cuando** intento quitarme ese perfil, **entonces** veo "Debe existir al menos una administradora" y el cambio no se guarda.

### HU-03 · Registrar prendas con tallas, colores y stock
**Como** encargada de inventario, **quiero** crear una prenda con su precio, foto, categoría y sus combinaciones de talla y color con stock **para** saber exactamente qué hay disponible.

**Prioridad:** Must   **Estimación:** M   **Pantallas:** P9, P10

**Criterios de aceptación**
1. **Dado** que creo "Falda short" con tallas S, M, L y colores negro y beige, **cuando** guardo, **entonces** se crean 6 variantes y cada una muestra su stock.
2. **Dado** que dejo el precio vacío o escribo un stock negativo, **cuando** presiono "Guardar", **entonces** veo el error junto al campo y la prenda no se guarda.
3. **Dado** que edito el stock de una variante, **cuando** guardo, **entonces** el nuevo valor aparece en el catálogo de las clientas en menos de 5 segundos.

### HU-04 · Registrar una venta de cualquier canal
**Como** vendedora, **quiero** registrar una venta indicando el canal (local, WhatsApp, Instagram, TikTok, web o app) **para** que el stock se descuente al instante y todas las ventas queden en un solo lugar.

**Prioridad:** Must   **Estimación:** M   **Pantallas:** P7

**Criterios de aceptación**
1. **Dado** que hay 3 unidades de "Doll Dress" talla M rojo, **cuando** registro una venta de 1 unidad por WhatsApp, **entonces** el stock queda en 2 y la venta aparece con canal "WhatsApp" y un número de pedido único.
2. **Dado** que una variante tiene stock 0, **cuando** intento agregarla a la venta, **entonces** aparece como "Agotado" y no se puede seleccionar.
3. **Dado** que dos vendedoras venden la última unidad al mismo tiempo, **cuando** ambas confirman, **entonces** solo una venta se guarda y la otra ve "Ya no hay stock de esta prenda".
4. **Dado** que estoy en el local, **cuando** registro una venta de un artículo, **entonces** puedo terminar en menos de 1 minuto (máximo 5 toques después de elegir la prenda).

### HU-05 · Consultar el catálogo con disponibilidad
**Como** clienta, **quiero** ver las prendas con sus tallas y colores disponibles **para** saber si hay lo que busco antes de escribir o ir al local.

**Prioridad:** Must   **Estimación:** M   **Pantallas:** P2, P3

**Criterios de aceptación**
1. **Dado** que abro una prenda, **cuando** elijo talla y color, **entonces** veo si está disponible y el precio, y el botón "Agregar al carrito" solo se activa si hay stock.
2. **Dado** que filtro por categoría "Vestidos" y talla "M", **cuando** aplico el filtro, **entonces** solo veo vestidos con al menos una variante en talla M disponible.
3. **Dado** que no tengo conexión, **cuando** abro el catálogo, **entonces** veo "Sin conexión: la disponibilidad puede no estar actualizada" y no puedo confirmar compras.

### HU-06 · Hacer un pedido desde la app
**Como** clienta, **quiero** confirmar un pedido con envío a domicilio o retiro en Babahoyo **para** comprar sin tener que escribir por mensajes.

**Prioridad:** Must   **Estimación:** L   **Pantallas:** P4

**Criterios de aceptación**
1. **Dado** que tengo prendas en el carrito y elegí "Envío", **cuando** completo nombre, celular y dirección y confirmo, **entonces** veo un número de pedido, el pedido queda "Pendiente de pago" y el stock queda reservado.
2. **Dado** que elijo "Retiro en el local", **cuando** confirmo, **entonces** la app no me pide dirección y me muestra la dirección y el horario del local.
3. **Dado** que una prenda de mi carrito se agotó mientras compraba, **cuando** confirmo, **entonces** veo cuál se agotó y el pedido no se crea hasta que la quite.
4. **Dado** que mi pedido sigue "Pendiente de pago" después de 48 horas, **cuando** pasa ese plazo, **entonces** el pedido se cancela y el stock reservado vuelve a estar disponible.

### HU-07 · Gestionar el estado de los pedidos
**Como** encargada de pedidos, **quiero** cambiar el estado de cada pedido **para** que todas sepamos en qué paso está y la clienta reciba la información correcta.

**Prioridad:** Must   **Estimación:** M   **Pantallas:** P11

**Criterios de aceptación**
1. **Dado** un pedido "Pagado", **cuando** lo marco "Enviado" y escribo el número de guía, **entonces** la clienta ve el nuevo estado y la guía en "Mis pedidos".
2. **Dado** que cancelo un pedido, **cuando** confirmo la cancelación, **entonces** las unidades vuelven al stock y el pedido queda "Cancelado" con el motivo.
3. **Dado** un pedido "Entregado", **cuando** intento pasarlo a "Pendiente de pago", **entonces** la app no lo permite.

### HU-08 · Evitar pedidos duplicados
**Como** vendedora, **quiero** que la app me avise si estoy registrando un pedido que ya existe **para** no despachar ni cobrar dos veces lo mismo.

**Prioridad:** Must   **Estimación:** S   **Pantallas:** P7

**Criterios de aceptación**
1. **Dado** que ya existe un pedido de la misma clienta (mismo celular) con las mismas prendas en las últimas 24 horas, **cuando** intento registrarlo, **entonces** veo "Posible pedido duplicado: #<número>" con opciones "Ver pedido" o "Registrar de todas formas".
2. **Dado** que presiono dos veces seguidas "Confirmar", **cuando** se procesa, **entonces** se crea un solo pedido.

### HU-09 · Recibir alertas de stock bajo
**Como** encargada de inventario, **quiero** ver qué variantes tienen pocas unidades **para** reponerlas antes de que se agoten.

**Prioridad:** Must   **Estimación:** S   **Pantallas:** P6, P9

**Criterios de aceptación**
1. **Dado** que el mínimo de "Doll Dress" talla M es 2, **cuando** su stock baja a 2 o menos, **entonces** aparece en "Stock bajo" del Panel con su cantidad actual.
2. **Dado** que repongo esa variante por encima del mínimo, **cuando** guardo, **entonces** desaparece de la lista de alertas.

### HU-10 · Preguntar al asistente de IA
**Como** administradora o vendedora, **quiero** hacer preguntas en lenguaje natural sobre el inventario y las ventas **para** obtener respuestas rápidas sin revisar tablas.

**Prioridad:** Must   **Estimación:** L   **Pantallas:** P12

**Criterios de aceptación**
1. **Dado** que hay 4 faldas short talla M en total, **cuando** pregunto "¿Cuántas faldas short quedan en talla M?", **entonces** el asistente responde 4, desglosado por color, con la etiqueta "Respuesta generada por IA".
2. **Dado** que pregunto "¿Cuál fue la prenda más vendida esta semana?", **cuando** responde, **entonces** la prenda y la cantidad coinciden con el reporte del Panel para la misma semana.
3. **Dado** que pregunto algo que no está en los datos (p. ej. "¿cuánto vendió la competencia?"), **cuando** responde, **entonces** dice que no tiene esa información en lugar de inventar.
4. **Dado** que el servicio de IA no responde en 20 segundos, **cuando** espero, **entonces** veo "El asistente no está disponible, intenta de nuevo" y la app sigue funcionando.
5. **Dado** que soy clienta, **cuando** busco el asistente, **entonces** no aparece, porque solo lo usa el personal.

### HU-11 · Ver el panel de ventas
**Como** administradora, **quiero** ver las ventas por período, canal, prenda, talla y color **para** saber qué funciona y por dónde vendemos más.

**Prioridad:** Should   **Estimación:** M   **Pantallas:** P6

**Criterios de aceptación**
1. **Dado** que elijo "Esta semana", **cuando** abro el panel, **entonces** veo el total vendido, el número de pedidos, las ventas por canal y el top 5 de prendas.
2. **Dado** que no hubo ventas en el período, **cuando** abro el panel, **entonces** veo "Sin ventas en este período" en lugar de gráficos vacíos.

### HU-12 · Recibir recomendaciones de reconfección
**Como** administradora, **quiero** que la app recomiende qué prendas, tallas y colores volver a confeccionar y cuántas unidades **para** producir lo que realmente se vende.

**Prioridad:** Should   **Estimación:** M   **Pantallas:** P6, P12

**Criterios de aceptación**
1. **Dado** que una variante vendió 10 unidades en los últimos 30 días y le quedan 1, **cuando** abro las recomendaciones, **entonces** aparece en la lista con una cantidad sugerida y el motivo ("alta demanda, stock para menos de 7 días").
2. **Dado** que hay menos de 2 semanas de ventas registradas, **cuando** abro las recomendaciones, **entonces** veo "Aún no hay suficientes datos" junto con la lista de stock bajo.
3. **Dado** que veo una recomendación, **cuando** la reviso, **entonces** está marcada como "Sugerencia generada por IA" y puedo descartarla.

### HU-13 · Subir el comprobante de pago
**Como** clienta, **quiero** subir la foto de mi transferencia **para** que confirmen mi pago sin enviarla por WhatsApp.

**Prioridad:** Should   **Estimación:** S   **Pantallas:** P5, P11

**Criterios de aceptación**
1. **Dado** un pedido "Pendiente de pago", **cuando** subo una imagen JPG o PNG de hasta 5 MB, **entonces** el pedido pasa a "Pago en revisión" y la vendedora lo ve en su lista.
2. **Dado** que subo un archivo de otro tipo o de más de 5 MB, **cuando** lo envío, **entonces** veo "Sube una imagen JPG o PNG de hasta 5 MB".
3. **Dado** que soy otra clienta, **cuando** intento abrir ese comprobante, **entonces** no tengo acceso.

### HU-14 · Consultar mis pedidos
**Como** clienta, **quiero** ver mis pedidos y su estado **para** saber cuándo llega mi compra sin tener que preguntar.

**Prioridad:** Should   **Estimación:** S   **Pantallas:** P5

**Criterios de aceptación**
1. **Dado** que tengo pedidos, **cuando** abro "Mis pedidos", **entonces** los veo del más reciente al más antiguo, con su estado, total y guía de envío si la hay.
2. **Dado** que no tengo pedidos, **cuando** abro "Mis pedidos", **entonces** veo "Aún no tienes pedidos" y un botón "Ver catálogo".

### HU-15 · Ver la política de privacidad y eliminar mi cuenta
**Como** clienta, **quiero** leer qué datos guarda la app y poder eliminar mi cuenta **para** decidir sobre mi información personal.

**Prioridad:** Must   **Estimación:** S   **Pantallas:** P1, P5

**Criterios de aceptación**
1. **Dado** que no he iniciado sesión, **cuando** toco "Política de privacidad" en la pantalla de inicio, **entonces** puedo leerla completa.
2. **Dado** que estoy en mi perfil, **cuando** elijo "Eliminar mi cuenta" y confirmo, **entonces** se borran mis datos personales y se cierra mi sesión. Mis pedidos quedan sin datos personales para las estadísticas del negocio.
3. **Dado** que me registro, **cuando** completo el formulario, **entonces** la cédula aparece como opcional y con la nota "Solo si necesitas factura".
