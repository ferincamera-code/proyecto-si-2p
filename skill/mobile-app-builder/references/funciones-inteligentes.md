# Catálogo de funciones inteligentes

Propón 2 o 3 funciones que resuelvan el problema principal del negocio, no las más llamativas. Para cada una indica: qué hace, qué datos necesita, riesgo principal y costo aproximado.

## Por tipo de función

| Función | Qué hace | Datos que necesita | Implementación sugerida | Riesgos |
|---|---|---|---|---|
| Asistente conversacional | Responde preguntas de clientes (horarios, precios, disponibilidad) | Catálogo, preguntas frecuentes | LLM (Claude, Gemini, OpenAI) con el catálogo como contexto, desde una Edge Function | Respuestas inventadas: limitar al catálogo y mostrar "Generado por IA" |
| Recomendaciones | Sugiere productos o servicios | Historial de compras o preferencias | Reglas simples + LLM para explicar, o filtrado por similitud | Pocos datos al inicio (arranque en frío) |
| Clasificación de imágenes | Identifica productos, defectos, plantas, platos | Fotos etiquetadas o modelo preentrenado | API de visión de un LLM o TensorFlow Lite / TF.js en el dispositivo | Fotos de mala calidad, privacidad de imágenes |
| Predicción de demanda | Estima ventas o inventario de los próximos días | Historial de ventas (mín. 2–3 meses) | Promedio móvil o regresión simple; LLM para explicar | Datos escasos, estacionalidad |
| Extracción de datos | Lee facturas, recetas, comprobantes y llena formularios | Fotos de documentos | LLM con visión, salida en JSON validado | Errores de lectura: el usuario confirma antes de guardar |
| Resumen y redacción | Resume reseñas, redacta descripciones o respuestas | Texto del negocio | LLM | Tono incorrecto: el usuario revisa antes de publicar |
| Clasificación de texto | Etiqueta reclamos, prioriza pedidos, detecta sentimiento | Mensajes de clientes | LLM con categorías fijas | Sesgos, categorías ambiguas |

## Ideas por tipo de negocio

- **Restaurante / cafetería:** asistente que toma pedidos, recomendación de platos según preferencias, predicción de insumos.
- **Tienda / minimarket / distribuidora:** predicción de demanda e inventario, recomendaciones, lectura de facturas de proveedores.
- **Servicios con citas (peluquería, consultorio, taller):** asistente de reservas, recordatorios, clasificación de motivo de consulta.
- **Agro y alimentos:** clasificación de imágenes de calidad o plagas, predicción de producción.
- **Educación / unidad universitaria:** asistente de preguntas frecuentes sobre trámites, recomendación de cursos.
- **Turismo:** itinerarios personalizados, traducción de respuestas.

## Reglas de implementación
1. La clave de la API vive solo en el backend (Supabase Edge Function, Vercel Function o API propia).
2. Limita tokens, tiempo de espera (p. ej. 20 s) y número de llamadas por usuario para controlar el costo.
3. Muestra siempre la etiqueta "Generado por IA" y permite al usuario corregir o descartar el resultado.
4. No envíes datos personales a la API si no son necesarios; anonimiza cuando se pueda.
5. Ten un comportamiento de respaldo si la IA falla (mensaje claro, opción manual).
6. Registra el costo estimado por llamada en `docs/decisiones.md`.

## Patrón recomendado: contexto precalculado (agregado en v1.2.0)

Para asistentes que responden sobre los datos del negocio (stock, ventas, más vendidos):

1. **Calcula en código** los agregados que la IA necesitará: inventario por variante, ventas por período y canal, rankings y recomendaciones. Son funciones puras con pruebas automáticas.
2. **Envía al modelo un JSON compacto** con esos datos y la pregunta, con la instrucción de usar *solo* ese contexto y decir cuando no puede responder.
3. **No envíes datos personales** de clientes en el contexto: no los necesita para responder sobre inventario o ventas.
4. **Limita el tamaño** del contexto (p. ej. 60 KB) y el número de consultas por persona al día.
5. **Modo sin IA:** con las mismas funciones puras, responde por reglas las preguntas frecuentes. Sirve para la demostración y como respaldo si la API falla.

Ventajas frente a dejar que el modelo consulte la base de datos con *function calling*: una sola llamada, menos puntos de falla, cifras exactas y menor costo. Conviene cambiar a *function calling* cuando los datos ya no caben en el contexto.

## Notas por proveedor

- **Gemini (Google AI Studio):** tiene nivel gratuito. Usa un alias como `gemini-flash-lite-latest` en una variable de entorno, para no tener que cambiar el código cuando Google retire un modelo. Los modelos recientes ya no usan `temperature`, `top_p` ni `top_k`: no los envíes. Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent` con el encabezado `x-goog-api-key`.
- **Claude (Anthropic) / OpenAI:** de pago desde la primera llamada; fija un tope de gasto en la consola del proveedor.
- Antes de empezar, **verifica los nombres de modelo vigentes** en la documentación oficial: cambian varias veces al año.

## Modo sin IA: preguntas fuera de alcance (agregado en v1.4.0)

Si el asistente tiene un modo por reglas, evalúa **primero** las preguntas fuera de alcance (competencia, datos de clientas) y responde "No tengo esa información". Cada criterio "no inventa cifras" necesita una prueba con una pregunta que se parezca a una permitida (por ejemplo, "¿cuánto vendió la competencia?" frente a "¿cuánto se vendió?").

## Asistente para clientes (agregado en v2.0.0)

Si los clientes finales también tienen un asistente, el **servidor** arma su contexto con la sesión de quien pregunta: catálogo público con disponibilidad ("Disponible"/"Agotada", sin cantidades), reglas de compra y solo sus propios pedidos. El modo (personal o cliente) lo decide el servidor según el perfil, nunca el teléfono. Si no sabe algo, responde "No tengo esa información" y ofrece un botón de contacto con el negocio. Agrega pruebas que verifiquen que el contexto no tiene cantidades ni datos de otros clientes y que un cliente no obtiene el modo del personal.

