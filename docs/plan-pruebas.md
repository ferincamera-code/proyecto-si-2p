# Plan y resultados de pruebas — Marielisa App (MVP, fase 1)

**Etapa 5 · Pruebas y seguridad** · Equipo: Valeska Montecé y Fernanda Inca · 05/12/2026, **actualizado el 06/12/2026 para la app Expo (Ruta B)** y el 13/12/2026 para la **versión 2.1.0** (sección 0).
**Catálogo de prueba:** las 16 prendas reales de Marielisa con sus fotos (precios, tallas y stock de ejemplo).

**Alcance:** las 15 historias Must (HU-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 14, 15, 16 y 18) en la app React Native con Expo SDK 54, en modo demostración, y el backend de Supabase probado en local. Todos los datos de prueba son ficticios.

## 0. Versión 2.1.0: hallazgos de la prueba cerrada (13/12/2026)

Cambios: asistente de la clienta (HU-21, H7), "Contactar a Marielisa" (H4), bloqueo tras 5 contraseñas incorrectas (H2), logo y carrito en la cabecera del Catálogo (H6) y política 1.1. El resto de la app no cambió; todas las pruebas anteriores se volvieron a ejecutar.

| Tipo de prueba | Archivo | Resultado (13/12/2026) |
|---|---|---|
| `node --test` | `tests/*.test.js` | **108 de 108 pasan** (91 anteriores + 17 nuevas: 9 en `customer-assistant.test.js`, 5 de la Edge Function, 2 del servicio de Supabase y 1 de navegación; se actualizaron la barra de la clienta y la política) |
| SQL con RLS | `supabase/pruebas.sql` | **104 de 104 pasan** (T06 cambia: la clienta obtiene solo el modo de clienta; nuevas T93–T100) |
| `actualizacion-2.1.0.sql` sobre la base anterior | `schema.sql` del Avance 2 + el script dos veces | Sin errores; queda la versión 1.1, el límite 10 y la función sin permiso para visitantes |
| Concurrencia | `supabase/prueba_concurrencia.sh` | **Pasa** |
| Recorrido por perfil (390×844) | `tests-e2e/expo-web/recorrido.py` | **119 de 119 comprobaciones pasan** (18 nuevas); consola sin errores |
| Secretos | `mobile/`, `supabase/`, `web/` | **Sin hallazgos** |

| Historia o hallazgo | Criterio | Pruebas |
|---|---|---|
| HU-21 | C1 Agotada en M, sugiere otra talla, sin cantidades, "Generado por IA" | U (reglas y contexto), U (función: etiqueta y modo), S T95, E |
| | C2 Recomienda solo prendas disponibles en la talla pedida | U |
| | C3 Cómo pagar, envío y retiro con las reglas de la app | U |
| | C4 Responde con **sus** pedidos (número, estado, prendas y total) | U, S T96–T97, E |
| | C5 "No tengo esa información" + "Contactar a Marielisa" | U (reglas y función: `unknown`), E (abre Instagram) |
| | C6 Pestaña solo para clientas; una clienta no obtiene el modo del personal aunque lo pida | U (`routes.test.js`; función: ignora `mode` y el contexto del teléfono; servicio: solo envía la pregunta; demostración: la clienta no usa el asistente del personal), S T06, T98–T100, E |
| | C7 10 preguntas al día por clienta | U (demostración y función: 429 sin llamar a Gemini), S T93, E (contador) |
| | C8 IA caída, más de 15 s o demostración → reglas | U, E |
| | C9 Contexto sin cantidades exactas, ventas ni datos de otras clientas o personales | **U "el contexto de la clienta no tiene cantidades exactas de stock" y "solo lleva los pedidos de la clienta que pregunta"**, S T94–T96 |
| H2 | 5 contraseñas incorrectas → "Demasiados intentos. Espera 1 minuto.", 60 s; sigue al cerrar la app; se reinicia al entrar bien | U, E |
| H4 | "Contactar a Marielisa" abre https://instagram.com/marielisa.ec en Mi cuenta, en el pedido y en el asistente | U (URL), E |
| H6 | Logo "M" y carrito con el número de prendas en la cabecera del Catálogo; lleva al Carrito; la pestaña sigue | E |
| HU-15 | La política 1.1 explica qué recibe Gemini del asistente de la clienta, igual en la web y en la app | U (prueba "política") |

