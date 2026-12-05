# Bitácora de uso de IA

**Equipo:** Valeska Montecé y Fernanda Inca
**Agente usado:** Claude (Anthropic)   **Skill:** mobile-app-builder v1.0.0 → v1.1.0
**Caso:** Marielisa Taller de Modas

| # | Fecha | Etapa | Prompt (resumen) | Qué produjo el agente | ¿Error del agente? | Qué se corrigió y por qué | Tiempo |
|---|---|---|---|---|---|---|---|
| 1 | 04/12/2026 | Análisis del enunciado | "Vamos a trabajar en mi examen, necesito completar cada paso" + documento del proyecto | Leyó el enunciado, resumió las 5 entregas y separó lo que hace la IA de lo que solo puede hacer el equipo (pagar la cuenta, conseguir testers) | No | — | ~10 min |
| 2 | 04/12/2026 | Elección de stack | Respuestas: "no sé qué es un stack"; "el profe dijo que podemos hacer una app web que funcione desde el home del celular" | Explicó qué es un stack y cambió la propuesta de Expo (app nativa) a PWA + Supabase + Vercel | Parcial | El agente había propuesto Expo por defecto, siguiendo el enunciado. El equipo aportó que el docente acepta una PWA y se cambió la ruta predeterminada. Pendiente confirmar con el docente qué evidencia reemplaza a Google Play | ~5 min |
| 3 | 04/12/2026 | Construcción del skill v1.0.0 | "El skill debe poder crear una app para cualquier negocio, no solo el mío" | `SKILL.md` con 6 etapas genéricas, 8 archivos en `references/`, plantillas en `assets/` y 4 scripts | No | Se revisó que ningún archivo del skill mencionara un negocio concreto | ~30 min |
| 4 | 04/12/2026 | Pruebas del skill | (el agente probó sus propios scripts) | Ejecutó `revisar_secretos.py` con una clave falsa de prueba | **Sí** | El script reportaba la misma clave dos veces (como clave de Anthropic y de OpenAI) porque el patrón de OpenAI también coincidía con `sk-ant-`. Se corrigió la expresión regular y se volvió a probar | ~5 min |
| 5 | 04/12/2026 | Mejora del skill v1.1.0 | "Que una petición del skill sea subir algún link de referencia del negocio; lo pueden dejar en blanco" | Paso opcional de enlaces en la Etapa 1, guía de qué buscar en cada tipo de enlace, campo en la plantilla y entrada en el CHANGELOG | No | Idea del equipo: el skill original no aprovechaba la información pública del negocio | ~10 min |
| 6 | 04/12/2026 | Etapa 1 — Descubrimiento | Respuestas a las 15 preguntas + enlaces de Instagram, web y Google Maps | Revisó la web; no pudo leer Instagram ni Google Maps porque bloquean la lectura automática y lo informó | Limitación | Esa información se tomó de las respuestas del equipo. La web mostró precios de hasta $95 (Martini Set), por encima del rango de $35–90 indicado; el caso usa los datos de la web | ~10 min |
| 7 | 04/12/2026 | Etapa 1 — Caso de negocio | (continuación) | `caso-negocio.md` con propuesta de valor, función inteligente, modelo de ingresos y métrica principal | Revisar | El equipo dio 5 métricas; el agente eligió una principal (100 % de ventas registradas y −90 % de ventas de agotados) y dejó las demás como secundarias. Tope de IA de USD 10 al mes y línea base marcados como SUPUESTO para validar con la propietaria | ~10 min |
| 8 | 04/12/2026 | Etapa 2 — Requisitos | (continuación) | 15 historias de usuario con 2 a 5 criterios Dado/Cuando/Entonces, priorizadas con MoSCoW | Revisar | Se dejaron fuera del MVP (Won't) la pasarela de pago con tarjeta, la integración automática con redes sociales y la facturación SRI, por el plazo de 2 semanas. La cédula pasó a ser **opcional** (solo para factura) para no pedir datos personales innecesarios | ~15 min |
| 9 | 04/12/2026 | Etapa 3 — Diseño | (continuación) | Mapa de 13 pantallas con navegación, modelo de datos, reglas de acceso (RLS), diseño de la función inteligente y prototipo de 11 pantallas | Revisar | Decisión de diseño: el asistente de IA no consulta la base de datos libremente, sino mediante consultas predefinidas, para que no invente cifras | ~20 min |
| 10 | 04/12/2026 | Verificación del uso del skill | "¿Ya hiciste uso del skill o aún no? ¿No debo agregarlo a Claude?" | Aclaró que las filas 6–9 se hicieron **siguiendo los pasos del skill a mano**, en la misma conversación donde se escribió, sin que estuviera instalado. Empaquetó el skill (`mobile-app-builder.skill`) para instalarlo | Sí (de transparencia) | El agente había rotulado los documentos como "generados con el skill" sin aclarar que el skill no estaba instalado. Se agregó esta aclaración y se hicieron las pruebas 11 y 12 con el skill instalado | ~5 min |
| 11 | 04/12/2026 | Prueba 1 — activación | Chat nuevo con el skill instalado como plugin (`evidencia/01`, `02`, `03`) | El agente **cargó `mobile-app-builder` por sí solo**, leyó `references/entrevista-descubrimiento.md` cuando la necesitó, pidió enlaces opcionales e hizo 4 preguntas | Observación | Claude también leyó su memoria de conversaciones anteriores y propuso a Marielisa como negocio. Eso viene de la memoria, no del skill: se revisó que ningún archivo del skill menciona a Marielisa ni la ropa. Hacía falta una prueba con otro negocio | ~5 min |
| 12 | 04/12/2026 | Prueba 2 — skill genérico | "Quiero crear una app para una cafetería pequeña que tiene problemas para manejar los pedidos para llevar" (`evidencia/04`) | El skill se activó, pidió enlaces (incluido un menú en línea) y preguntó por productos de cafetería y fallas en los pedidos para llevar, sin mencionar el caso Marielisa | No | Confirma que el skill funciona para otro negocio aunque Claude tenía el caso anterior en memoria. Pendiente para el Avance 3: prueba de portabilidad con otro equipo | ~5 min |

## Errores y limitaciones del agente analizados

### Error 1: detección duplicada en el script de secretos
- **Qué hizo el agente:** escribió un patrón para claves de OpenAI (`sk-...`) que también capturaba las de Anthropic (`sk-ant-...`).
- **Cómo lo detectamos:** al ejecutar el script sobre una carpeta de prueba con una clave falsa, la misma línea apareció dos veces.
- **Corrección aplicada:** se excluyó `sk-ant-` del patrón de OpenAI.
- **Cambio en el skill:** incluido en la v1.0.0 antes de entregarla.

### Limitación 1: enlaces que no se pueden leer
- **Qué pasó:** Instagram y Google Maps bloquean la lectura automática.
- **Cómo se manejó:** el agente lo informó en vez de inventar el contenido; se usaron las respuestas del equipo.
- **Cambio en el skill:** la Etapa 1 ya indica pedir capturas o la información directamente cuando un enlace no se puede abrir.

### Supuesto inicial corregido: tipo de app
- **Qué pasó:** el agente propuso una app nativa con Expo porque es lo que recomienda el enunciado, sin conocer la indicación del docente.
- **Corrección:** el skill pasó a tener la PWA como ruta predeterminada, sin perder la opción nativa.

### Observación 1: la memoria del asistente influye en la respuesta
- **Qué pasó:** en la prueba 1, Claude usó su memoria de conversaciones anteriores y asumió el negocio de Marielisa.
- **Cómo lo detectamos:** el detalle de la respuesta mostraba "Memoria leída: Proyecto SI 2P" antes de cargar el skill.
- **Qué se hizo:** una segunda prueba con un negocio distinto (cafetería), en la que el skill guió todo hacia el nuevo caso.
- **Lección para el skill:** el skill ya pide confirmar el negocio en lugar de suponerlo (regla "Pregunta, no inventes"), y el agente lo hizo. Para la prueba de portabilidad conviene que el otro equipo use un chat sin memoria.

## Métricas acumuladas (Avance 1)
- Horas invertidas: ~2 h (estimado; el equipo debe ajustarlo)
- Costo de APIs y cuentas: USD 0
- Archivos generados por el agente: skill completo (19 archivos) + 5 documentos y el prototipo en `docs/`
- Pruebas del skill instalado: 2 (activación y negocio distinto), con capturas en `docs/evidencia/`
- Correcciones a mano del equipo: pendiente de registrar tras la revisión final
