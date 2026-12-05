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