**Prueba manual con Expo Go (pendiente del equipo):**

| ID | Hallazgo | Pasos | Resultado esperado | Obtenido | Estado |
|---|---|---|---|---|---|
| M26 | HU-21 | Como clienta con Supabase y Gemini: "¿Hay Date Night Dress en talla M?", "¿Qué me recomiendas en talla S?", "¿Cómo va mi pedido?" | Respuestas con "Generado por IA", sin cantidades de stock y solo con sus pedidos | | |
| M27 | HU-21 C5 | "¿A qué hora abren?" | "No tengo esa información" y el botón "Contactar a Marielisa" abre Instagram | | |
| M28 | HU-21 C6 | Entrar como vendedora | No aparece la pestaña de la clienta; el asistente del personal sigue igual | | |
| M29 | H2 | Escribir 5 veces una contraseña incorrecta; cerrar y abrir la app; esperar 1 minuto | "Demasiados intentos. Espera 1 minuto."; sigue bloqueado al reabrir; al minuto se puede entrar | | |
| M30 | H6 y H4 | Agregar una prenda y mirar la cabecera del Catálogo; abrir "Contactar a Marielisa" en Mi cuenta y en un pedido | Logo, carrito con el número y apertura de Instagram | | |

## 1. Resumen de resultados (06/12/2026)

| Tipo de prueba | Herramienta | Archivo | Resultado |
|---|---|---|---|
| Lógica pura, modo demostración, servicio de Supabase simulado, navegación por perfil, proyecto Expo y Edge Function con Gemini simulado | `node --test` (Node 22) | `tests/*.test.js` | **91 de 91 pasan**: las 72 de la PWA siguen válidas (la lógica no cambió) y hay 19 nuevas de Expo |
| Esquema SQL y reglas de acceso (RLS), con casos que **deben fallar** | PostgreSQL 16 local + `probar_sql_local.sh` | `supabase/pruebas.sql` | **96 de 96 pasan** (backend sin cambios) |
| Dos vendedoras venden la última unidad al mismo tiempo | PostgreSQL local | `supabase/prueba_concurrencia.sh` | **Pasa**: stock final 0 y 1 sola venta |
| Recorrido por perfil de las 22 pantallas en tamaño de teléfono (390×844), consola sin errores | App Expo compilada para navegador con piezas de reemplazo + Playwright | `tests-e2e/expo-web/recorrido.py` | **101 de 101 comprobaciones pasan**, con una compra completa de una clienta nueva; 31 capturas en `docs/evidencia/etapa5/` |
| Secretos en el código | `revisar_secretos.py` | `mobile/`, `supabase/`, `web/` | **Sin hallazgos** |
| Prueba con **Expo Go** en teléfonos reales (Android y iPhone) | Manual | Sección 4 | **Pendiente del equipo** (criterio de salida de la Etapa 4) |

**Qué cubre cada una.** Las pruebas `node --test` verifican la lógica, las reglas de acceso de cada pantalla (`tests/routes.test.js`) y el proyecto Expo: versiones de SDK 54, que cada foto esté incluida, que la política de la app sea igual a la publicada y que no haya código solo de navegador (`tests/expo-project.test.js`). El recorrido usa la misma app, pero con piezas de reemplazo de React Native (`tests-e2e/expo-web/shims/`), que fallan con dos errores que en un teléfono cierran la app: texto fuera de `<Text>` e imágenes sin tamaño. **No reemplaza Expo Go:** el teclado, los permisos de fotos, el botón atrás real y el aspecto en Android y iPhone se comprueban con la sección 4.

