# Historias de usuario — Marielisa App

**Etapa 2 · Requisitos** · Equipo: Valeska Montecé y Fernanda Inca · 05/12/2026 (actualizado a las 12:10 por el cambio de alcance: compra de clientas desde la app)
**Base:** `caso-negocio.md` (aprobado).

## 1. Roles y objetivos

| Rol | Objetivo principal |
|---|---|
| **Administradora** (propietaria) | Ver el negocio completo, gestionar al personal y decidir qué confeccionar. |
| **Vendedora** | Registrar ventas de cualquier canal en pocos toques y atender pedidos. |
| **Encargada de inventario** | Mantener el stock correcto por prenda, talla y color. |
| **Clienta** | Ver lo disponible en su talla y color, comprar y seguir su pedido. |

El **personal** está formado por la administradora, las vendedoras y la encargada de inventario.

## 2. Resumen y priorización (MoSCoW)

**Estimación:** S = medio día · M = 1 día · L = 2 días.

| ID | Historia | Rol | Prioridad | Est. |
|---|---|---|---|---|
| HU-01 | Iniciar sesión según mi perfil | Todos | **Must** | M |
| HU-02 | Registrarme como clienta (cédula opcional) | Clienta | **Must** | M |
| HU-03 | Gestionar al personal y sus perfiles | Administradora | Should | S |
| HU-04 | Registrar una prenda con sus variantes | Encargada de inventario | **Must** | M |
| HU-05 | Ingresar y ajustar stock | Encargada de inventario | **Must** | S |
| HU-06 | Registrar una venta de cualquier canal | Vendedora | **Must** | M |
| HU-07 | Ver el catálogo disponible | Clienta | **Must** | M |
| HU-08 | Hacer un pedido y subir el comprobante | Clienta | **Must** | L |
| HU-09 | Gestionar el estado de los pedidos | Vendedora | **Must** | M |
| HU-10 | Evitar ventas y pedidos duplicados | Vendedora | **Must** | S |
| HU-11 | Conservar los datos al cerrar la app o sin conexión | Todos | **Must** | S |
| HU-12 | Recibir alertas de stock bajo | Administradora / Encargada | **Must** | S |
| HU-13 | Recibir recomendaciones de reconfección | Administradora | Should | M |
| HU-14 | Consultar al asistente con IA | Personal | **Must** | L |
| HU-15 | Consultar la política de privacidad y proteger los datos | Personal / Clienta | **Must** | S |
| HU-16 | Borrar mi cuenta | Clienta | **Must** | M |
| HU-17 | Ver y corregir mis datos personales | Clienta | Should | S |
| HU-18 | Seguir el estado de mis pedidos | Clienta | **Must** | S |
| HU-19 | Ver lo más vendido y las ventas por canal | Administradora | Should | M |
| HU-20 | Exportar las ventas a Excel | Administradora | Could | S |
| HU-21 | Preguntar al asistente de la clienta *(versión 2.1.0)* | Clienta | **Must (2.1.0)** | L |

**MVP = 15 historias Must (HU-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 14, 15, 16 y 18): 14 días-persona.**
Cálculo: las 9 historias del primer MVP suman 7,5 días-persona (3 M = 3: HU-01, HU-04 y HU-06; 5 S = 2,5: HU-05, HU-10, HU-11, HU-12 y HU-15; 1 L = 2: HU-14) y las 6 nuevas suman 6,5 (HU-02 M = 1, HU-07 M = 1, HU-08 L = 2, HU-09 M = 1, HU-16 M = 1, HU-18 S = 0,5). Total: 7,5 + 6,5 = **14 días-persona**, unos 7 días entre las dos integrantes si programaran a mano. Como el agente escribe el código y el equipo revisa y prueba, el equipo asume el plazo (ver "Cambio de alcance" más abajo).

Quedan como Should, en este orden: HU-17 (corregir mis datos), HU-13 (recomendaciones), HU-03 (gestionar personal) y HU-19; HU-20 es Could.

**La app la usan el personal y las clientas.** Las clientas ven el catálogo con fotos, se registran, piden, suben el comprobante de transferencia y siguen su pedido. Las vendedoras siguen registrando en HU-06 las ventas de la tienda y de las redes, y verifican los pagos de la app en HU-09. Los perfiles del personal se asignan en el panel de Supabase hasta que se construya HU-03.

