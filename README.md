# Proyecto SI 2P 2026 — Skill `mobile-app-builder` y Marielisa App

Proyecto integrador de Sistemas Inteligentes de Negocios Digitales.
Equipo: Valeska Montecé y Fernanda Inca.

```
.
├── skill/mobile-app-builder/   # El skill (Producto 1), versión 1.3.0
├── app/                        # Marielisa App (Producto 2): PWA para el personal y las clientas (Cloudflare Pages)
│   ├── js/core/                # lógica pura (stock, ventas, pedidos, alertas, asistente por reglas, permisos)
│   ├── js/services/            # datos: local.js (modo demostración) y cloud.js (Supabase)
│   ├── js/views/               # una pantalla por archivo (P1–P22)
│   └── tests/                  # 72 pruebas automáticas (node --test)
├── supabase/                   # schema.sql, 96 pruebas SQL de RLS, borrar_todo.sql y Edge Function "assistant" (Gemini)
├── tests-e2e/                  # recorrido por perfil con Playwright (computador con Python)
├── .github/workflows/          # ejecuta las pruebas en GitHub Actions, sin terminal
└── docs/                       # Evidencia del uso del skill con Marielisa Taller de Modas
    ├── caso-negocio.md / .pdf  # Etapa 1
    ├── historias-usuario.md    # Etapa 2 (20 historias, 15 en el MVP, con compras de clientas)
    ├── mapa-pantallas.md       # Etapa 3
    ├── arquitectura.md         # Etapa 3
    ├── prototipo/              # Etapa 3: index.html (abrir en el navegador) e imágenes en img/
    ├── decisiones.md           # Etapa 4
    ├── configuracion-nube.md   # Etapa 4: guía sin terminal (GitHub, Cloudflare, Supabase, Gemini)
    ├── plan-pruebas.md         # Etapa 5: resultados y trazabilidad por criterio
    ├── revision-seguridad.md   # Etapa 5
    ├── bitacora-ia.md          # Prompts, resultados, errores del agente y mejoras del skill
    └── evidencia/              # Capturas del skill y, en etapa5/, de la app por perfil
```

## Ver la app

- **Publicada:** siguiendo `docs/configuracion-nube.md`, sección 2 (Cloudflare Pages, carpeta de salida `app`).
- **Catálogo:** el modo demostración muestra las 16 prendas reales de Marielisa con sus fotos (`app/img/productos/`); para Supabase se cargan con `supabase/catalogo_inicial.sql`.
- **Modo demostración:** viene activado (`app/js/config.js` → `DEMO: true`). Usa datos ficticios guardados en el navegador. Abre en el catálogo; en "Ingresar" hay botones para entrar como administradora, vendedora, encargada o clienta (contraseña `demo1234`), y también se puede crear una cuenta de clienta y hacer un pedido completo.
- **En un computador:** la app usa módulos de JavaScript, así que no abre con doble clic en `index.html`; necesita un servidor (Cloudflare o, con Python, `python3 -m http.server 8765 --directory app`).

## Pruebas

GitHub → pestaña **Actions** → "Pruebas de Marielisa App" (se ejecuta con cada cambio). En un computador con Node 22: `node --test "app/tests/*.test.js"`.

## Instalar el skill

- **Claude (web o escritorio):** comprime la carpeta `skill/mobile-app-builder` en un `.zip` y súbela en la sección de Skills de la configuración.
- **Claude Code:** copia la carpeta en `.claude/skills/` del proyecto o en `~/.claude/skills/`.
- **Otros agentes compatibles con Agent Skills** (Codex, Cursor, Gemini CLI): copia la carpeta en el directorio de skills que indique cada herramienta.

## Usarlo

Pídele al agente, por ejemplo: *"Quiero crear una app para mi negocio de …"*. El skill se activa por su descripción, empieza por la entrevista de la Etapa 1 (con enlaces de referencia opcionales) y pide confirmación al terminar cada etapa.

## Verificar el skill

```bash
python3 skill/mobile-app-builder/scripts/validar_skill.py skill/mobile-app-builder
```

## Etiquetas de entrega
`avance-1`, `avance-2`, `avance-3` y `final`.
