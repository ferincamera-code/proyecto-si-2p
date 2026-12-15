# Proyecto SI 2P 2026 — Skill `mobile-app-builder` y Marielisa App

Proyecto integrador de Sistemas Inteligentes de Negocios Digitales.
Equipo: Valeska Montecé y Fernanda Inca.

```
.
├── skill/mobile-app-builder/   # El skill (Producto 1), versión 2.0.1
├── mobile/                     # Marielisa App (Producto 2): React Native + Expo SDK 54, se prueba con Expo Go
│   ├── App.js                  # arranque, acceso por perfil, encabezado y barra inferior
│   ├── assets/                 # íconos y las 16 fotos de las prendas
│   └── src/
│       ├── core/               # lógica pura (stock, ventas, pedidos, alertas, asistente por reglas, permisos)
│       ├── navigation/         # pantallas y reglas de acceso
│       ├── services/           # datos: local.js (modo demostración) y cloud.js (Supabase)
│       ├── screens/            # una pantalla por archivo (P1–P22)
│       └── ui/                 # componentes, colores y fotos
├── web/                        # página pública con la política de privacidad (Cloudflare)
├── supabase/                   # schema.sql, 96 pruebas SQL de RLS, catálogo inicial y Edge Function "assistant" (Gemini)
├── tests/                      # 91 pruebas automáticas (node --test)
├── tests-e2e/expo-web/         # recorrido automático de las 22 pantallas en un navegador
├── .github/workflows/          # ejecuta las pruebas en GitHub Actions, sin terminal
└── docs/                       # Evidencia del uso del skill con Marielisa Taller de Modas
    ├── caso-negocio.md / .pdf  # Etapa 1
    ├── historias-usuario.md    # Etapa 2 (20 historias, 15 en el MVP, con compras de clientas)
    ├── mapa-pantallas.md       # Etapa 3
    ├── arquitectura.md         # Etapa 3 (Ruta B: Expo SDK 54 y Expo Go)
    ├── prototipo/              # Etapa 3: index.html (abrir en el navegador) e imágenes en img/
    ├── decisiones.md           # Etapa 4
    ├── configuracion-nube.md   # Guía sin terminal: GitHub, Expo Snack, túnel, Supabase, Gemini y la política
    ├── plan-pruebas.md         # Etapa 5: resultados, trazabilidad y prueba manual con Expo Go
    ├── revision-seguridad.md   # Etapa 5
    ├── bitacora-ia.md          # Prompts, resultados, errores del agente y mejoras del skill
    └── evidencia/              # Capturas del skill; etapa5/ (app Expo) y etapa5-pwa/ (versión anterior)
```

## Ver la app

- **En el teléfono, con Expo Go (SDK 54):** https://snack.expo.dev/@ferincamera/marielisa-app → en el celular, **Open in Expo Go**; desde un computador, escanear el QR de **My Device**.
- **Datos reales:** la app está conectada a **Supabase** (`mobile/src/config.js`, `DEMO: false`) y el asistente usa **Gemini** desde la Edge Function `assistant`. Las cuentas del personal se piden al equipo; una clienta puede crear su cuenta en la app.
- **Modo demostración:** cambiar a `DEMO: true` en `config.js` (en Snack y en GitHub). Datos ficticios en el teléfono, botones para entrar con cada perfil (contraseña `demo1234`) y código de recuperación `123456`.
- **Política de privacidad pública:** https://proyecto-si-2p.ferincamera.workers.dev/privacidad.html
- **Guía sin terminal:** `docs/configuracion-nube.md` (Snack, Supabase, Gemini, Cloudflare). Alternativa en clase: `cd mobile && npm install && npx expo start --tunnel`.
- **Demo de 5 minutos:** `docs/demo-avance-2.md`.
- **Avance 3 (versión 2.1.0):** informe de la prueba cerrada, ficha del proyecto en Expo, envío a producción y prueba de portabilidad con un equipo par (app de un gimnasio, skill 2.0.1) en `docs/avance3/`.

## Pruebas

GitHub → pestaña **Actions** → "Pruebas de Marielisa App" (se ejecuta con cada cambio: pruebas de Node, secretos, SQL, concurrencia y recorrido de pantallas). En un computador con Node 22: `npm test`.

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