### Versión 2.1.0: asistente de la clienta (13/12/2026)
En la prueba cerrada con Expo Go, un tester pidió el asistente también para las clientas (hallazgo H7 de `prueba-cerrada-expo-go.md`). El equipo decidió construirlo en la versión 2.1.0 (Avance 3), así que se agrega **HU-21** como **Must de esa versión**. El MVP del Avance 2 sigue siendo de 15 historias.

**Estimación:** HU-21 es L = 2 días-persona: base de datos y Edge Function (1), pantalla y respuestas por reglas del modo demostración (0,5) y pruebas (0,5). La versión 2.1.0 también incluye tres ajustes pequeños de la prueba cerrada, que no son historias nuevas sino mejoras de historias existentes: el botón "Contactar a Marielisa" (H4, S = 0,5), el bloqueo tras 5 contraseñas incorrectas (H2, en HU-01, S = 0,5) y el carrito y el logo en la cabecera del catálogo (H6, en HU-07, S = 0,5). **Total de la versión 2.1.0: 2 + 1,5 = 3,5 días-persona.** Como el agente escribe el código, el trabajo del equipo es revisar, configurar Supabase y probar con Expo Go.

**Por qué Must para 2.1.0:** la clienta hoy pregunta por chat qué tallas hay, cómo pagar o cómo va su pedido; responderle en la app sin esperar al personal apoya la métrica principal (+20 % de ventas digitales). No toca las ventas ni el inventario.

### Cambio de ruta tecnológica (06/12/2026)
El profesor pide que la app se pruebe con **Expo Go**, así que pasa de PWA (Ruta A0) a React Native con Expo SDK 54 (Ruta B). Las historias, sus criterios y las prioridades no cambian; solo se ajustó la redacción de HU-01 C2 y C4 (no hay barra de direcciones y la recuperación usa un código). Ver `decisiones.md` (D54–D66).

### Cambio de alcance (05/12/2026, 12:07)
**Decisión del equipo:** "la compra desde la app es indispensable para Marielisa". Pasan de Should a Must HU-02, HU-07, HU-08, HU-09, HU-16 y HU-18, con fotos de las prendas en el catálogo.

| Historia | Por qué ahora es Must |
|---|---|
| HU-07 Catálogo, HU-08 Pedido con comprobante, HU-09 Estados del pedido | Sin ellas la clienta no puede comprar desde la app. Además son las que mueven la métrica "+20 % de ventas digitales". |
| HU-02 Registro de clienta | El pedido necesita una cuenta para guardar el celular, la dirección y el comprobante de forma privada. |
| HU-18 Seguir mis pedidos | La clienta necesita ver si su pago fue confirmado o rechazado (y el motivo) sin escribir por WhatsApp. |
| HU-16 Borrar mi cuenta | Al existir cuentas de clientas, el método exige la gestión de privacidad del usuario y la Ley de Protección de Datos da derecho a pedir la eliminación. |

**Plazo:** el equipo no indicó una fecha nueva. `SUPUESTO`: esta versión se presenta en la entrega en curso (Avance 2) si el equipo alcanza a revisarla y probarla en un teléfono; si no, el Avance 2 se presenta con la app del personal (ya probada) y las compras de clientas pasan al Avance 3. La estimación de 14 días-persona supone programar a mano; con el agente, el trabajo del equipo es revisar, configurar y probar.

### Cambios de priorización anteriores (revisión del 05/12/2026, 00:17)
La primera versión tenía 16 historias Must, que suman 15 días y no caben en el plazo del Avance 2. Se dejaron como Must solo las historias sin las cuales no se resuelve el problema de inventario y ventas, más las que el método exige en todo MVP (inicio de sesión, flujo principal, persistencia, función inteligente y privacidad).

