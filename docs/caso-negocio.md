# Caso de negocio — Marielisa App

**Negocio:** Marielisa Taller de Modas. Diseña, confecciona y vende ropa femenina. Tiene tienda física en Babahoyo (Flores entre Malecón y General Barona; lunes a viernes de 09:00 a 19:00 y sábados de 10:00 a 17:00), vende por Instagram, WhatsApp, TikTok y su web, y envía a todo Ecuador. Es un emprendimiento familiar con 15 trabajadoras y trabajadores en confección, ventas, atención y marketing.

**Contacto:** Marielisa, propietaria.   **Equipo:** Valeska Montecé y Fernanda Inca.   **Fecha:** 05/12/2026 (act. 06/12/2026)

**Referencias:** marielisaec.com (revisada) · instagram.com/marielisa.ec · ficha de Google Maps (las dos últimas no se pudieron leer de forma automática).

## 1. Problema
Marielisa pierde ventas: las clientas de las redes esperan respuesta por chat para saber qué hay, y las ventas de cada canal se anotan por separado en Excel, en chats o en cuadernos. Así no se sabe cuánto vende cada canal, hay ventas duplicadas y el stock no cuadra. *Ejemplo:* una clienta pide por WhatsApp el último vestido M negro, que ya se vendió en la tienda esa mañana; hay que cancelar el pedido y devolverle el dinero.

## 2. Usuario objetivo
- **Principal:** la propietaria y las vendedoras, que usan el celular a diario y necesitan registrar una venta en pocos toques, y la clienta, que quiere comprar sin esperar respuesta por chat.
- **Secundaria:** la encargada de inventario.
- **Perfiles de la app:** administradora, vendedora, encargada de inventario y clienta.

## 3. Situación actual y alternativas
Hoy usan Excel, WhatsApp, Instagram y registros a mano, sin conexión entre ellos. Los sistemas comerciales (Shopify POS, Contífico) cobran mensualidad y no registran bien las ventas que llegan por chat.

## 4. Propuesta de valor
Para Marielisa y su equipo, que venden por cinco canales y pierden ventas esperando respuestas por chat, Marielisa App es una app móvil (Android y iPhone) para **vender más**: las clientas compran desde el catálogo con fotos y las vendedoras registran en segundos las ventas de la tienda y de las redes. A diferencia de Excel y WhatsApp, reúne todas las ventas y descuenta el stock al instante, así no se vende lo agotado ni se duplican pedidos.

## 5. Solución propuesta (MVP)
**Fase 1 (MVP), en orden de prioridad:**

1. **Registro rápido de ventas de los cinco canales** en un solo lugar: cada venta descuenta el stock, se bloquea sin unidades y la app avisa si parece duplicada.
2. **Compra desde la app:** la clienta ve el catálogo con fotos, pide con envío o retiro, sube el comprobante de transferencia y sigue su pedido; al verificarse el pago cuenta como venta del canal "App".
3. **Inventario por variante** (talla y color), con ingresos y ajustes de stock con motivo.
4. **Alertas de stock bajo y asistente con IA** (ver punto 6).
5. **Acceso por perfil y privacidad:** cada perfil ve solo lo que necesita, la política es pública y la clienta puede eliminar su cuenta.

**Fase 2:** recomendaciones de reconfección, gestión del personal desde la app y reportes por canal.

## 6. Función inteligente
- **Alertas y recomendaciones:** avisa cuando el stock está bajo (fase 1) y recomienda qué volver a confeccionar según las ventas recientes (fase 2, cuando haya semanas de datos).
- **Asistente de consultas:** responde preguntas como "¿Cuántas faldas short quedan en talla M?" o "¿Cuál fue la prenda más vendida esta semana?".
- **Cómo funciona:** la app calcula las cifras y Gemini solo redacta la respuesta, sin datos de clientas, desde una función de Supabase que guarda la clave.
- **Riesgos y mitigación:** las cifras se calculan antes, la respuesta lleva la etiqueta "Generado por IA" y, si la API falla, responde un modo por reglas.

## 7. Modelo de ingresos
La app no cobra a las clientas: el negocio vende más y ahorra pérdidas (ventas canceladas, horas cuadrando el Excel). El pago es por transferencia; la app no procesa tarjetas. **Costos:** Expo Go y Snack (para probar), Supabase, Gemini y Cloudflare (política) en planes gratuitos: $0; Google Play costaría $25 una vez (fuera del MVP). **Tope mensual:** $10 (`SUPUESTO`).

## 8. Métrica de éxito
**Principal:** **+20 % de ventas digitales en 3 meses**, sumando Instagram, WhatsApp, TikTok, la web y el canal "App". La base es el promedio mensual de los 3 meses anteriores según el Excel (`SUPUESTO` hasta revisarlo) y se medirá cada mes con las ventas por canal registradas en la app.

**Secundarias:** 100 % de las ventas registradas en la app al primer mes (condición para medir la principal), 50 % menos tiempo por venta, cero pedidos duplicados y −90 % de errores de inventario en 2 meses (de `SUPUESTO` 20 a ≤ 2 diferencias por cada 100 variantes, con un conteo semanal de una muestra).

## 9. Supuestos y riesgos
**Supuestos por confirmar:** tallas y colores de cada prenda, ventas digitales actuales y demás valores de las métricas, y tope de gasto.

**Riesgos:**

1. **Datos personales (Ley Orgánica de Protección de Datos Personales):** cédula solo para facturar, acceso por perfil (RLS), comprobantes privados, política de privacidad y borrado de cuenta.
2. **Adopción:** si alguien sigue usando Excel, el stock se descuadra; se mitiga con un registro corto y capacitación.
3. **Plazo y planes gratuitos:** MVP pequeño, modo demostración y uso dentro de los límites gratuitos.
