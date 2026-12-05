# Caso de negocio — Marielisa App

**Negocio / cliente:** Marielisa Taller de Modas — diseño, confección y venta de ropa femenina. Emprendimiento familiar en Babahoyo, Los Ríos, Ecuador.  
**Contacto en el negocio:** Marielisa (propietaria).  
**Equipo:** Valeska Montecé y Fernanda Inca   **Fecha:** 4 de diciembre de 2026  
**Referencias del negocio:** sitio web marielisaec.com · Instagram @marielisa.ec · ficha de Google Maps (enlace del equipo). Instagram y Google Maps no permitieron lectura automática; su información la aportó el equipo.

## 1. Problema
Marielisa vende por cinco canales: tienda física, Instagram, WhatsApp, TikTok y su página web (con envíos a todo Ecuador y retiro en Babahoyo). Cada venta se anota en un lugar distinto: hojas de Excel, chats de WhatsApp, mensajes de Instagram y registros a mano. Como no hay un inventario único por **prenda, talla y color**, ocurren tres errores repetidos: se venden prendas que ya estaban agotadas, se registran pedidos duplicados y nadie sabe con certeza qué hay disponible. Esto cuesta tiempo al personal, obliga a cancelar o reembolsar ventas y deja sin datos claros para decidir qué volver a confeccionar.

## 2. Usuario objetivo
- **Usuarios principales (personal):** la propietaria (administradora), el personal de ventas y atención al cliente, y el encargado de inventario y pedidos.
- **Usuarias secundarias (clientas):** mujeres adultas habituadas al celular, a las redes sociales y a WhatsApp, que hoy compran por mensajes o en el local.
- Necesitan una app **sencilla e intuitiva**.

## 3. Situación actual y alternativas
Hoy se usan Excel, WhatsApp, Instagram y registros manuales, sin conexión entre sí. La página web tiene carrito propio, pero sus ventas no se cruzan con las del local ni con las de redes sociales. Sistemas de punto de venta comerciales existen, pero son genéricos, tienen costo mensual y no manejan bien la venta por mensajes ni la confección por demanda.

## 4. Propuesta de valor
Para el equipo de Marielisa, que vende por cinco canales y pierde el control del stock, **Marielisa App** es una app instalable en el celular que centraliza en un solo lugar el inventario por talla y color y las ventas de todos los canales. Cada venta descuenta el stock al instante y la IA dice qué prendas reponer. A diferencia de Excel y los chats, evita vender lo que no hay y deja un único registro confiable.

## 5. Solución propuesta (MVP)
1. **Inventario por variante** (prenda × talla × color) con stock en tiempo real.
2. **Registro de ventas de todos los canales** (local, WhatsApp, Instagram, TikTok, web y la propia app), con descuento automático del stock y número de pedido único que evita duplicados.
3. **Catálogo para clientas** con disponibilidad por talla y color, carrito, envío o retiro, y carga del comprobante de pago.
4. **Gestión de pedidos** por estados (pendiente de pago, pagado, en preparación, enviado o listo para retiro, entregado, cancelado).
5. **Perfiles de acceso**: administradora, vendedora, encargada de inventario y clienta.

## 6. Función inteligente
- **Asistente de inventario y ventas:** el personal pregunta en lenguaje natural ("¿Cuántas faldas short quedan en talla M?", "¿Cuál fue la prenda más vendida esta semana?"). El modelo de IA interpreta la pregunta y llama a consultas predefinidas sobre la base de datos, de modo que no inventa cifras: responde con datos reales e indica que la respuesta fue generada por IA.
- **Análisis de demanda:** ranking de prendas, tallas y colores más vendidos; **alertas de stock bajo**, y **recomendación de reconfección** (qué variante confeccionar y cuántas unidades) según las ventas recientes y el stock actual.
- **Riesgos y mitigación:** interpretaciones erróneas de la pregunta (se muestra la consulta usada y se puede repetir); pocas ventas al inicio (las recomendaciones mejoran con el historial); la clave de la API vive solo en el servidor.

## 7. Modelo de ingresos
La app no se cobra a las clientas: genera valor para Marielisa por **más ventas** (catálogo siempre actualizado y compra directa desde el celular), **menos pérdidas** (no vende agotados, no duplica pedidos ni reembolsa) y **ahorro de tiempo** del personal. Costos estimados: hosting (Vercel) y base de datos (Supabase) en sus planes gratuitos, y la API de IA, con un tope de gasto de **USD 10 al mes** (SUPUESTO a validar con la propietaria).

## 8. Métrica de éxito
**Métrica principal:** en 3 meses desde el lanzamiento, el **100 % de las ventas** de todos los canales se registra en la app y las **ventas de prendas agotadas bajan un 90 %** respecto de la línea base. Se mide comparando los pedidos cancelados por falta de stock en el mes previo (registro manual) con los del tercer mes (reporte de la app).

Métricas secundarias:

- Reducir en 50 % el tiempo de registro de una venta (cronometrado antes y después).
- Cero pedidos duplicados por mes.
- Aumentar en 20 % las ventas digitales.

## 9. Supuestos y riesgos
- **SUPUESTOS:** el número exacto de trabajadores y la línea base de errores se confirmarán con la propietaria en la primera semana; tope de gasto de IA de USD 10 al mes; las ventas de Instagram, WhatsApp y TikTok se registrarán manualmente en la app (sin integración automática en el MVP).
- **Datos personales:** se piden solo los necesarios para el envío. La **cédula** es opcional y se pide únicamente si la clienta solicita factura. Los comprobantes se guardan con acceso restringido. Las pruebas usan datos ficticios.
- **Riesgo de adopción:** si el personal no registra todas las ventas, el inventario pierde exactitud. Para evitarlo, la app debe registrar una venta en menos de un minuto.