| Historia | Antes → Ahora | Motivo |
|---|---|---|
| HU-07 Catálogo, HU-08 Pedido con comprobante, HU-09 Estados del pedido | Must → Should | Son el canal "App" para clientas: suman ventas digitales (meta +20 %), pero el problema central se resuelve registrando las ventas de todos los canales en HU-06. Juntas suman 4 días. |
| HU-02 Registro de clienta | Must → Should | Sin catálogo ni pedidos, las clientas todavía no necesitan cuenta. |
| HU-16 Borrar mi cuenta | Must → Should | En el MVP no hay cuentas de clientas. Mientras tanto, la política de privacidad (HU-15) indica cómo pedir el borrado de los datos por WhatsApp o correo, que es lo que exige el método. |
| HU-03 Gestionar al personal | Must → Should | Los 15 perfiles del personal se pueden asignar una sola vez desde el panel de Supabase. La protección para que nadie cambie su propio perfil se mantiene en las reglas de seguridad. |
| HU-13 Recomendaciones de reconfección | Must → Should | La función inteligente del MVP queda cubierta por las alertas (HU-12) y el asistente con IA (HU-14). Además, las recomendaciones necesitan semanas de ventas registradas para ser útiles. |
| HU-10 Evitar duplicados | Se queda en Must | Los registros duplicados son parte del problema del caso, y la historia solo toma medio día. |
| HU-14 Asistente con IA | Se queda en Must | Es la parte de IA real (Gemini) que exige la materia. |
| HU-15 Privacidad | Se queda en Must, ajustada | El método la exige. Se reescribió para el personal y para los datos de clientas que se guardan en las ventas. |

**Won't (fuera de esta versión):** pagos con tarjeta (el único medio es la transferencia), facturación electrónica del SRI, lectura automática de comprobantes con IA, notificaciones push, publicación en Google Play y venta automática desde Instagram o TikTok (esas ventas se registran a mano con HU-06).

---

## 3. Historias

### HU-01 · Iniciar sesión según mi perfil
**Como** usuaria de la app, **quiero** iniciar sesión con mi correo y contraseña **para** ver solo las funciones de mi perfil.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que soy vendedora y mis datos son correctos, **cuando** inicio sesión, **entonces** entro a "Registrar venta" y no veo los menús "Personal" ni "Ajustes de stock".
2. **Dado** que soy clienta, **cuando** inicio sesión, **entonces** entro al catálogo y no puedo abrir ninguna pantalla del personal, ni siquiera abriéndola desde un enlace o escribiendo su dirección.
3. **Dado** que escribo una contraseña incorrecta, **cuando** presiono "Ingresar", **entonces** veo "Correo o contraseña incorrectos" sin que se indique cuál de los dos falló.
4. **Dado** que olvidé mi contraseña, **cuando** presiono "¿Olvidaste tu contraseña?" e ingreso mi correo, **entonces** recibo un código por correo para crear una nueva (en la versión web era un enlace; en Expo Go se usa un código de 6 dígitos, ver D58).

### HU-02 · Registrarme como clienta
**Como** clienta, **quiero** crear una cuenta con pocos datos **para** comprar sin escribir por WhatsApp.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que completo nombre, correo, celular y contraseña y acepto la política de privacidad, **cuando** presiono "Crear cuenta", **entonces** mi cuenta se crea con el perfil clienta y entro al catálogo.
2. **Dado** que dejo vacío el campo "Cédula (opcional, solo si deseas factura a tu nombre)", **cuando** creo la cuenta, **entonces** la cuenta se crea igual.
3. **Dado** que escribo una cédula que no tiene 10 dígitos o cuyo dígito verificador no es válido, **cuando** presiono "Crear cuenta", **entonces** veo "Cédula no válida" junto al campo y la cuenta no se crea.
4. **Dado** que el correo ya está registrado, **cuando** intento crear la cuenta, **entonces** veo "Este correo ya tiene una cuenta. Inicia sesión" y no se crea una cuenta duplicada.
5. **Dado** que no marqué la casilla de la política de privacidad, **cuando** intento crear la cuenta, **entonces** el botón "Crear cuenta" está deshabilitado.

### HU-03 · Gestionar al personal y sus perfiles
**Como** administradora, **quiero** asignar el perfil de cada trabajadora **para** que cada una vea solo lo que necesita.

**Prioridad:** Should   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que una trabajadora ya creó su cuenta, **cuando** le asigno el perfil "Vendedora", **entonces** en su siguiente inicio de sesión ve las funciones de vendedora.
2. **Dado** que desactivo a una trabajadora que ya no trabaja en el taller, **cuando** ella intenta iniciar sesión, **entonces** ve "Tu cuenta está desactivada" y no puede entrar.
3. **Dado** que soy vendedora o clienta, **cuando** intento cambiar mi propio perfil o el de otra persona, **entonces** el cambio se rechaza y el perfil sigue igual.
4. **Dado** que soy la única administradora, **cuando** intento quitarme el perfil de administradora, **entonces** veo "Debe existir al menos una administradora" y el cambio no se aplica.

