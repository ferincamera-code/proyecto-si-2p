#!/usr/bin/env bash
# Crea el proyecto base de una PWA (React + Vite) con manifest, service worker,
# estructura de carpetas y archivos de entorno según las convenciones del skill.
# Uso: bash crear_proyecto_pwa.sh <carpeta-destino> ["Nombre de la App"]
set -euo pipefail

DEST="${1:?Uso: crear_proyecto_pwa.sh <carpeta-destino> [\"Nombre de la App\"]}"
NAME="${2:-Mi App}"
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BASE="$SKILL_DIR/assets/pwa-base"

if [ -e "$DEST" ]; then echo "La carpeta $DEST ya existe; elige otra." >&2; exit 1; fi

npm create vite@latest "$DEST" -- --template react
cd "$DEST"
npm install
npm install @supabase/supabase-js react-router-dom
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom

mkdir -p src/pages src/components src/services src/hooks src/utils tests public/icons supabase/functions/ai

# PWA: manifest, service worker y función de IA
sed "s/NOMBRE_APP/$NAME/; s/NOMBRE_CORTO/${NAME:0:12}/; s/DESCRIPCION_CORTA/$NAME/" "$BASE/manifest.webmanifest" > public/manifest.webmanifest
cp "$BASE/sw.js" public/sw.js
cp "$BASE/edge-function-ia.ts" supabase/functions/ai/index.ts

# Inserta las etiquetas PWA en index.html
python3 - "$BASE/index-head.html" "$NAME" <<'PY'
import re, sys
frag = open(sys.argv[1], encoding="utf-8").read().replace("NOMBRE_CORTO", sys.argv[2][:12])
head, _, body = frag.partition("<!-- Fragmento para el final de <body>")
body = body.split("-->", 1)[1]
html = open("index.html", encoding="utf-8").read()
html = re.sub(r'<meta name="viewport"[^>]*>', "", html)
html = html.replace("</head>", head + "</head>").replace("</body>", body + "</body>")
html = re.sub(r"<title>.*?</title>", f"<title>{sys.argv[2]}</title>", html)
open("index.html", "w", encoding="utf-8").write(html)
PY

# Cliente de Supabase (solo claves públicas)
cat > src/services/supabase.js <<'JS'
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
JS

cat > .env.example <<'ENV'
# Públicas (pueden ir al cliente; la seguridad la dan las políticas RLS)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
# Secretas: NO van aquí. Configúralas con `supabase secrets set AI_API_KEY=...`
ENV

grep -qxF '.env' .gitignore || printf '\n.env\n.env.local\n' >> .gitignore

# Configuración de pruebas
npm pkg set scripts.test="vitest run"
cat > vitest.config.js <<'JS'
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], test: { environment: 'jsdom', globals: true } });
JS

echo
echo "Proyecto PWA creado en $DEST."
echo "Siguientes pasos:"
echo "  1. Agrega íconos PNG de 192x192 y 512x512 en public/icons/ (icon-192.png, icon-512.png, icon-512-maskable.png)."
echo "  2. Copia .env.example a .env y completa los valores de Supabase."
echo "  3. npm run dev  → prueba en el navegador;  npm test → pruebas."