**Cómo ejecutarlas sin terminal:** al subir los cambios a GitHub, la pestaña **Actions** ejecuta "Pruebas de Marielisa App" (`.github/workflows/pruebas.yml`): pruebas de Node, revisión de secretos, pruebas SQL, concurrencia y el recorrido de pantallas, que guarda sus capturas como archivo descargable ("capturas-recorrido").

## 2. Trazabilidad: criterio de aceptación → prueba

Leyenda: **U** = prueba unitaria o de servicio (`tests/`), **S** = prueba SQL (`supabase/pruebas.sql`, número T), **E** = recorrido de la app Expo en un navegador (`tests-e2e/expo-web`), **C** = prueba de concurrencia. Todas pasan. Donde la PWA usaba una dirección `#/`, la app Expo abre la pantalla por su nombre (como lo haría un enlace) y las reglas de acceso la devuelven.

| Historia | Criterio | Pruebas |
|---|---|---|
| HU-01 Iniciar sesión | C1 La vendedora entra a "Registrar venta" y no ve "Personal" ni "Ajustes de stock" | U (permisos por pantalla, `routes.test.js`), E (entra a Nueva venta; Alertas, Movimiento y Nueva prenda la devuelven) |
| | C2 La clienta no abre pantallas del personal, ni desde un enlace | U, S T03, T05, E (Inventario, Ventas, Asistente y Pedidos → vuelve al catálogo) |
| | C3 "Correo o contraseña incorrectos" sin decir cuál falló | U (demostración y Supabase), E |
| | C4 Código por correo para crear una contraseña nueva | U (código correcto e incorrecto, demostración y Supabase), E (código 000000 rechazado; 123456 cambia la contraseña y luego entra con la nueva). El correo real se prueba con Supabase (M15) |
| HU-04 Prenda con variantes | C1 3 tallas × 2 colores = 6 variantes en 0 | U, S T10, E |
| | C2 "Ingresa un precio mayor a $0" | U, S T11, E |
| | C3 "La variante M / Negro ya existe" | U, S T12 (también con minúsculas), E |
| | C4 Con ventas solo se desactiva y se conserva el historial | U, S T13, E (deja de aparecer en Nueva venta) |
| HU-05 Ingresos y ajustes | C1 2 + 5 = 7, con fecha, cantidad y autora | U, S T15a–b, E (historial con "Lucía Torres") |
| | C2 Ajuste a 3 con motivo "Conteo físico" | U, S T14, E |
| | C3 "Indica un motivo" / "El stock no puede ser negativo" | U, S T16–T17, E |
| HU-06 Registrar venta | C1 Venta por Instagram descuenta el stock y muestra el número en < 3 s | U, S T24a–b, E |
| | C2 Variante en 0 aparece "Agotado" y no se puede elegir | S T30, E |
| | C3 La otra vendedora vendió la última unidad → "Ya no hay stock de …" | U (dos celulares en modo demostración), S T36, **C** |
| | C4 "Elige el canal de venta" | U, S T31, E |
| HU-10 Duplicados | C1 "Esta venta parece duplicada de la venta #N" | U, S T26–T27, E (diálogo con Cancelar y Registrar de todas formas) |
| | C2 Doble toque → una sola venta | U, S T25, E (doble clic real en el botón) |
| | C3 "Confirmada como no duplicada" con el nombre | U, S T28a–b, E |
| HU-11 Datos y sin conexión | C1 Los datos siguen al cerrar y abrir | E (recarga). En otro celular: requiere Supabase (sección 4) |
| | C2 "Sin conexión. No se guardó; intenta de nuevo" sin borrar el formulario | U (demostración, Supabase y NetInfo), E (sin conexión simulada en venta y pedido) |
| | Consultar sin internet | E (franja "Sin conexión" y el inventario se sigue viendo) |
| HU-12 Alertas | C1 Variantes en 3 o menos, de menor a mayor | U, E |
| | C2 Agotada con ventas en 30 días aparece primero, marcada | U, E |
| | C3 "Todo el stock está sobre el límite" | U |
| | C4 Al reponer, la alerta desaparece | U |
| HU-14 Asistente | C1 "¿Cuántas faldas short quedan en talla M?" → 4 con detalle por color | U (reglas y Edge Function), E |
| | C2 Lo más vendido coincide con el cálculo de la app | U |
| | C3 No inventa datos (competencia, clientas) | U, E |
| | C4 Error o más de 15 s → "respuesta calculada sin IA" | U (tiempo de espera en el servicio y error en la función), E (modo demostración) |
| | C5 Solo personal; nunca recibe datos de clientas | U (contexto sin nombres ni celulares; 401/403 en la función), S T06 |
| | C6 "Llegaste al límite de consultas de hoy" | U (demostración, servicio y función), S T44a–d, E (contador) |
| HU-02 Registro de clienta | C1 La cuenta se crea como clienta y entra al catálogo | U, S T51, E (vuelve al carrito que tenía) |
| | C2 Sin cédula la cuenta se crea | U, S T52, E |
| | C3 "Cédula no válida" junto al campo | U (dígito verificador), S T53, E |
| | C4 "Este correo ya tiene una cuenta. Inicia sesión" | U (demostración y Supabase), E |
| | C5 Sin aceptar la política, "Crear cuenta" deshabilitado | U, S T54, E |
| HU-07 Catálogo | C1 Vestidos + talla M: solo vestidos con unidades en M, con precio y foto | U, E |
| | C2 Variante agotada: "Agotada"/"Agotado" y no se puede agregar | U, S T60, E |
| | C3 "No hay prendas con esos filtros" + "Quitar filtros" | U, E |
| | C4 Solo "Disponible", "Últimas unidades" o "Agotado", nunca la cantidad | U, S T55 y T58, E |
| HU-08 Pedido y comprobante | C1 Número, total con precios de la base, datos de transferencia, "Pendiente de pago" y unidades reservadas | U, S T61–T62 y T69, E |
| | C2 Comprobante (foto ≤ 5 MB) → "Pago por verificar" | U (también la subida en base64 a Storage), S T65–T67, E |
| | C3 "Sube una imagen o PDF de hasta 5 MB" y el pedido no cambia | U (demostración y Supabase), E (archivo de texto y foto de más de 5 MB) |
| | C4 "Ingresa tu dirección de envío" | U, S T59, E |
| | C5 A las 48 h sin comprobante → "Cancelado" y el stock vuelve | U (reloj simulado), S T86–T87, E |
| | C6 El carrito se conserva al cerrar y abrir la app | E (recarga; el contador del carrito aparece en la barra) |
| | C7 El total incluye el envío; retiro sin costo | U, S T56, T61 y T64, E |
| HU-09 Gestionar pedidos | C1 "Pago confirmado" → "Pagado" y venta del canal App | U, S T79–T80, E |
| | C2 "Rechazar pago" con motivo → "Pendiente de pago" y la clienta ve el motivo | U, S T77–T78, E |
| | C3 Orden obligatorio de estados | U, S T76, T81–T82, E |
| | C4 Cancelar devuelve las unidades | U, S T84–T85, E (el stock del inventario vuelve a 10) |
| HU-16 Borrar mi cuenta | C1 Se borran nombre, cédula, correo, celular, direcciones y comprobantes; ya no puede ingresar | U, S T90, E |
| | C2 Sus compras siguen contando como "Clienta eliminada" | U, S T91, E |
| | C3 Con un pedido pagado o enviado sin entregar no se puede | U, S T88, E |
| | C4 Sin escribir ELIMINAR exacto, el botón sigue deshabilitado | E |
| HU-18 Seguir mis pedidos | C1 Número, fecha, total y estado, del más reciente al más antiguo | U, E |
| | C2 Motivo del rechazo y "Subir otro comprobante" | U, S T78, E |
| | C3 "Aún no tienes pedidos" + "Ver catálogo" | E (cuenta recién creada) |
| HU-15 Privacidad | C1 Política pública con datos, uso, quién los ve, tiempo y borrado | E (`privacidad.html` sin sesión) |
| | C2 Primera vez: aceptar (versión y fecha) o no continuar | U, S T41–T42, E (botón deshabilitado; otra pantalla vuelve a la política) |
| | C3 La encargada no ve nombre ni celular de clientas | U, S T37, E |
| | C4 Venta sin datos de clienta se guarda | U, S T33 |