### HU-04 · Registrar una prenda con sus variantes
**Como** encargada de inventario, **quiero** registrar cada prenda con sus tallas y colores **para** controlar el stock de cada combinación.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que ingreso nombre, categoría, precio, foto y las variantes (por ejemplo, talla S, M y L en color negro y rojo), **cuando** guardo, **entonces** la prenda aparece en el inventario con 6 variantes en 0 unidades.
2. **Dado** que dejo el precio vacío o escribo un precio menor o igual a $0, **cuando** guardo, **entonces** veo "Ingresa un precio mayor a $0" y no se guarda.
3. **Dado** que agrego dos veces la misma combinación de talla y color, **cuando** guardo, **entonces** veo "La variante M / Negro ya existe" y no se duplica.
4. **Dado** que una prenda ya tiene ventas, **cuando** intento eliminarla, **entonces** solo puedo desactivarla (deja de verse en el catálogo) y su historial de ventas se conserva.

### HU-05 · Ingresar y ajustar stock
**Como** encargada de inventario, **quiero** registrar las prendas que salen del taller y corregir diferencias **para** que el stock de la app coincida con el físico.

**Prioridad:** Must   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que la variante "Vestido Amelie M / Negro" tiene 2 unidades, **cuando** registro un ingreso de 5, **entonces** el stock queda en 7 y el movimiento se guarda con fecha, cantidad y mi nombre.
2. **Dado** que en el conteo físico hay 3 unidades y la app dice 4, **cuando** registro un ajuste a 3 con el motivo "Conteo físico", **entonces** el stock queda en 3 y el ajuste aparece en el historial.
3. **Dado** que intento registrar un ajuste sin motivo o un stock negativo, **cuando** guardo, **entonces** veo "Indica un motivo" o "El stock no puede ser negativo" y no se aplica.

### HU-06 · Registrar una venta de cualquier canal
**Como** vendedora, **quiero** registrar en un solo lugar la venta, sea de la tienda, Instagram, WhatsApp, TikTok o la web, **para** que el stock se descuente al instante.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que elijo el canal "Instagram", agrego 1 "Falda short M / Beige" con stock 4 y confirmo el pago por transferencia, **cuando** presiono "Registrar venta", **entonces** la venta se guarda con su canal, el stock queda en 3 y veo el número de venta en menos de 3 segundos.
2. **Dado** que la variante tiene stock 0, **cuando** intento agregarla a la venta, **entonces** aparece como "Agotado" y no se puede seleccionar.
3. **Dado** que quedaba 1 unidad y otra vendedora la vendió un momento antes, **cuando** confirmo mi venta, **entonces** veo "Ya no hay stock de Falda short M / Beige" y mi venta no se registra.
4. **Dado** que no elegí un canal, **cuando** intento registrar la venta, **entonces** veo "Elige el canal de venta" y no se guarda.

### HU-07 · Ver el catálogo disponible
**Como** clienta, **quiero** ver las prendas disponibles y filtrarlas por categoría, talla y color **para** saber qué puedo comprar sin preguntar por chat.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que filtro por "Vestidos" y talla "M", **cuando** veo los resultados, **entonces** solo aparecen vestidos con al menos 1 unidad en talla M, con su precio y foto.
2. **Dado** que una prenda tiene todas sus variantes en 0, **cuando** abro el catálogo, **entonces** la prenda aparece como "Agotada" o no aparece, y no se puede agregar al carrito.
3. **Dado** que ninguna prenda cumple los filtros, **cuando** los aplico, **entonces** veo "No hay prendas con esos filtros" y un botón "Quitar filtros".
4. **Dado** que soy clienta, **cuando** veo una prenda, **entonces** no veo la cantidad exacta de stock, solo "Disponible", "Últimas unidades" (3 o menos) o "Agotado".

### HU-08 · Hacer un pedido y subir el comprobante de transferencia
**Como** clienta, **quiero** pedir prendas y subir el comprobante de mi transferencia **para** comprar sin esperar respuesta por WhatsApp.

