---
name: mobile-app-builder
description: Guía al agente por el ciclo completo de una app móvil para cualquier negocio digital (pyme, emprendimiento, unidad universitaria) — descubrimiento, requisitos, diseño, construcción, pruebas y publicación — como PWA instalable o como app Android/iOS con Expo, incluida la publicación en Google Play. Úsalo cuando el usuario quiera crear, planificar, programar, probar o publicar una app móvil o web instalable para un negocio, o pida historias de usuario, prototipos, política de privacidad o ficha de tienda para una app.
license: MIT
metadata:
  version: "2.0.1"
  idioma: es
  autores: "Equipo del proyecto SI 2P 2026"
---

# Mobile App Builder

Este skill convierte una necesidad de negocio en una app móvil publicada. Sirve para **cualquier negocio**: nada de este archivo depende de un caso concreto. Todo lo específico del negocio sale de la entrevista de la Etapa 1 y queda guardado en `docs/` del proyecto del usuario.

## Reglas generales (aplican en todas las etapas)

1. **Trabaja por etapas y en orden.** Al terminar cada etapa, muestra un resumen de lo producido y **pide confirmación** antes de pasar a la siguiente. Si el usuario ya tiene el resultado de una etapa, pídele el archivo y continúa desde ahí.
2. **Pregunta, no inventes.** Si falta un dato del negocio (precios, horarios, público, nombre), pregúntalo. Si el usuario no lo sabe, propón un valor razonable y márcalo como `SUPUESTO` en el documento.
3. **Guarda todo en archivos.** Cada etapa deja sus entregables en `docs/` (ver tabla). Nunca dejes un resultado solo en el chat.
4. **Registra el uso de IA.** Al final de cada etapa añade una entrada a `docs/bitacora-ia.md` usando `assets/plantilla-bitacora-ia.md`: prompt, lo que produjiste, lo que el usuario corrigió y por qué.
5. **Seguridad desde el inicio.** Ninguna clave de API va en el código del cliente. Usa datos ficticios en pruebas. Si la app muestra contenido generado por IA, debe indicarlo visiblemente.
6. **Lenguaje.** Escribe los documentos en el idioma del usuario; el código, sus identificadores y comentarios en inglés salvo que el usuario pida otra cosa.

| Etapa | Entregables en `docs/` |
|---|---|
| 1. Descubrimiento | `caso-negocio.md` |
| 2. Requisitos | `historias-usuario.md` |
| 3. Arquitectura y diseño | `arquitectura.md`, `mapa-pantallas.md`, `prototipo/` |
| 4. Construcción | código en `app/`, `docs/decisiones.md` |
| 5. Pruebas y seguridad | pruebas en `app/`, `docs/plan-pruebas.md`, `docs/revision-seguridad.md` |
| 6. Publicación | `docs/politica-privacidad.md`, `docs/ficha-tienda.md`, `docs/publicacion.md` |

## Elección de ruta tecnológica

Antes de la Etapa 3 decide con el usuario una de estas rutas (detalle en `references/arquitectura-y-stack.md`):

- **Ruta A0 — PWA sin compilación (por defecto si el equipo no usa la terminal):** HTML, CSS y JavaScript con módulos ES, librerías desde un CDN y rutas con `#/`. Se sube tal cual por la web de GitHub y se publica sin instalar nada. Ver "Ruta A0" en `references/arquitectura-y-stack.md`.
- **Ruta A — PWA con React + Vite (si el equipo usa la terminal):** instalable desde el navegador en la pantalla de inicio, desplegada en Cloudflare Pages o Netlify (ver "Elegir el hosting" en `references/publicacion-pwa.md`). Opcionalmente se empaqueta para Google Play como TWA.
- **Ruta B — Nativa con Expo:** React Native + Expo, compilación firmada con EAS Build y envío con EAS Submit. Si la app se prueba con **Expo Go**, usa el SDK de Expo Go que está **hoy** en la App Store y Google Play (no el más reciente) y, si el equipo no usa la terminal, ábrela con **Expo Snack** (ver "Ruta B sin terminal" en `references/arquitectura-y-stack.md`).

En ambas rutas el backend recomendado es **Supabase** (base de datos, inicio de sesión y Edge Functions para llamar a la IA sin exponer claves).

---

## Etapa 1 — Descubrimiento

**Objetivo:** entender el negocio, el problema y el público antes de proponer nada.

