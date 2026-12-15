# Changelog — mobile-app-builder

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [2.0.1] — Avance 3: observaciones de la prueba de portabilidad

Prueba de portabilidad del 15/12/2026 con el equipo par (Sebastián Zhindon y Francisco Pazmiño), que usó el skill v2.0.0 con una sola ayuda del equipo autor (el nombre del skill) para crear la app de un **gimnasio** (reserva de clases) y la abrió en Expo Go en un iPhone en unos 25 minutos. A la pregunta de facilidad respondieron «2, no muy difícil» y dijeron que las preguntas ayudaron a entender el negocio. Detalle en `docs/avance3/portabilidad/hoja-observaciones.md`.

### Agregado
- **Etapa 4 y "Ruta B sin terminal" (O2):** al entregar para Snack, el agente incluye `docs/subir-a-snack.md` con cada archivo y su ruta exacta, cómo crear carpetas en Snack, qué no se sube (`*.test.js`) y que el `package.json` de Snack no se reemplaza. El equipo par dijo que "lo confuso pudo ser la subida a Snack" y su primer intento falló porque `reservas.js` no estaba en `core/`.
- `references/convenciones-codigo.md` (O4): nombres de pestañas de una línea en un teléfono angosto ("Mis reservas" se partió en dos líneas).

### Sin cambios en el skill (con motivo)
- **O1, nombre del skill:** el equipo par preguntó cómo se llamaba el skill. Se corrigió en la guía del equipo par (nombre visible y mensaje de ejemplo listo), no en el skill, porque una vez nombrado se activó solo.
- **O3, marcador sin completar:** copiaron "[su negocio]" tal cual; el skill lo detectó y preguntó en vez de inventar, como pide la regla "Pregunta, no inventes". Se reescribió el mensaje de ejemplo de la guía.

 — Avance 3: prueba cerrada, Expo Go como canal de entrega y asistente para clientes

Lecciones de la prueba cerrada de Marielisa App con 3 testers y de la versión 2.1.0 de la app (bitácora, filas 22 a 24; Errores 18 y 19). Versión mayor porque la Etapa 6 cambia: ahora cubre entregar sin tienda (Expo Go) y cerrar la prueba cerrada con issues.

### Agregado
- `references/publicacion-expo-go.md`: equivalencias de cada requisito de Google Play con Expo Go, pasos de la prueba cerrada con testers como miembros de Expo y evidencias para la entrega.
- `assets/plantilla-issue-defecto.yml`: plantilla de GitHub Issues para que los testers reporten defectos con versión, pasos, esperado, obtenido, gravedad del 1 al 4 y evidencia.
- **Etapa 6, paso 6:** cerrar la prueba cerrada: issue por hallazgo, decidir (corregir o justificar), corregir en una versión nueva pasando por las etapas 2 a 5 si es una función nueva, cerrar con la versión y guardar la confirmación del tester.
- **Etapa 1:** preguntar qué necesita el cliente final para comprar sin escribir por mensaje (los testers pidieron contacto y un asistente para clientas).
- `references/arquitectura-y-stack.md`: regla de cuentas de Expo Go para testers (Error 18) y orden de despliegue base → función → app.
- `references/funciones-inteligentes.md`: patrón del asistente para clientes con contexto armado en el servidor y modo decidido por el servidor.

### Cambiado
- **Etapa 6:** la Ruta B entregada con Expo Go remite a `publicacion-expo-go.md`; el criterio de salida acepta Expo Go y exige cerrar los hallazgos de la prueba cerrada.

## [1.4.0] — Avance 2, lecciones de la prueba con Expo Go

Cambios tomados de la bitácora del equipo al construir y probar Marielisa App con Expo Go en un iPhone real (Errores 6 a 17 y mejoras S1 a S4).