**Prioridad:** Must   **Estimación:** L
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que tengo prendas en el carrito, elijo "Envío" o "Retiro en tienda", **cuando** confirmo el pedido, **entonces** veo el número de pedido, el total calculado con los precios del catálogo y los datos para la transferencia. El pedido queda "Pendiente de pago" y las unidades quedan reservadas.
2. **Dado** que tengo un pedido pendiente, **cuando** subo una foto o PDF del comprobante de hasta 5 MB, **entonces** el pedido pasa a "Pago por verificar".
3. **Dado** que el archivo pesa más de 5 MB o no es imagen ni PDF, **cuando** lo subo, **entonces** veo "Sube una imagen o PDF de hasta 5 MB" y el pedido no cambia.
4. **Dado** que elegí "Envío" y no tengo dirección, **cuando** confirmo el pedido, **entonces** veo "Ingresa tu dirección de envío" y el pedido no se crea.
5. **Dado** que pasan 48 horas sin que suba el comprobante, **cuando** se cumple el plazo, **entonces** el pedido pasa a "Cancelado" y las unidades vuelven al stock.
6. **Dado** que tengo prendas en el carrito, **cuando** cierro y vuelvo a abrir la app en el mismo celular, **entonces** el carrito conserva sus prendas.
7. **Dado** que elijo "Envío", **cuando** veo el resumen del pedido, **entonces** el total incluye la tarifa de envío (`SUPUESTO`: $5,00, la cambia la administradora); con "Retiro en tienda" no se cobra envío.

### HU-09 · Gestionar el estado de los pedidos
**Como** vendedora, **quiero** ver los pedidos de las clientas, verificar el comprobante y cambiar su estado **para** despacharlos a tiempo.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que un pedido está en "Pago por verificar", **cuando** reviso el comprobante y presiono "Pago confirmado", **entonces** el pedido pasa a "Pagado" y se cuenta como venta del canal "App".
2. **Dado** que el comprobante no corresponde, **cuando** presiono "Rechazar pago" y escribo el motivo, **entonces** el pedido vuelve a "Pendiente de pago" y la clienta ve el motivo.
3. **Dado** que un pedido está en "Pendiente de pago", **cuando** intento marcarlo como "Enviado", **entonces** la opción no está disponible. El orden obligatorio es Pendiente de pago → Pago por verificar → Pagado → Enviado o Listo para retirar → Entregado.
4. **Dado** que cancelo un pedido no entregado, **cuando** confirmo la cancelación, **entonces** sus unidades vuelven al stock.

### HU-10 · Evitar ventas y pedidos duplicados
**Como** vendedora, **quiero** que la app me avise si una venta parece repetida **para** no registrarla dos veces.

**Prioridad:** Must   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que en los últimos 10 minutos se registró una venta con el mismo canal y las mismas prendas (y el mismo celular, si se ingresó), **cuando** intento registrar otra igual, **entonces** veo "Esta venta parece duplicada de la venta #N" con los botones "Cancelar" y "Registrar de todas formas".
2. **Dado** que presiono "Registrar venta" dos veces seguidas por error, **cuando** se procesa, **entonces** se guarda una sola venta.
3. **Dado** que elijo "Registrar de todas formas", **cuando** se guarda, **entonces** la venta queda marcada como "Confirmada como no duplicada", con mi nombre.

### HU-11 · Conservar los datos al cerrar la app o sin conexión
**Como** usuaria, **quiero** que mis datos sigan ahí al cerrar la app y que la app me avise cuando no hay internet **para** no perder trabajo.

**Prioridad:** Must   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que registré una venta, **cuando** cierro la app y la abro en otro celular con mi cuenta, **entonces** la venta y el stock actualizado aparecen igual.
2. **Dado** que no hay conexión, **cuando** intento registrar una venta o confirmar un pedido, **entonces** veo "Sin conexión. No se guardó; intenta de nuevo" y lo que ya llené en el formulario no se borra.

### HU-12 · Recibir alertas de stock bajo *(función inteligente)*
**Como** administradora o encargada de inventario, **quiero** ver qué variantes están por agotarse **para** reponerlas antes de perder ventas.

**Prioridad:** Must   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que el límite de stock bajo es 3 unidades (`SUPUESTO`, se puede cambiar), **cuando** una variante queda en 3 o menos, **entonces** aparece en "Alertas de stock" con prenda, talla, color y unidades, ordenada de menor a mayor stock.
2. **Dado** que una variante llega a 0 y tuvo ventas en los últimos 30 días, **cuando** abro las alertas, **entonces** aparece primero, marcada como "Agotada".
3. **Dado** que ninguna variante está bajo el límite, **cuando** abro las alertas, **entonces** veo "Todo el stock está sobre el límite".
4. **Dado** que repongo la variante sobre el límite, **cuando** actualizo el stock, **entonces** la alerta desaparece.

### HU-13 · Recibir recomendaciones de reconfección *(función inteligente)*
**Como** administradora, **quiero** que la app me recomiende qué prendas, tallas y colores volver a confeccionar **para** producir lo que realmente se vende.