**Seguridad adicional en SQL de las compras:** una clienta no ve pedidos ni comprobantes ajenos ni puede subir a la carpeta de otra (T65–T66, T70–T72); la encargada no ve pedidos ni revisa pagos (T73–T74); un visitante ve el catálogo pero no puede pedir (T55–T57); nadie registra a mano ventas del canal App (T83); el stock cuadra con el último movimiento después de reservas, cancelaciones y vencimientos (T92).

**Seguridad adicional en SQL:** sin sesión no se lee nada (T08–T09); nadie cambia el stock ni inserta ventas directamente (T07, T18, T35); nadie se sube de perfil (T04, T21); siempre queda una administradora (T40); una cuenta desactivada no ve datos ni vende (T45–T46); el stock cuadra con el último movimiento de cada variante (T47).

## 3. Casos límite revisados

| Caso | Resultado |
|---|---|
| Sin conexión al guardar una venta | Aviso y formulario intacto (E) |
| Conexión perdida con la app abierta | Franja "Sin conexión" y lo cargado se sigue viendo (E) |
| Cambiar de usuaria en el mismo teléfono | No quedan el chat del asistente, el borrador de venta ni los filtros de la anterior (E, Error 12) |
| Botón atrás de Android | Vuelve a la pantalla anterior; en la primera, cierra la app (E simulado y M24) |
| Campos vacíos (precio, motivo, canal, correo) | Mensajes específicos (U, E) |
| Textos largos y caracteres especiales (`<b>…</b>` en el nombre de una prenda) | Se muestran como texto; el título del encabezado se recorta en una línea (E) |
| Celular con formato inválido | "Celular no válido" (U, S) |
| Cantidad mayor al stock en la venta | El botón "+" se bloquea al llegar al stock (E) y el servidor lo rechaza (S T29) |
| Pantallas más anchas que el teléfono | Ninguna en 390 px (E); la app está fijada en vertical (`app.json`) |
| Cerrar y volver a abrir | Datos conservados (E) |
| Sesión vencida | La app vuelve a "Iniciar sesión" con el aviso "Tu sesión terminó" (código en `App.js`; prueba M16 de la sección 4) |
| Contexto del asistente muy grande (900 prendas) | Se recorta a menos de 60 KB (U) |