1. **Enlaces de referencia (opcional).** En tu primer mensaje pide al usuario uno o más enlaces que muestren cómo es el negocio: sitio web, Instagram, Facebook, TikTok, ficha de Google Maps, catálogo, menú en línea o una app de la competencia que le guste. Aclara que **puede dejarlo en blanco** y continuar.
   - Si los comparte: revísalos con la herramienta de navegación o lectura web disponible y extrae lo útil (productos o servicios, precios, horarios, ubicación, tono de comunicación, colores y logo, preguntas frecuentes de los clientes, reseñas). Muestra un resumen de lo encontrado y pide al usuario que lo confirme o corrija; lo que no confirme queda marcado como `SUPUESTO`.
   - Si un enlace no se puede abrir (privado, requiere inicio de sesión, bloqueado), dilo y pide la información o capturas de pantalla.
   - No copies datos personales de clientes ni reseñas con nombres; resume en términos generales.
   - Registra los enlaces en la sección "Referencias del negocio" de `docs/caso-negocio.md` (o "Sin referencias" si quedó en blanco).
   - Con lo obtenido, no repitas en la entrevista preguntas ya respondidas por los enlaces.
2. **Pregunta cómo trabajará el equipo** (en el mismo primer mensaje o el siguiente): ¿alguien programa?, ¿usan la terminal o solo la web de GitHub?, ¿qué computador tienen? La respuesta decide la ruta tecnológica de la Etapa 3. No asumas conocimientos técnicos: si el usuario no sabe qué es un "stack", explícalo en una frase.
   - **Pregunta qué necesita la clienta o el cliente final para comprar sin escribir por mensaje** (consultar tallas o stock, contactar al negocio, seguir su pedido). Esas necesidades suelen ser las que piden los testers si no están en el MVP.
   - **Pregunta también cómo se debe probar o entregar la app** (lo exige el profesor o el cliente): enlace web, Expo Go, APK, Google Play o App Store, y con qué teléfonos (Android, iPhone). Si no lo saben, márcalo como `SUPUESTO` y pide que lo confirmen antes de la Etapa 3: cambiar de ruta después obliga a rehacer la interfaz.
3. Entrevista al usuario con las preguntas de `references/entrevista-descubrimiento.md`. Haz **máximo 4 preguntas por mensaje** y adapta las siguientes a las respuestas.
4. Identifica: negocio, problema principal, usuario objetivo (y usuarios secundarios), situación actual (cómo lo resuelven hoy), propuesta de valor, modelo de ingresos.
5. Propón **2 o 3 funciones inteligentes** adecuadas al negocio usando `references/funciones-inteligentes.md`, con ventaja, riesgo y costo aproximado de cada una. Deja que el usuario elija.
6. Define **una métrica de éxito medible** (número + plazo, p. ej. "reducir de 20 a 5 min el tiempo de tomar un pedido en 1 mes").
7. Redacta `docs/caso-negocio.md` con `assets/plantilla-caso-negocio.md` (máximo 2 páginas). **Antes de entregarlo, cuenta las palabras** (unas 850 como máximo) y, si generas el PDF, verifica el número de páginas. Si el hosting forma parte de los costos, elígelo según "Elegir el hosting" en `references/publicacion-pwa.md`.

**Criterio de salida:** el usuario confirma que el caso describe su negocio real y la métrica es medible.

## Etapa 2 — Requisitos

**Objetivo:** convertir el caso en un MVP verificable.

1. Lista los tipos de usuario (roles) y sus objetivos.
2. Escribe **mínimo 8 historias de usuario** con el formato y las reglas de `references/historias-usuario.md` (INVEST, criterios de aceptación en formato Dado/Cuando/Entonces, al menos 2 criterios por historia, uno de ellos de caso límite o error).
3. Incluye obligatoriamente historias para: registro/inicio de sesión (si aplica), la función inteligente, la persistencia de datos y la gestión de privacidad del usuario.
4. **Antes de priorizar, pregunta la fecha de entrega y cuántas personas trabajarán.** Prioriza con MoSCoW y marca qué historias forman el **MVP** (las "Must"). **Suma las estimaciones de las historias Must y muestra el cálculo** (p. ej. "9 historias = 7,5 días-persona; con 2 personas ≈ 4 días"). Si no cabe en el plazo, pasa historias a Should y explica por qué antes de entregar.
   - Pregunta también **quién escribirá el código** (el equipo o el agente) y estima aparte el tiempo de revisión y prueba del equipo.
   - **No pases a Should una historia del flujo principal del negocio** (por ejemplo, vender o cobrar) sin confirmarlo con el usuario en una pregunta explícita.
5. Si relacionas historias con las métricas del caso, cita solo criterios cuyo resultado **cambie directamente** el indicador y explica en una frase cómo lo hacen.
6. Guarda en `docs/historias-usuario.md`.

**Criterio de salida:** cada historia tiene criterios verificables y el usuario aprueba el alcance del MVP.

## Etapa 3 — Arquitectura y diseño

**Objetivo:** decidir pantallas, navegación, datos y servicios antes de programar.