**Prioridad:** Should   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que hay ventas de los últimos 28 días, **cuando** abro "Recomendaciones", **entonces** veo las variantes cuyo stock alcanza para menos de 14 días según su venta promedio, con la cantidad sugerida para cubrir 30 días y el motivo (por ejemplo, "Se venden 5 por semana y quedan 2").
2. **Dado** que hay menos de 7 días de ventas registradas, **cuando** abro "Recomendaciones", **entonces** veo "Aún no hay suficientes ventas para recomendar; vuelve en unos días" y no se muestran cifras.
3. **Dado** que veo una recomendación, **cuando** presiono "Descartar", **entonces** deja de mostrarse durante 7 días.

### HU-14 · Consultar al asistente con IA *(función inteligente)*
**Como** integrante del personal, **quiero** preguntar en lenguaje natural por el stock y las ventas **para** obtener la respuesta sin revisar tablas.

**Prioridad:** Must   **Estimación:** L
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que hay 4 "Falda short M" en total, **cuando** pregunto "¿Cuántas faldas short quedan en talla M?", **entonces** la respuesta dice 4 unidades, con el detalle por color, y lleva la etiqueta "Generado por IA".
2. **Dado** que hubo ventas esta semana, **cuando** pregunto "¿Cuál fue la prenda más vendida esta semana?", **entonces** la respuesta coincide con el cálculo de la app (prenda y unidades).
3. **Dado** que pregunto algo que no está en los datos (por ejemplo, "¿Cuánto vendió la competencia?"), **cuando** envío la pregunta, **entonces** el asistente responde que no tiene esa información y no inventa cifras.
4. **Dado** que la IA no responde en 15 segundos o hay un error, **cuando** espero la respuesta, **entonces** veo "El asistente no está disponible; respuesta calculada sin IA" y una respuesta por reglas a las preguntas frecuentes (stock por prenda y talla, más vendido).
5. **Dado** que no tengo un perfil del personal, **cuando** intento abrir el asistente, **entonces** no tengo acceso. Además, el asistente nunca recibe nombres, cédulas ni celulares de clientas.
6. **Dado** que hice 30 consultas hoy, **cuando** envío otra, **entonces** veo "Llegaste al límite de consultas de hoy".

### HU-21 · Preguntar al asistente de la clienta *(función inteligente, versión 2.1.0)*
**Como** clienta con cuenta, **quiero** preguntar en lenguaje natural por las prendas, cómo comprar y cómo van mis pedidos **para** resolver mis dudas sin esperar respuesta por chat.

**Prioridad:** Must (versión 2.1.0)   **Estimación:** L
**Pantallas:** P23 Asistente de la clienta (pestaña "Asistente" de la barra de la clienta)
**INVEST:** independiente de HU-14 (otro perfil, otro contexto); negociable en el límite diario y en las preguntas sugeridas; valiosa para la clienta y para la métrica de ventas digitales; estimable (L); pequeña para una versión; verificable con los criterios de abajo.

**Criterios de aceptación**
1. **Dado** que el Date Night Dress está agotado en talla M y disponible en S, **cuando** pregunto "¿Hay Date Night Dress en talla M?", **entonces** la respuesta dice que en M está agotada y que hay S, **sin decir cuántas unidades quedan**, y lleva la etiqueta "Generado por IA".
2. **Dado** que busco ropa, **cuando** pido "¿Qué me recomiendas en talla S?", **entonces** el asistente recomienda solo prendas del catálogo que estén disponibles en S, con su precio.
3. **Dado** que quiero comprar, **cuando** pregunto "¿Cómo pago?" o "¿Puedo retirar en tienda?", **entonces** responde con las reglas de la app: transferencia, subir la foto del comprobante en el pedido, plazo de 48 horas, envío con tarifa fija o retiro en tienda sin costo.
4. **Dado** que tengo el pedido #0015 en "Pago por verificar", **cuando** pregunto "¿Cómo va mi pedido?", **entonces** responde con el número, el estado, las prendas y el total de **mis** pedidos, nunca de otra clienta.
5. **Dado** que pregunto algo que no está en los datos (por ejemplo, el horario de la tienda), **cuando** envío la pregunta, **entonces** responde "No tengo esa información" y muestra el botón "Contactar a Marielisa", que abre el Instagram del negocio. No inventa.
6. **Dado** que no inicié sesión o que soy del personal, **cuando** abro la app, **entonces** no veo la pestaña "Asistente" de la clienta. **Dado** que soy clienta, **cuando** mi teléfono pide el modo del personal o envía datos de stock, **entonces** el servidor decide el modo con mi sesión y responde solo como asistente de la clienta, con su propio contexto.
7. **Dado** que hice 10 preguntas hoy (límite `SUPUESTO`), **cuando** envío otra, **entonces** veo "Llegaste al límite de consultas de hoy".
8. **Dado** que la IA falla, tarda más de 15 segundos o la app está en modo demostración, **cuando** pregunto, **entonces** recibo una respuesta calculada por reglas con la etiqueta "Respuesta calculada sin IA".
9. **Dado** que el asistente usa Gemini, **cuando** se arma el contexto, **entonces** solo contiene el catálogo público con "Disponible" o "Agotada" por talla y color, las reglas de compra y mis pedidos (número, estado, prendas y total); nunca cantidades exactas de stock, ventas del negocio ni datos de otras clientas, y tampoco mi nombre, cédula, correo, celular ni dirección.