### Agregado
- **Etapa 1 (S1):** preguntar cómo exige el profesor o el cliente que se pruebe la app y con qué teléfonos, antes de elegir la ruta (nueva sección 6b en `references/entrevista-descubrimiento.md`).
- **Ruta B (S2, S3):** usar el SDK de Expo Go publicado en las tiendas; nueva sección "Ruta B sin terminal: Expo Go y Expo Snack" en `references/arquitectura-y-stack.md` (subir arrastrando cuando *Import git repository* está deshabilitado, sin `index.js` propio, sin polyfill de URL, respaldo de fotos en una URL pública, cambios en los dos lugares, cuenta de expo.dev en lugar de Google Play).
- **Supabase:** sección sobre las plantillas de correo bloqueadas en el plan gratuito desde el 03/06/2026 y el SMTP propio.
- **Etapa 5:** probar por el canal de entrega en un Android y un iPhone reales, y revisar los límites del plan gratuito de cada servicio; el criterio de salida lo incluye.
- **Etapa 4 (S4):** separar `core/` y `services/api.js` desde el inicio (nueva sección en `references/convenciones-codigo.md`).
- `references/pruebas-y-seguridad.md`: lecciones de los Errores 6, 8, 11 y 12 (pantallas más anchas que el teléfono, pruebas SQL, comprobaciones de stock por variante, cambio de usuaria).
- `references/funciones-inteligentes.md`: en el modo sin IA, evaluar primero las preguntas fuera de alcance (Error 7).

### Cambiado
- **Etapa 2 (Error 9):** preguntar quién escribirá el código y no pasar a Should una historia del flujo principal del negocio sin confirmarlo con el usuario.

### Motivo
- Los problemas solo aparecieron al usar la app en un teléfono real por el canal que pidió el profesor; con estos pasos el agente los anticipa en cualquier negocio.

## [1.3.0] — Avance 1, propuestas del equipo al usar el skill

Cambios que propuso el equipo en la bitácora al usar el skill v1.2.0 en un chat nuevo (etapas 1 a 3 de Marielisa App). Cada uno corrige un error que el agente cometió aun siguiendo el skill.

### Cambiado
- **Hosting (Error 1 de la bitácora):** `references/publicacion-pwa.md` recomendaba Vercel y mencionaba GitHub Pages sin advertir que sus planes gratuitos no permiten uso comercial, lo que contradecía a `arquitectura-y-stack.md`. Ahora hay una sección "Elegir el hosting" que recomienda Cloudflare Pages o Netlify para negocios que venden o reciben pedidos, deja Vercel Hobby y GitHub Pages solo para prototipos y pide verificar los términos vigentes. Se agregaron los pasos de despliegue sin compilación (Ruta A0).
- **Etapa 1 (Error 2):** antes de entregar el caso, el agente cuenta las palabras (unas 850 como máximo) y verifica las páginas del PDF.
- **Etapa 2 (Error 3):** antes de priorizar, el agente pregunta la fecha de entrega y el número de integrantes, suma las estimaciones de las historias Must mostrando el cálculo y recorta el MVP si no cabe en el plazo.
- **Etapa 2 (Error 4):** al relacionar historias con métricas, el agente cita solo criterios que cambian directamente el indicador y explica cómo.
- **Etapa 3:** nuevo paso para revisar que el prototipo coincida con la tabla de permisos por perfil (inconsistencia encontrada en la revisión de la Etapa 3: la pantalla de inicio de la vendedora mostraba un acceso a las alertas que su perfil no tenía).
- La elección de ruta de la Etapa 3 ahora menciona la Ruta A0.

### Motivo
- Los cuatro errores los detectó el equipo al revisar lo que produjo el agente; convertirlos en pasos del skill evita que se repitan con otros negocios.

## [1.2.0] — Avance 2