## 4. Prueba manual con Expo Go en teléfonos reales (iPhone hecho el 06–07/12/2026; Android pendiente)

Hacerla con **al menos un Android y un iPhone**, primero en modo demostración (QR de Expo Snack, ver `configuracion-nube.md`) y repetirla después de conectar Supabase y Gemini. Anotar el resultado obtenido y el estado (✔ / ✘). **07/12/2026:** recorrido completo en un iPhone con Supabase y Gemini (inventario → catálogo → pedido → comprobante → pago confirmado → listo para retirar → entregado, y asistente). Capturas en `docs/evidencia/avance2/` (10 a 16; errores 13 a 16 en 30 a 35). Falta repetir en un Android y probar a la vendedora, el rechazo de comprobantes y el envío.

| ID | Historia | Pasos | Resultado esperado | Obtenido | Estado |
|---|---|---|---|---|---|
| M1 | Expo Go | Instalar Expo Go (App Store / Google Play), escanear el QR de Snack (iPhone: con la cámara; Android: dentro de Expo Go) | La app abre en el catálogo con las fotos y la marca DEMO | iPhone (06/12): abrió tras 4 correcciones de Snack (errores 13 a 16); catálogo con fotos y DEMO | ✔ iPhone · Android pendiente |
| M2 | HU-01 | Iniciar sesión con cada perfil | Vendedora → Nueva venta; administradora y encargada → Inicio; clienta → Catálogo | iPhone con Supabase (07/12): encargada → Inicio, administradora → Inicio, clienta → Catálogo; vendedora sin probar | ✔ parcial |
| M3 | HU-15 | Primer ingreso de cada trabajadora | Pide aceptar la política; en Supabase, `profiles.privacy_accepted_at` queda con la fecha | | |
| M4 | HU-04 | Registrar una prenda con "Tomar foto" (aceptar el permiso de cámara) y otra con "Elegir foto" | La foto se ve en Inventario y en el Catálogo | | |
| M5 | HU-05 | Ingreso de 5 y ajuste por conteo | El stock y el historial cambian | Ingresos de +28 (Date Night S) y +33 (Dolce M); el historial muestra autora y hora | ✔ iPhone |
| M6 | HU-06 | Registrar una venta de cada canal | El stock baja y aparece el número de venta en menos de 3 s | | |
| M7 | HU-06 C3 | Dos celulares: dejar 1 unidad, preparar la venta en ambos y confirmar casi a la vez | El segundo ve "Ya no hay stock de …" | | |
| M8 | HU-10 | Repetir la misma venta antes de 10 minutos; tocar dos veces rápido "Registrar venta" | Aviso de duplicado; una sola venta por doble toque | | |
| M9 | HU-11 | Activar modo avión e intentar registrar una venta; desactivarlo y reintentar | Aviso sin conexión; los datos siguen en el formulario y luego se guarda una vez | | |
| M10 | HU-11 C1 | Registrar una venta en un celular y abrir la app en otro con la misma cuenta | La venta y el stock aparecen igual (solo en modo nube) | | |
| M11 | HU-12 | Bajar una variante a 2 y revisar Alertas; reponerla | Aparece y luego desaparece | | |
| M12 | HU-14 | Preguntar "¿Cuántas faldas short quedan en talla M?" y "¿Cuánto vendió la competencia?" | Respuesta con etiqueta "Generado por IA"; la segunda dice que no tiene esa información | "¿Cuánto se vendió hoy?" → "0 USD… Generado por IA". Con la palabra mal escrita ("stoxk") respondió "No tengo esa información" (no inventa) | ✔ parcial (falta la pregunta de la competencia) |
| M13 | HU-14 C4 | Quitar temporalmente el secreto `GEMINI_API_KEY` y preguntar | "El asistente no está disponible; respuesta calculada sin IA" | | |
| M14 | HU-15 C3 | Abrir Ventas con la encargada | No ve nombres ni celulares | | |
| M15 | HU-01 C4 | "¿Olvidaste tu contraseña?" con un correo real (Supabase, plantilla con `{{ .Token }}`) | Llega un código de 6 dígitos; con él se guarda la contraseña nueva y se entra | No se puede en el plan gratuito de Supabase: las plantillas de correo están bloqueadas desde el 03/06/2026 (Error 17). Probado en modo demostración con `123456` | ✘ limitación conocida |
| M17 | HU-02 | Crear una cuenta de clienta con un correo real, sin cédula | Entra al catálogo de inmediato | Cuenta de clienta "Fer" creada y con acceso inmediato | ✔ iPhone |
| M18 | HU-07 | Abrir el catálogo sin cuenta y filtrar por categoría, talla y color | Se ven fotos, precios y disponibilidad, sin cantidades | Catálogo sin cuenta con fotos, precios y "Disponible"/"Agotada" | ✔ iPhone |
| M19 | HU-08 | Pedir con envío y subir una captura del comprobante desde la galería (aceptar el permiso de fotos) | El pedido pasa a "Pago por verificar" | Pedido #0001 (Date Night S, retiro en tienda) con comprobante desde la galería → "Pago por verificar"; el stock bajó de 28 a 27 | ✔ iPhone (con retiro; envío sin probar) |
| M20 | HU-09 | Con la vendedora: rechazar con motivo; con la clienta: subir otro; confirmar; marcar enviado y entregado | Cada estado se ve en ambos celulares; la venta aparece en el canal App | Administradora vio el comprobante, confirmó el pago, "Listo para retirar" y "Entregado"; la clienta vio cada estado | ✔ parcial (rechazo sin probar) |
| M21 | HU-08 C5 | Dejar un pedido sin comprobante más de 48 horas y abrir el catálogo | El pedido queda "Cancelado" y la prenda vuelve a estar disponible | | |
| M22 | HU-18 C3 | Abrir "Mis pedidos" con una cuenta nueva | "Aún no tienes pedidos" y "Ver catálogo" | | |
| M23 | HU-16 | Eliminar la cuenta de prueba escribiendo ELIMINAR | Se cierra la sesión; en Supabase ya no está en Authentication → Users ni sus comprobantes en Storage | | |
| M24 | Android | En una prenda del inventario, usar el botón o gesto atrás del teléfono; luego escribir en los campos de "Nueva venta" y "Carrito" | Vuelve al inventario; el teclado no tapa el campo en el que se escribe | | |
| M25 | iPhone | Repetir M18 y M19 en un iPhone con Expo Go | Igual que en Android; el permiso de fotos se pide una vez | M18 y M19 en iPhone con Expo Go | ✔ |
| M16 | Sesión vencida | En Supabase → Authentication → Users, cerrar las sesiones de una usuaria (o esperar a que venza) y usar la app | Vuelve a "Iniciar sesión" con el aviso "Tu sesión terminó" | | |