### HU-15 · Consultar la política de privacidad y proteger los datos
**Como** persona cuyos datos guarda la app (trabajadora o clienta), **quiero** saber qué datos se guardan y que solo los vea quien los necesita **para** confiar en la app.

**Prioridad:** Must   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que no he iniciado sesión, **cuando** presiono "Política de privacidad" en la pantalla de inicio, **entonces** la veo completa, con qué datos se guardan, para qué, quién los ve, cuánto tiempo se guardan y cómo pedir su borrado (desde "Eliminar mi cuenta" o por WhatsApp o correo).
2. **Dado** que soy trabajadora y entro por primera vez, **cuando** acepto la política, **entonces** se guarda la fecha y la versión aceptada, y sin aceptarla no puedo continuar.
3. **Dado** que una venta tiene el nombre o el celular de una clienta, **cuando** la encargada de inventario abre las ventas, **entonces** no ve esos datos, solo prendas, cantidades, canal y fecha.
4. **Dado** que el nombre y el celular de la clienta son opcionales en la venta, **cuando** la vendedora registra una venta sin ellos, **entonces** la venta se guarda igual.

### HU-16 · Borrar mi cuenta
**Como** clienta, **quiero** borrar mi cuenta desde la app **para** que el negocio deje de guardar mis datos personales.

**Prioridad:** Must   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que no tengo pedidos en curso, **cuando** presiono "Eliminar mi cuenta", escribo ELIMINAR y confirmo, **entonces** se borran mi nombre, cédula, correo, celular, direcciones y comprobantes, se cierra mi sesión y ya no puedo ingresar con ese correo.
2. **Dado** que se borró mi cuenta, **cuando** la administradora revisa las ventas, **entonces** mis compras siguen contando en los totales, pero aparecen como "Clienta eliminada", sin datos personales.
3. **Dado** que tengo un pedido "Pagado" o "Enviado" sin entregar, **cuando** intento borrar mi cuenta, **entonces** veo "Tienes un pedido en curso; podrás eliminar tu cuenta cuando se entregue o cancele" y la cuenta no se borra.
4. **Dado** que no escribí ELIMINAR correctamente, **cuando** presiono "Confirmar", **entonces** el botón sigue deshabilitado.

### HU-17 · Ver y corregir mis datos personales *(Should)*
**Como** clienta, **quiero** ver y editar mis datos **para** mantenerlos correctos.

**Prioridad:** Should   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que abro "Mi perfil", **cuando** cambio mi celular o dirección y guardo, **entonces** los nuevos datos se usan en mis siguientes pedidos.
2. **Dado** que borro mi cédula, **cuando** guardo, **entonces** el campo queda vacío y mi cuenta sigue funcionando.
3. **Dado** que escribo un celular que no tiene 10 dígitos o no empieza con 09, **cuando** guardo, **entonces** veo "Celular no válido" y no se guarda.

### HU-18 · Seguir el estado de mis pedidos
**Como** clienta, **quiero** ver el estado de mis pedidos **para** saber cuándo llegará mi ropa sin preguntar por chat.

**Prioridad:** Must   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que tengo pedidos, **cuando** abro "Mis pedidos", **entonces** veo cada uno con número, fecha, total y estado actual, del más reciente al más antiguo.
2. **Dado** que me rechazaron el pago, **cuando** abro el pedido, **entonces** veo el motivo y el botón "Subir otro comprobante".
3. **Dado** que no tengo pedidos, **cuando** abro "Mis pedidos", **entonces** veo "Aún no tienes pedidos" y un botón "Ver catálogo".