1. Elige la ruta tecnológica (A0, A o B) con el usuario.
2. **Mapa de pantallas:** mínimo 4 pantallas, cada una ligada a las historias que cubre. Dibuja la navegación como diagrama Mermaid en `docs/mapa-pantallas.md`.
3. **Prototipo de baja fidelidad:** genera un wireframe por pantalla. Usa `assets/plantilla-wireframe.html` (cajas grises, sin colores de marca) y guárdalos en `docs/prototipo/`. Si el usuario prefiere Figma o papel, indícale qué dibujar.
4. **Modelo de datos:** tablas, campos, tipos, relaciones y quién puede leer/escribir cada tabla (reglas RLS si se usa Supabase). Diagrama ER en Mermaid.
5. **Servicios:** autenticación, almacenamiento, función inteligente (qué API, desde dónde se llama, qué datos se envían), notificaciones si aplica.
6. Documenta todo en `docs/arquitectura.md` siguiendo `references/arquitectura-y-stack.md`.

7. **Revisa la consistencia** entre el prototipo, el mapa de pantallas y la tabla de permisos por perfil: cada elemento que el prototipo muestra a un perfil debe estar permitido para ese perfil.

**Criterio de salida:** cada historia "Must" está cubierta por al menos una pantalla y una entidad de datos, y el prototipo coincide con los permisos por perfil.

## Etapa 4 — Construcción

**Objetivo:** construir el MVP por incrementos pequeños y revisables.

1. Crea el proyecto base:
   - Ruta A0: crea a mano `index.html`, `manifest.webmanifest`, `sw.js`, `css/`, `js/core/` (lógica pura), `js/services/` (datos) y `js/views/` (pantallas), partiendo de `assets/pwa-base/`.
   - Ruta A: ejecuta `scripts/crear_proyecto_pwa.sh <nombre>` o copia `assets/pwa-base/` (manifest, service worker, estructura).
   - Ruta B: `npx create-expo-app@latest app` y configura `app.json` (nombre, `android.package`, `ios.bundleIdentifier`). Si se usará Expo Snack, sigue "Ruta B sin terminal" en `references/arquitectura-y-stack.md` (sin `main` propio ni `index.js`, sin polyfill de URL, fotos con respaldo en una URL pública). Al entregar el código para Snack, incluye `docs/subir-a-snack.md` con la lista de cada archivo y su ruta exacta (por ejemplo `core/reservas.js`), cómo crear carpetas en Snack y qué archivos no se suben.
   - En cualquier ruta, separa desde el inicio la **lógica pura** (`core/`) de la **interfaz de datos** (`services/api.js`): si la ruta cambia, ambas se reutilizan sin cambios.
2. Aplica las convenciones de `references/convenciones-codigo.md` (estructura de carpetas, nombres, manejo de errores, variables de entorno).
3. **Modo demostración:** haz que la app funcione sin backend con datos de ejemplo ficticios guardados en el navegador, detrás de la misma interfaz de servicio que usará la nube. Así la app se puede probar y mostrar desde el primer día, y la conexión real es solo configuración.
4. Desarrolla **un incremento por historia o grupo pequeño de historias**, en este orden: navegación y pantallas vacías → persistencia → inicio de sesión → flujo principal → función inteligente → pulido.
5. Después de cada incremento: ejecuta la app, comprueba los criterios de aceptación de las historias implementadas, haz commit con mensaje claro (`feat: ...`, `fix: ...`) y pide al usuario que lo pruebe.
6. La función inteligente se llama **desde el backend** (Edge Function o API propia), nunca desde el cliente con la clave. Si responde sobre datos del negocio, envíale un **contexto precalculado** (ver `references/funciones-inteligentes.md`) para que no invente cifras. Muestra la etiqueta "Generado por IA" junto a su resultado y maneja errores y tiempos de espera.
7. Registra en `docs/decisiones.md` cada decisión técnica relevante y su motivo.

**Criterio de salida:** todas las historias del MVP funcionan en un teléfono real.

## Etapa 5 — Pruebas y seguridad

**Objetivo:** demostrar que la app funciona y no expone datos.

1. Escribe **mínimo 5 pruebas automatizadas** (Vitest + Testing Library en Ruta A; Jest + React Native Testing Library en Ruta B) que cubran criterios de aceptación concretos. Si no es posible automatizar, redacta y ejecuta un plan manual con `references/pruebas-y-seguridad.md`.
   - Sin dependencias: en la Ruta A0 usa el probador integrado de Node (`node --test`) sobre los módulos de `js/core/`.
