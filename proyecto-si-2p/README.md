# Proyecto SI 2P 2026 — Skill `mobile-app-builder` y Marielisa App

Proyecto integrador de Sistemas Inteligentes de Negocios Digitales.
Equipo: Valeska Montecé y Fernanda Inca.

```
.
├── skill/mobile-app-builder/   # El skill (Producto 1), versión 1.3.0
└── docs/                       # Evidencia del uso del skill con Marielisa Taller de Modas
    ├── caso-negocio.md / .pdf  # Etapa 1
    ├── historias-usuario.md    # Etapa 2 (20 historias, 15 en el MVP)
    ├── mapa-pantallas.md       # Etapa 3
    ├── arquitectura.md         # Etapa 3
    ├── prototipo/              # Etapa 3: index.html (abrir en el navegador) e imágenes en img/
    ├── bitacora-ia.md          # Prompts, resultados, errores del agente y mejoras del skill
    └── evidencia/              # Capturas: el skill se activa solo y funciona con otro negocio
```

La app (Producto 2), en `mobile/` con React Native + Expo SDK 54 para probarla con Expo Go, se agrega en el Avance 2.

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