### HU-19 · Ver lo más vendido y las ventas por canal *(Should)*
**Como** administradora, **quiero** ver un resumen de ventas por canal y lo más vendido **para** saber qué canal y qué prendas funcionan mejor.

**Prioridad:** Should   **Estimación:** M
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que elijo "Esta semana", **cuando** abro el panel, **entonces** veo el total vendido por canal y el top 5 de prendas, tallas y colores por unidades vendidas.
2. **Dado** que no hubo ventas en el periodo, **cuando** abro el panel, **entonces** veo "Sin ventas en este periodo" en lugar de gráficos vacíos.

### HU-20 · Exportar las ventas a Excel *(Could)*
**Como** administradora, **quiero** descargar las ventas de un periodo **para** compartirlas con contabilidad.

**Prioridad:** Could   **Estimación:** S
**Pantallas:** se completa en la Etapa 3

**Criterios de aceptación**
1. **Dado** que elijo un rango de fechas, **cuando** presiono "Exportar", **entonces** se descarga un archivo CSV con fecha, canal, prendas, total y número de venta, sin la cédula de las clientas.
2. **Dado** que la fecha final es anterior a la inicial, **cuando** presiono "Exportar", **entonces** veo "Revisa el rango de fechas" y no se descarga nada.

---

## 4. Relación con las métricas del caso
Desde el 05/12/2026 (15:31) la métrica principal del caso es la de ventas; las demás son secundarias.

| Métrica | Historias Must (MVP) | Historias Should que también aportan |
|---|---|---|
| **+20 % de ventas digitales (principal)** | HU-07 (catálogo con fotos y disponibilidad), HU-08 (pedido sin esperar respuesta por chat), HU-09 C1 (el pago confirmado cuenta como venta del canal "App") y HU-21 C1–C3 (la clienta resuelve sus dudas de talla, pago y entrega sin escribir por chat) | HU-19 (reporte por canal para medirlo) |
| −90 % de errores de inventario (secundaria) | HU-04 (variantes), HU-05 (ingresos y ajustes con motivo), HU-06 (descuento automático y bloqueo sin stock), HU-08 C1 y C5 y HU-09 C4 (los pedidos reservan stock y lo devuelven al cancelarse) | — |
| −50 % de tiempo por venta | HU-06 (registro en pocos toques) | — |
| 100 % de las ventas en un solo sistema | HU-06 (los cinco canales en un mismo registro) y HU-09 C1 (los pedidos pagados entran como ventas del canal "App") | HU-19 (reporte por canal para medirlo) |
| Cero pedidos duplicados | HU-10, criterios 1 y 2 (aviso de venta repetida y doble toque) | — |

*Corrección:* en la versión anterior se asociaban a "cero pedidos duplicados" el criterio 4 de HU-02, que trata de cuentas duplicadas, y el criterio 3 de HU-06, que trata de stock agotado. Ninguno evita pedidos duplicados, así que solo queda HU-10. También se quitaron HU-14 de "tiempo por venta" (el asistente responde consultas, no registra ventas) y HU-12 de "errores de inventario" (avisa de stock bajo, pero no corrige diferencias con el conteo físico).

## 5. Supuestos de esta etapa
- `SUPUESTO`: el límite de stock bajo es 3 unidades por variante (lo puede cambiar la administradora).
- `SUPUESTO`: un pedido sin comprobante se cancela a las 48 horas.
- `SUPUESTO`: el asistente permite 30 consultas por persona al día.
- `SUPUESTO`: envío con tarifa fija de $5,00 a todo Ecuador; el retiro en tienda no tiene costo. La administradora puede cambiar la tarifa.
- `SUPUESTO`: los datos para la transferencia (banco, tipo y número de cuenta, titular) son ficticios hasta que la administradora escriba los reales en la app.
- `SUPUESTO`: el plazo de 48 horas para subir el comprobante vuelve a empezar cuando se rechaza un pago.
- `SUPUESTO`: el registro de clientas no pide confirmar el correo, para que entren al catálogo de inmediato (HU-02 C1).
- Las ventas de Instagram, WhatsApp y TikTok las registra la vendedora en la app (HU-06). La conexión automática con esas redes queda fuera del MVP.
