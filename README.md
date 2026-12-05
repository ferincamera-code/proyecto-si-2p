# Proyecto SI 2P 2026 — Skill `mobile-app-builder` y app

Repositorio del proyecto integrador de Sistemas Inteligentes de Negocios Digitales.

```
.
├── skill/mobile-app-builder/   # El skill (Producto 1)
├── app/                        # Código de la app (Producto 2, desde el Avance 2)
└── docs/                       # Evidencia generada por el skill: caso de negocio, historias, prototipo, bitácora
```

## Instalar el skill

**Claude Code**
```bash
# Para un proyecto
mkdir -p .claude/skills && cp -r skill/mobile-app-builder .claude/skills/
# O para todos tus proyectos
mkdir -p ~/.claude/skills && cp -r skill/mobile-app-builder ~/.claude/skills/
```

**Claude (app web / escritorio):** comprime la carpeta `skill/mobile-app-builder` en un .zip y súbela en la sección de Skills de la configuración.

**Codex, Cursor, Gemini CLI y otros agentes compatibles con Agent Skills:** copia la carpeta en el directorio de skills que indique cada herramienta (por ejemplo `.agents/skills/` o `~/.codex/skills/`).

## Usarlo
Pídele al agente, por ejemplo: *"Quiero crear una app para mi negocio de ..."*. El skill se activa por su descripción y empieza por la entrevista de la Etapa 1. Al terminar cada etapa pide confirmación antes de seguir.

## Verificar el skill
```bash
python3 skill/mobile-app-builder/scripts/validar_skill.py skill/mobile-app-builder
```

## Etiquetas de entrega
`avance-1`, `avance-2`, `avance-3` y `final` (`git tag avance-1 && git push origin avance-1`).
