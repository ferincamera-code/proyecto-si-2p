# Hoja de observaciones · prueba de portabilidad del skill `mobile-app-builder`

**Equipo par:** Sebastián Zhindon y Francisco Pazmiño · **Fecha:** 15/12/2026
**Negocio elegido:** Gimnasio (app "Reserva Gym" para reservar clases) · **Versión del skill:** 2.0.0

La hoja original, llenada por el equipo par, está en `docs/evidencia/avance3/portabilidad/hoja-observaciones-equipo-par.docx`. Las secciones 1 a 3 transcriben sus respuestas; la sección 5 la llenamos nosotras.

## 1. Resultado general

| Pregunta | Respuesta del equipo par |
|---|---|
| ¿Pudieron instalar el skill sin ayuda? | Sí |
| ¿El skill se activó solo al pedir la app? | Sí |
| ¿Hasta qué etapa llegaron? | "Fases completadas hasta su uso en Expo Go" (caso de negocio, historias de usuario, app y plan de pruebas) |
| ¿Obtuvieron una app que se pudiera abrir? ¿Dónde? | Sí, en Expo Go (iPhone) |
| ¿Necesitaron ayuda de nuestro equipo? ¿En qué momento? | "Sí, para que nos indique cómo se llamaba la skill" |
| Tiempo total aproximado (minutos) | Unos 25 minutos |
| Del 1 al 5, ¿qué tan fácil fue usarlo? | "2, no muy difícil" |

## 2. Observaciones

Texto del equipo par: *"Todo bien, sentimos que la skill genera algunas preguntas con la finalidad de poder entender a profundidad el negocio y de esa manera crear la app más parecida a lo que buscamos; no tengo una recomendación clara porque la skill y la app trabajan correctamente. Lo confuso pudo ser la subida a Snack, pero en general todo bien."*

Ordenamos sus comentarios y lo que se vio en las capturas de la prueba:

| # | Etapa | Qué pasó o qué esperaban | Gravedad (1 bajo · 2 medio · 3 alto) | Fuente |
|---|---|---|---|---|
| O1 | Antes de empezar | No sabían cómo se llamaba el skill y lo preguntaron al equipo autor. | 1 | Hoja, punto 1 |
| O2 | 4 (abrir en Snack) | La subida a Snack fue lo confuso: `App.js` importaba `./core/reservas`, pero subieron `reservas.js` fuera de la carpeta `core` y Snack mostró "Unable to resolve module 'core/reservas.js'". También dudaron si subir `package.json` y `reservas.test.js`. | 2 | Hoja, punto 2, y captura `05` |
| O3 | 1 | Copiaron el mensaje de ejemplo con "[su negocio]" sin completar. El skill lo detectó y preguntó qué negocio era, sin inventarlo. | 1 (positiva) | Captura `01` |
| O4 | 4 (diseño) | En la barra inferior, "Mis reservas" se parte en dos líneas en el iPhone. | 1 | Capturas `07` y `08` |

## 3. Lo que más les sirvió

"Las preguntas están bien formuladas para entender el fin del negocio."

## 4. Capturas

En `docs/evidencia/avance3/portabilidad/`:
- `01-primera-pregunta-del-agente.png`: el skill se activa, lee `SKILL.md` y hace las preguntas de la Etapa 1.
- `02-preguntas-de-la-etapa-1.png` y `03-caso-de-negocio-y-paso-a-etapa-2.png`: preguntas adaptadas al gimnasio y entrega de `caso-negocio.md` y la bitácora.
- `04-entregables-de-la-app.png`: ZIP de la app, `App.js`, historias de usuario y plan de pruebas.
- `05-error-en-snack-carpeta-core.png`: el error de O2.
- `06-app-inicio.png`, `07-app-clases.png` y `08-app-info.png`: la app abierta en Expo Go.

## 5. Respuesta de nuestro equipo

Conclusión del equipo: *"El skill trabaja bien. Ya lo vimos con nuestra app de Marielisa y cómo se adapta al estilo del negocio, y ahora con esta que, por más que sea básica porque era una marca inventada, logró cumplir con lo que se pidió."* Aun así, convertimos las observaciones en estos cambios:

| Observación | Decisión (cambiar / no cambiar y por qué) | Cambio | Versión |
|---|---|---|---|
| O1 | **Cambiar la guía, no el skill.** Una vez nombrado, el skill se activó solo; el problema estaba en nuestra guía, que no destacaba el nombre. | `guia-equipo-par.md`: nombre del skill en negrita y mensaje de ejemplo listo para copiar. | Guía 15/12/2026 |
| O2 | **Cambiar.** Es la única parte en que el equipo par se trabó, y le pasaría a cualquier equipo que use Snack. | `SKILL.md` (Etapa 4) y `references/arquitectura-y-stack.md`: el agente entrega `docs/subir-a-snack.md` con cada archivo y su ruta exacta, cómo crear carpetas en Snack, qué no se sube y que `package.json` no se reemplaza. También se agregó a la guía. | Skill 2.0.1 |
| O3 | **No cambiar el skill.** Se comportó como debía (regla "Pregunta, no inventes"). El marcador venía de nuestra guía. | `guia-equipo-par.md`: el ejemplo ya trae un negocio escrito. | Guía 15/12/2026 |
| O4 | **Cambiar.** Es un detalle menor, pero se repite en cualquier app con barra de pestañas. | `references/convenciones-codigo.md`: nombres de pestañas de una línea, revisados en el teléfono real. | Skill 2.0.1 |