2. Si hay base de datos, prueba el esquema y sus reglas de seguridad (RLS) antes de entregarlo al usuario: `bash scripts/probar_sql_local.sh schema.sql pruebas.sql` (PostgreSQL local con `auth` y `storage` simulados). Incluye casos que **deben fallar** (una clienta que intenta ver pedidos ajenos o cambiar su rol).
3. Recorre en un navegador (de preferencia automatizado) cada historia con cada perfil de usuario, en tamaño de teléfono, y revisa la consola sin errores.
4. Ejecuta las pruebas y guarda el resultado en `docs/plan-pruebas.md`.
5. Ejecuta `python3 scripts/revisar_secretos.py app/` y corrige cualquier hallazgo.
6. Recorre la lista de seguridad de `references/pruebas-y-seguridad.md` (claves, permisos, datos personales, RLS, HTTPS, contenido generado por IA) y deja el resultado en `docs/revision-seguridad.md`.
7. Prueba los casos límite: sin conexión, datos vacíos o inválidos, textos largos, rotación, salir y volver.
8. **Prueba por el mismo canal con el que se evaluará la app** (por ejemplo, Expo Go abierto desde Snack) en al menos un Android y un iPhone reales, primero en modo demostración y después conectada al backend. Un recorrido en el navegador no reemplaza esta prueba: fotos, punto de entrada y librerías pueden fallar solo en el teléfono.
9. Revisa los **límites del plan gratuito** de cada servicio que la app usa (correos de inicio de sesión, plantillas, cuotas de IA) y anota en `docs/revision-seguridad.md` lo que no se pueda cumplir en el plan gratuito.

**Criterio de salida:** pruebas en verde, sin secretos en el código, lista de seguridad completa y la app probada en teléfonos reales por el canal de entrega.

## Etapa 6 — Publicación

**Objetivo:** dejar la app disponible para usuarios reales.

1. Redacta la **política de privacidad** con `assets/plantilla-politica-privacidad.md` a partir del modelo de datos real (qué se guarda, para qué, con quién se comparte, cómo pedir borrado). Publícala en una URL pública.
2. Prepara la **ficha** en `docs/ficha-tienda.md`: nombre, descripción corta (≤ 80 caracteres) y larga (≤ 4000), ícono 512×512, gráfico destacado 1024×500, mínimo 2 capturas, clasificación de contenido y sección de seguridad de los datos.
3. Publica según la ruta:
   - Ruta A (PWA): sigue `references/publicacion-pwa.md`. Ejecuta `python3 scripts/verificar_pwa.py <carpeta-build>` antes de desplegar.
   - Ruta A + Google Play (TWA) o Ruta B: sigue `references/checklist-google-play.md` (cuenta, firma, prueba cerrada con 12 testers durante 14 días si la cuenta es personal, acceso a producción).
   - Ruta B **entregada con Expo Go** (por ejemplo, porque lo pide el profesor o el cliente): sigue `references/publicacion-expo-go.md`, que traduce cada paso de Google Play a su equivalente en Expo (cuenta de expo.dev, proyecto guardado en Snack, testers como miembros de la cuenta, versión final como "producción").
4. Guarda en `docs/publicacion.md` enlaces, capturas y fechas de cada paso.
5. Las acciones que requieren la cuenta del usuario (pagos, firma con su cuenta, envío a la tienda) **las hace el usuario**: dale los pasos exactos y espera su confirmación.

6. **Prueba cerrada:** cada hallazgo de los testers se registra como issue con la plantilla `assets/plantilla-issue-defecto.yml` (en `.github/ISSUE_TEMPLATE/`), se decide (corregir o justificar), se corrige en una versión nueva siguiendo las etapas 2 a 5 si es una función nueva, y se cierra el issue con la versión. El tester vuelve a probar y el equipo guarda su confirmación como evidencia.

**Criterio de salida:** app accesible desde una URL pública, desde Google Play o desde Expo Go (prueba cerrada o producción), con política de privacidad publicada y los hallazgos de la prueba cerrada cerrados.

## Recursos del skill

- `references/entrevista-descubrimiento.md` — banco de preguntas por tema.
- `references/funciones-inteligentes.md` — catálogo de funciones de IA por tipo de negocio.
- `references/historias-usuario.md` — formato, reglas INVEST y ejemplos.
- `references/arquitectura-y-stack.md` — rutas A/B, modelo de datos, plantilla de arquitectura.
- `references/convenciones-codigo.md` — estructura y estilo de código.
- `references/pruebas-y-seguridad.md` — plan de pruebas y lista de seguridad.
- `references/publicacion-pwa.md` — requisitos de instalabilidad y despliegue.
- `references/checklist-google-play.md` — lista de verificación de Google Play.
- `references/publicacion-expo-go.md` — equivalencias de Google Play con Expo Go y pasos de la prueba cerrada con Expo.
- `assets/` — plantillas de caso de negocio, bitácora, wireframe, política de privacidad y base PWA.
- `scripts/` — creación del proyecto PWA, detección de secretos, verificación de PWA, prueba local de SQL (`probar_sql_local.sh`) y validación del propio skill.
- `assets/supabase-stub.sql` — simulación mínima de Supabase (auth, storage, roles) para probar esquemas en local.
