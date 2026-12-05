# Changelog — mobile-app-builder

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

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