## 5. Errores encontrados por las pruebas y corregidos

Los errores 1 a 11 son de la versión PWA (algunos, como 1–4b, ya no aplican porque esa interfaz se retiró). El 12 es de la app Expo. Los 13 a 17 aparecieron al probar en un iPhone real con Expo Go (06–07/12/2026): ninguno lo detectó el recorrido en el navegador.

| # | Encontrado por | Error | Corrección |
|---|---|---|---|
| 13 | Prueba en iPhone (Snack) | Expo deshabilitó "Import git repository" en Snack y, al arrastrar los archivos, Snack conservó `App.js`, `assets` y `package.json` de ejemplo y renombró los de la app (`App 1.js`, `assets 1`). | Se borran los archivos de ejemplo antes de subir y se pegan `App.js` y `package.json` desde GitHub (guía 2.1). |
| 14 | Prueba en iPhone (Snack) | "No default export of 'index.js' to render": Snack arrancaba desde el `index.js` pensado para `npx expo start`. | Se borró `index.js` y la línea `"main"`; Expo arranca desde `App.js` en los dos casos. |
| 15 | Prueba en iPhone (Snack) | "Unable to resolve module react-native-url-polyfill/auto" y, después, "Invalid supabaseUrl: Provided URL is malformed" al conectar Supabase. | Se quitó el polyfill: Expo SDK 54 ya trae `URL` estándar. |
| 16 | Prueba en iPhone (Snack) | Las fotos incluidas en la app se veían en la vista web de Snack pero en el iPhone salían las iniciales. | Si una foto no carga, la app la toma del repositorio público (`PHOTOS_URL`); con Supabase vienen del bucket público. |
| 17 | Configuración de Supabase | La plantilla de "Reset Password" no se puede editar en el plan gratuito (cambio de Supabase del 03/06/2026), así que no llega el código que pide la app. | Limitación conocida: la administradora cambia la contraseña desde el panel; para producción, SMTP propio (guía 5.3.2). |
| 12 | Recorrido E (Expo) | Al cerrar sesión y entrar con otra usuaria en el mismo teléfono quedaban el filtro de Ventas, el borrador de venta (con el celular de una clienta) y el chat del asistente de la anterior. Se notó porque el conteo de ventas "antes y después de cerrar la app" no coincidía (1 contra 7). La PWA tenía el mismo problema con `sessionStorage`. | "Cerrar sesión", la sesión vencida y "Eliminar mi cuenta" borran esos datos (D59); el recorrido comprueba que la encargada no ve el chat de la vendedora. |
| 1 | Recorrido E | En "Nueva prenda" y "Editar prenda" el selector de foto oculto se salía 15 px de la pantalla; en el teléfono la página se alejaba (zoom) y los toques caían en otro lugar. | El estilo `.visually-hidden` ahora fija la posición; el recorrido revisa en cada captura que ninguna pantalla sea más ancha que el teléfono. |
| 2 | Revisión de anchos | En teléfonos de 320 px se salían la tabla de variantes, el botón del asistente y los botones fijos. | Ajustes para pantallas pequeñas en `styles.css`. |
| 3 | Recorrido E | Los botones fijos ("Registrar venta", "Guardar") tapaban el contenido de abajo. | Fondo degradado en la franja del botón y `scroll-padding` para que el campo enfocado no quede debajo. |
| 4 | Capturas | Una prenda con `<` en el nombre mostraba "B<" como iniciales. | Las iniciales usan solo letras y números. |
| 4b | Revisión de capturas en el visor | La barra inferior se veía en "Iniciar sesión" y en "Aceptar política" aunque estaba marcada como oculta (un estilo `display: grid` anulaba el atributo `hidden`). | Regla global `[hidden] { display: none !important }`; el recorrido comprueba que la barra no aparezca antes de iniciar sesión ni antes de aceptar la política. |
| 5 | Pruebas SQL | En la primera ejecución fallaron 9 pruebas y una tuvo un error de sintaxis. Todas eran errores de las propias pruebas, no del esquema: 6 leían en la misma instrucción lo que la función acababa de escribir (PostgreSQL no lo ve hasta la siguiente instrucción), 2 dejaban activa la sesión de otra usuaria, 1 esperaba un error donde RLS simplemente ignora el cambio y 1 usaba un `WITH … UPDATE` no permitido dentro de una subconsulta. El esquema no tuvo que cambiar. | Se separaron las instrucciones, se limpia la sesión antes de cada cambio "desde el panel" y se verifica el valor después del cambio. |
| 6 | Revisión del agente | El asistente por reglas respondía "¿Cuánto vendió la competencia?" con las ventas del negocio, porque la pregunta contenía "cuánto vendió". | Las preguntas fuera de alcance (competencia, datos de clientas) se revisan primero; prueba U de HU-14 C3. |
| 8 | Recorrido E | En "Crear cuenta", al corregir un dato y volver a enviar, seguía visible el mensaje de error anterior. | El mensaje se limpia en cada envío. |
| 10 | Recorrido E (catálogo real) | La comprobación de HU-09 C4 buscaba "M/Negro:10" y en la versión anterior pasaba por coincidencia (otra prenda tenía M/Negro con 10). Con el catálogo real falló y mostró que la cifra correcta, después de devolver la unidad reservada, es 11. | La comprobación ahora busca la variante exacta del pedido cancelado (Blusa Ópera M/Blanco, de 10 a 11). La app estaba bien; el error era de la prueba. |
| 11 | Recorrido E | La comprobación de "Recuperar contraseña" a veces escribía el correo antes de que cargara la pantalla. | Espera a que aparezca el formulario. |
| 9 | Capturas | Un comprobante PNG con fondo transparente se veía negro al convertirlo a JPEG en el modo demostración. | Se pinta fondo blanco antes de convertir la imagen. |
| 7 | Revisión del agente | El workflow de GitHub buscaba "PASS" solo en la salida normal, pero `psql` escribe los avisos en la salida de errores: el paso habría fallado siempre. | Se agregó `2>&1` y se simuló el paso en local. |
