# Ficha del proyecto en Expo · Marielisa App

**Avance 3 · 13/12/2026 · versión 2.1.0.** Por indicación del profesor, todo lo que el enunciado pide sobre Google Play se basa en **Expo Go y sus procesos**. Esta ficha reemplaza la "ficha de la tienda" de Google Play.

## 1. Equivalencias con Google Play

| Google Play (enunciado) | Expo Go (lo que se hizo) |
|---|---|
| Cuenta de desarrollador (USD 25) | Cuenta gratuita de **expo.dev**: `ferincamera` |
| Compilación firmada `.aab` | Proyecto en **Expo Snack** con Expo SDK 54, guardado en la cuenta `ferincamera`; el mismo código en GitHub (`mobile/`) con su release |
| Ficha de la tienda | Esta ficha: nombre, descripciones, ícono, capturas y política |
| Prueba cerrada + enlace de inscripción | Testers del curso invitados como **miembros** de la cuenta de Expo + formulario https://forms.gle/7UPAPuZ2jJ2NuZYa8 (`docs/prueba-cerrada-expo-go.md`) |
| Captura de Play Console con los testers | Página **Members** de expo.dev y respuestas del formulario (`docs/evidencia/avance2/testers/`) |
| Envío a producción | **Versión final 2.1.0** publicada en el Snack (el mismo enlace que usan los testers) con las correcciones de la prueba cerrada, y release `avance-3` en GitHub |
| Clasificación de contenido (IARC) y Data safety | Expo Go no los pide, pero se completan igual (secciones 5 y 6) para cumplir la ficha y poder publicar después |

## 2. Datos del proyecto

| Campo | Valor |
|---|---|
| Nombre | Marielisa · Taller de Modas |
| Proyecto en Expo | https://snack.expo.dev/@ferincamera/marielisa-app |
| Cuenta de Expo | `ferincamera` |
| Plataforma | Expo SDK 54 · Expo Go en iPhone y Android |
| Versión | 2.1.0 (13/12/2026) |
| Identificador | `ec.marielisa.app` (en `mobile/app.json`) |
| Categoría | Compras · moda |
| Sitio del negocio | https://marielisaec.com · Instagram @marielisa.ec |
| Política de privacidad | https://proyecto-si-2p.ferincamera.workers.dev/privacidad.html (versión 1.1) |
| Código | https://github.com/ferincamera-code/proyecto-si-2p (carpeta `mobile/`) |
| Costo | USD 0 (Expo, Supabase, Gemini, Cloudflare y GitHub en planes gratuitos) |

## 3. Descripciones

**Corta (77 caracteres):**
> Compra la ropa de Marielisa desde tu celular y retírala en tienda o recíbela.

**Larga:**
> **Marielisa Taller de Modas, ahora en tu celular.**
>
> Mira el catálogo de vestidos, blusas, conjuntos y pantalones de Marielisa con sus fotos reales, elige tu talla y color, y haz tu pedido sin escribir por mensaje para preguntar si hay stock.
>
> • Catálogo con fotos, precios y disponibilidad por talla y color, con filtros y búsqueda.
> • Carrito siempre a mano, arriba a la derecha.
> • Pedido con retiro en la tienda de Babahoyo o envío a tu dirección; pago por transferencia subiendo la foto del comprobante.
> • "Mis pedidos" con el estado de cada compra.
> • **Asistente de compras** con inteligencia artificial: pregúntale qué hay en tu talla, cómo pagar o cómo va tu pedido (respuestas marcadas "Generado por IA"; nunca ve datos de otras clientas).
> • Botón **"Contactar a Marielisa"** para envíos, cambios o cualquier problema.
>
> Para el equipo de Marielisa, la misma app registra ventas, lleva el inventario por talla y color con avisos de stock bajo, verifica pagos y tiene un asistente que responde sobre ventas y stock.

## 4. Imágenes

