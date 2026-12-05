# Caso de negocio — Marielisa App

**Negocio:** Marielisa Taller de Modas. Diseña, confecciona y vende ropa femenina. Tiene tienda física en Babahoyo (Flores entre Malecón y General Barona; lunes a viernes de 09:00 a 19:00 y sábados de 10:00 a 17:00), vende por Instagram, WhatsApp, TikTok y su web, y envía a todo Ecuador. Es un emprendimiento familiar con 15 trabajadoras y trabajadores en confección, ventas, atención y marketing.

**Contacto:** Marielisa, propietaria.   **Equipo:** Valeska Montecé y Fernanda Inca.   **Fecha:** 05/12/2026

**Referencias:** marielisaec.com (revisada) · instagram.com/marielisa.ec · ficha de Google Maps (las dos últimas no se pudieron leer de forma automática).

## 1. Problema
El inventario y las ventas no están en un solo sistema. Cada canal se anota por separado en Excel, en chats o en cuadernos, lo que causa errores de stock, ventas duplicadas y dudas sobre qué prendas quedan. *Ejemplo:* una clienta pide por WhatsApp el último vestido M negro, que ya se vendió en la tienda esa mañana; hay que cancelar el pedido y devolverle el dinero.

## 2. Usuario objetivo
- **Principal:** la propietaria y el personal de ventas e inventario. Son mujeres adultas que usan el celular a diario y necesitan registrar una venta en pocos toques.
- **Secundaria (fase 2):** la clienta, que quiere ver lo disponible y pedir sin esperar respuesta por chat.
- **Perfiles de la app:** administradora, vendedora, encargada de inventario y clienta.

## 3. Situación actual y alternativas
Hoy usan Excel, WhatsApp, Instagram y registros a mano, sin conexión entre ellos. La web no reúne las ventas de los otros canales, y los sistemas comerciales (Shopify POS, Contífico) cobran mensualidad y no registran bien las ventas que llegan por chat.

## 4. Propuesta de valor
Para Marielisa y su equipo, que venden por cinco canales y pierden el control del stock, Marielisa App es una app instalable en el celular que reúne todas las ventas y descuenta el inventario por prenda, talla y color al instante. A diferencia de Excel y WhatsApp, impide vender prendas agotadas y registrar pedidos duplicados.

## 5. Solución propuesta (MVP)
**Fase 1, el MVP, la usa solo el personal.**

1. **Inventario por variante** (talla y color), con ingresos y ajustes de stock con motivo.
2. **Registro rápido de ventas de los cinco canales:** las ventas de la tienda, Instagram, WhatsApp, TikTok y la web se registran en un solo lugar. Cada venta descuenta el stock, se bloquea si no hay unidades y la app avisa si parece duplicada.
3. **Alertas de stock bajo y asistente con IA** (ver punto 6).
4. **Acceso por perfil y privacidad:** cada perfil ve solo lo que necesita y la política de privacidad es pública.

**Fase 2:** catálogo y pedidos de clientas con comprobante de transferencia, gestión de estados del pedido, registro y borrado de cuenta de clientas, recomendaciones de reconfección y gestión del personal desde la app.

## 6. Función inteligente
- **Alertas y recomendaciones:** avisa cuando el stock está bajo (fase 1) y recomienda qué volver a confeccionar según las ventas recientes (fase 2, cuando haya semanas de datos).
- **Asistente de consultas:** responde preguntas como "¿Cuántas faldas short quedan en talla M?" o "¿Cuál fue la prenda más vendida esta semana?".
- **Cómo funciona:** la app calcula las cifras en el código y Gemini solo redacta la respuesta con ese resumen, sin datos de clientas. La llamada se hace desde una función de Supabase, así la clave no queda en el celular.
- **Riesgos y mitigación:** para evitar que la IA invente cifras, todas se calculan antes y la respuesta lleva la etiqueta "Generado por IA". Si la API falla, responde un modo por reglas. Al inicio habrá pocos datos, así que las recomendaciones se presentan como sugerencias.

## 7. Modelo de ingresos
La app no cobra a las clientas: el negocio ahorra pérdidas (ventas canceladas, horas cuadrando el Excel) y vende más. El único medio de pago es la transferencia bancaria, así que la app no procesa tarjetas. **Costos:** Cloudflare Pages (su plan gratuito permite uso comercial), Supabase y Gemini en sus planes gratuitos: $0. **Tope mensual:** $10 (`SUPUESTO`).

## 8. Métrica de éxito
**Principal:** errores de inventario, es decir, diferencias entre el stock de la app y el conteo físico. Hoy son `SUPUESTO` 20 por cada 100 variantes; la meta es bajar 90 % (≤ 2 por cada 100) en 2 meses. Se medirá con un conteo semanal de una muestra de variantes.

**Secundarias:** 100 % de las ventas registradas en la app al primer mes, 50 % menos tiempo por venta, cero pedidos duplicados y +20 % de ventas digitales en 3 meses.

## 9. Supuestos y riesgos
**Supuestos por confirmar:** tallas y colores de cada prenda, valores actuales de las métricas y tope de gasto.

**Riesgos:**

1. **Datos personales protegidos por la Ley Orgánica de Protección de Datos Personales:** se pide la cédula solo para facturar, el acceso depende del perfil (RLS), los comprobantes van a almacenamiento privado y habrá política de privacidad y opción de borrar la cuenta.
2. **Adopción:** si alguien sigue usando Excel, el stock se descuadra; se mitiga con un registro corto y capacitación.
3. **Plazo y planes gratuitos:** MVP pequeño, modo demostración y uso dentro de los límites gratuitos.
