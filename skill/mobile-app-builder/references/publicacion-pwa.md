# Publicación de una PWA

## Requisitos para que se pueda instalar
1. Servida por **HTTPS** (Vercel, Netlify y GitHub Pages lo dan gratis).
2. Archivo `manifest.webmanifest` enlazado en `index.html` con: `name`, `short_name`, `start_url`, `display: "standalone"`, `theme_color`, `background_color` e íconos de **192×192** y **512×512** px (uno `purpose: "maskable"`).
3. **Service worker** registrado (necesario para funcionar sin conexión y recomendado para la instalación).
4. Meta etiquetas para iPhone: `apple-touch-icon` y `<meta name="apple-mobile-web-app-capable" content="yes">`.
5. Verifica con `python3 scripts/verificar_pwa.py <carpeta>` y con Chrome DevTools → Lighthouse / Application → Manifest.

## Despliegue en Vercel (recomendado)
1. Sube el repositorio a GitHub.
2. En vercel.com → *Add New Project* → importa el repositorio, carpeta raíz `app/`.
3. Framework: Vite. Build: `npm run build`. Output: `dist`.
4. Agrega las variables públicas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) en *Settings → Environment Variables*.
5. Cada `git push` vuelve a desplegar. Guarda la URL en `docs/publicacion.md`.

## Instalar en el teléfono (para la demo y los testers)
- **Android (Chrome):** abrir la URL → menú ⋮ → "Instalar app" o "Agregar a pantalla principal".
- **iPhone (Safari):** abrir la URL → botón Compartir → "Agregar a pantalla de inicio".

## Política de privacidad
Publícala como página de la misma app (`/privacidad`) o en GitHub Pages. Debe ser accesible sin iniciar sesión.

## Pasar la PWA a Google Play (opcional, TWA)
1. Cumple antes todos los requisitos de instalabilidad y obtén buen puntaje en Lighthouse.
2. Genera el paquete Android con **PWABuilder** (pwabuilder.com) o **Bubblewrap** (`npx @bubblewrap/cli init --manifest=<url>/manifest.webmanifest`).
3. Guarda el *keystore* y sus contraseñas en un lugar seguro: sin él no se pueden publicar actualizaciones.
4. Publica el archivo `assetlinks.json` en `<tu-dominio>/.well-known/assetlinks.json` con la huella SHA-256 de la firma (si no, la app muestra la barra del navegador).
5. Sube el `.aab` a Play Console y sigue `checklist-google-play.md`.