### Agregado
- **Ruta A0 — PWA sin compilación** (ahora predeterminada si el equipo no usa la terminal): módulos ES, librerías por CDN, rutas con `#/`, subida por la web de GitHub. Documentada en `references/arquitectura-y-stack.md`.
- **Etapa 1:** el agente pregunta cómo trabajará el equipo (si programa, si usa la terminal o solo la web de GitHub) antes de elegir la ruta.
- **Etapa 4:** patrón de **modo demostración** (la app funciona sin backend con datos ficticios, detrás de la misma interfaz de servicio que la nube) y patrón de **contexto precalculado** para la función inteligente.
- **Etapa 5:** prueba local del esquema SQL y de las reglas RLS con `scripts/probar_sql_local.sh` y `assets/supabase-stub.sql`; prueba de flujos en navegador por perfil; `node --test` para pruebas sin dependencias.
- `references/arquitectura-y-stack.md`: opciones de hosting con sus restricciones de uso comercial y una lista de errores comunes con Supabase.
- `references/funciones-inteligentes.md`: patrón de contexto precalculado y notas de Gemini (alias de modelo, parámetros obsoletos).
- `references/pruebas-y-seguridad.md`: herramientas de prueba por ruta y casos de seguridad obligatorios.

### Corregido
- `scripts/revisar_secretos.py` marcaba como secreto un **comentario** que advertía no poner la `service_role` en el cliente (falso positivo). Ahora ignora menciones de `service_role` en comentarios, pero sigue reportando claves reales aunque estén comentadas.

### Motivo
- Al construir la app de Marielisa se vio que el equipo trabaja solo desde la web de GitHub y no conocía el término "stack": una ruta con `npm` y compilación lo habría dejado sin poder ejecutar ni publicar la app. La Ruta A0 se publica sin instalar nada.
- El modo demostración permitió probar y mostrar la app antes de tener Supabase configurado, y cubrir los flujos con pruebas automáticas.
- Las pruebas del SQL en local encontraron problemas antes de entregarlo (borrado de Storage por SQL, verificación de fila con `IS NULL`), así que se convirtieron en un paso del skill.

## [1.1.0] — Avance 1

### Agregado
- Etapa 1, paso 1: el agente pide **enlaces de referencia opcionales** del negocio (web, redes sociales, Google Maps, catálogo, app de la competencia). Si el usuario los comparte, los revisa, resume lo encontrado y pide confirmación; si los deja en blanco, continúa con la entrevista.
- Sección "Enlaces de referencia" en `references/entrevista-descubrimiento.md` con qué buscar en cada tipo de enlace.
- Campo "Referencias del negocio" en `assets/plantilla-caso-negocio.md`.

### Motivo
- Ver cómo es el negocio en la realidad (productos, precios, tono, quejas de clientes) hace el caso de negocio más preciso y acorta la entrevista. Es opcional porque muchos negocios pequeños no tienen presencia en línea.

## [1.0.0] — Avance 1

### Agregado
- `SKILL.md` con encabezado YAML (`name`, `description`) y las 6 etapas: descubrimiento, requisitos, arquitectura y diseño, construcción, pruebas y seguridad, publicación. Cada etapa tiene objetivo, pasos accionables, entregables en `docs/` y criterio de salida.
- Diseño genérico: el skill sirve para cualquier negocio; todo lo específico sale de la entrevista de la Etapa 1.
- Dos rutas tecnológicas: **A — PWA** (React + Vite, instalable desde el navegador, opcionalmente TWA para Google Play) y **B — Expo** (EAS Build/Submit).
- `references/`: banco de preguntas de descubrimiento, catálogo de funciones inteligentes, guía de historias de usuario (INVEST + Dado/Cuando/Entonces), arquitectura y stack, convenciones de código, pruebas y seguridad, publicación PWA y checklist de Google Play.
- `assets/`: plantillas de caso de negocio, bitácora de IA, política de privacidad, wireframe de baja fidelidad y base PWA (manifest, service worker, fragmento de `index.html`, Edge Function para la IA).
- `scripts/`: `crear_proyecto_pwa.sh`, `revisar_secretos.py`, `verificar_pwa.py` y `validar_skill.py`.

### Motivo
- El profesor permite entregar una app web instalable en la pantalla de inicio; por eso la Ruta A (PWA) es la predeterminada, sin perder la opción nativa.
- Las etapas 4–6 ya tienen pasos concretos, pero se refinarán con lo aprendido al construir la app (Avance 2).
