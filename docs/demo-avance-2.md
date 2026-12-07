# Guion de la demo del Avance 2 (5 minutos, en un teléfono real)

**Marielisa App** · Expo Go (SDK 54) conectada a Supabase y Gemini · Equipo: Valeska Montecé y Fernanda Inca

## Antes de empezar (no cuenta en los 5 minutos)
- Teléfono con batería, wifi y **Expo Go** abierto en `https://snack.expo.dev/@ferincamera/marielisa-app`. Ábranla una vez antes para que no tenga que descargarla en vivo.
- Pantalla del teléfono proyectada (AirPlay, cable o cámara del celular apuntando a la pantalla).
- En el inventario, al menos 2 prendas con stock en una talla.
- A mano: correo y contraseña de la administradora, de la encargada y de una clienta de prueba, y una captura cualquiera para usarla como comprobante.
- Si falla internet: cambiar a `DEMO: true` en `src/config.js` de Snack (**Save**) y hacer la misma demo en modo demostración.

## Guion

| Tiempo | Quién | Qué se muestra | Qué se dice |
|---|---|---|---|
| 0:00–0:30 | Integrante 1 | Pantalla de inicio de la app | "Marielisa Taller de Modas vende ropa en tienda, redes y ahora en esta app. El problema era que no había un inventario central: se vendía lo que ya no había. La app se construyó con el skill `mobile-app-builder`, que también es parte del proyecto." |
| 0:30–1:15 | Integrante 1 | **Clienta sin cuenta:** catálogo con las fotos reales, filtros por categoría, talla y color; "Disponible" y "Agotada" | "La prioridad del negocio es vender. Cualquiera ve el catálogo, pero no las cantidades exactas." |
| 1:15–2:15 | Integrante 1 | Abrir una prenda → talla → **Agregar al carrito** → **Ingresar** (clienta) → confirmar pedido con retiro en tienda → **Subir comprobante** | "Al pedir, la prenda queda apartada: nadie más puede vender esa unidad. El pago es por transferencia y la clienta sube la captura." |
| 2:15–3:00 | Integrante 2 | **Salir** → entrar como **administradora** → **Ventas → Pedidos de la app → Por verificar** → abrir el pedido → ver comprobante → **Pago confirmado** → **Listo para retirar** | "El comprobante está en un almacenamiento privado: solo el personal y la clienta lo ven." |
| 3:00–3:45 | Integrante 2 | **Inventario** → la talla vendida bajó una unidad; **Inicio** de la encargada con el aviso de stock bajo y los movimientos con autora y hora | "Cada cambio de stock queda registrado con quién lo hizo. Si dos vendedoras venden la última unidad a la vez, la base solo acepta una: lo probamos automáticamente." |
| 3:45–4:30 | Integrante 2 | **Asistente** → "¿Cuánto se vendió hoy?" y "¿Qué se agotó?" → etiqueta **Generado por IA** | "Gemini no ve datos de clientas: la app calcula las cifras y la IA solo redacta. La clave de Gemini está en el servidor, nunca en la app." |
| 4:30–5:00 | Integrante 1 | **Cuenta → Política de privacidad** → "Abrir la versión publicada"; pestaña **Actions** de GitHub en verde (en el computador) | "La política está publicada en Cloudflare. Tenemos 91 pruebas automáticas, 96 pruebas de seguridad de la base y el recorrido de las 22 pantallas en cada cambio. El skill quedó en la versión 1.4.0 con lo que aprendimos al probar en el iPhone." |

## Si preguntan
- **¿Por qué Expo Go y no Google Play?** Por indicación del profesor; publicar en Google Play costaría $25 y una prueba cerrada de 14 días (fuera del MVP).
- **¿Qué pasa si olvidan la contraseña?** En el plan gratuito de Supabase no se pueden editar los correos desde junio de 2026; la administradora la cambia desde el panel. En el modo demostración se ve el flujo completo con código.
- **¿Funciona en Android?** Sí, con Expo Go de Google Play; la prueba completa se hizo en iPhone y la de Android está en el plan de pruebas.
- **¿Qué hizo la IA y qué hizo el equipo?** Ver `docs/bitacora-ia.md`: prompts, resultados y 17 errores del agente con su corrección.