| Recurso | Archivo |
|---|---|
| Ícono (el de `mobile/assets/icon.png`, cuadrado de 512 × 512) | `icono-512.png` |
| Gráfico destacado 1024 × 500 (color de la marca y 3 prendas autorizadas por Marielisa) | `grafico-destacado-1024x500.png` |
| Catálogo con logo y carrito (v2.1.0) | `captura-1-catalogo.png` |
| Asistente de la clienta con "Generado por IA" (v2.1.0) | `captura-2-asistente-clienta.png` |
| Pedido de una clienta | `captura-3-pedido.png` |
| Inventario del personal | `captura-4-inventario.png` |

Capturas tomadas en un iPhone con Expo Go, con datos de prueba. Muestran el botón azul de herramientas de Expo Go, que es parte de Expo Go y no de la app.

## 5. Clasificación de contenido (cuestionario IARC)

| Pregunta | Respuesta | Motivo |
|---|---|---|
| Categoría | Compras | Catálogo y compra de ropa |
| Violencia, sangre o miedo | No | |
| Contenido sexual o desnudos | No | Fotos de moda con prendas completas |
| Lenguaje ofensivo | No | |
| Drogas, alcohol o tabaco | No | |
| Apuestas | No | |
| ¿Las personas usuarias se comunican o comparten contenido entre sí? | No | Las clientas no ven nada de otras clientas; el comprobante solo lo ve el personal |
| ¿Comparte la ubicación? | No | La dirección de envío la escribe la clienta; no usa GPS |
| ¿Vende productos digitales? | No | Vende ropa y no cobra dentro de la app |
| ¿Genera contenido con IA? | Sí | Asistentes con Gemini; cada respuesta lleva la etiqueta "Generado por IA" |

**Resultado esperado:** apta para todas las edades (PEGI 3 / ESRB Everyone). **Público objetivo:** 18 años o más, porque la app vende y pide datos para facturar. Sin anuncios.

## 6. Seguridad de los datos (Data safety)

| Pregunta | Respuesta |
|---|---|
| ¿Recopila datos de usuarios? | Sí |
| ¿Se cifran en tránsito? | Sí (HTTPS con Supabase) |
| ¿Se pueden borrar? | Sí: Cuenta → Eliminar mi cuenta, o por mensaje a @marielisa.ec |
| ¿Se comparten con terceros? | No. Supabase y Google (Gemini) procesan datos por cuenta del negocio. Gemini solo recibe cifras de stock y ventas (personal) o el catálogo público y los pedidos de la propia clienta (asistente de la clienta) |

| Tipo de dato | Dato concreto | ¿Obligatorio? | Para qué |
|---|---|---|---|
| Información personal → Nombre | Nombre de la clienta y del personal | Sí | Funcionalidad, cuenta |
| Información personal → Correo | Correo de inicio de sesión | Sí | Cuenta |
| Información personal → Teléfono | Celular de la clienta | Sí, para pedidos | Contactar sobre la compra |
| Información personal → Dirección | Dirección de envío | Solo si elige envío | Entrega |
| Información personal → Otra | Cédula | Opcional | Facturar a su nombre |
| Información financiera → Historial de compras | Pedidos y ventas | Sí | Funcionalidad |
| Fotos → Fotos | Foto del comprobante de transferencia | Sí, para pagar | Verificar el pago |
| Actividad en la app → Otras acciones | Preguntas al asistente (solo el conteo diario, no el texto) | Sí, si lo usa | Límite diario de consultas |

**No recopila:** ubicación, contactos, datos de tarjetas, mensajes, salud, identificadores de publicidad. Sin analítica ni anuncios. Seguridad adicional: permisos por perfil en la base de datos (RLS), comprobantes privados y bloqueo de 1 minuto tras 5 contraseñas incorrectas.

## 7. Pendientes

- Precios, tallas y stock reales confirmados por Marielisa (hoy son de prueba).
- Para publicar en una tienda más adelante: EAS Build (compilación firmada) y la cuenta de Google Play (USD 25) o Apple (USD 99 al año).
