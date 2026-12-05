# Publicación de una PWA

## Requisitos para que se pueda instalar
1. Servida por **HTTPS** (todos los servicios de la sección "Elegir el hosting" lo dan gratis).
2. Archivo `manifest.webmanifest` enlazado en `index.html` con: `name`, `short_name`, `start_url`, `display: "standalone"`, `theme_color`, `background_color` e íconos de **192×192** y **512×512** px (uno `purpose: "maskable"`).
3. **Service worker** registrado (necesario para funcionar sin conexión y recomendado para la instalación).
4. Meta etiquetas para iPhone: `apple-touch-icon` y `<meta name="apple-mobile-web-app-capable" content="yes">`.
5. Verifica con `python3 scripts/verificar_pwa.py <carpeta>` y con Chrome DevTools → Lighthouse / Application → Manifest.

## Elegir el hosting (actualizado en v1.3.0)

Antes de elegir, pregunta si la app es para un **negocio real que vende o recibe pedidos**. En ese caso necesitas un plan cuyo uso comercial esté permitido. **Verifica los términos vigentes** de cada servicio y anota en `docs/decisiones.md` la fecha en que los revisaste.

| Uso | Recomendado | Evitar |
|---|---|---|
| App de un negocio que vende o recibe pedidos | **Cloudflare Pages** o **Netlify** (revisa que el plan gratuito permita uso comercial) | Vercel Hobby (solo uso no comercial) y GitHub Pages (sus términos excluyen tiendas en línea; además solo publica la raíz o `/docs`) |
| Prototipo académico sin uso comercial | Cualquiera de los anteriores | — |

## Despliegue en Cloudflare Pages o Netlify (Ruta A0, sin compilación)
1. Sube el repositorio a GitHub (por la web, sin terminal).
2. Crea una cuenta en el servicio e importa el repositorio desde GitHub.
3. Carpeta raíz o de publicación = `app`. Deja **vacío** el comando de build.
4. Publica. Cada cambio en GitHub vuelve a desplegar. Guarda la URL en `docs/publicacion.md`.

## Despliegue con compilación (Ruta A, React + Vite)
Mismo servicio, pero con build `npm run build`, salida `dist` y las variables públicas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) en la configuración del proyecto.

## Instalar en el teléfono (para la demo y los testers)
- **Android (Chrome):** abrir la URL → menú ⋮ → "Instalar app" o "Agregar a pantalla principal".
- **iPhone (Safari):** abrir la URL → botón Compartir → "Agregar a pantalla de inicio".

## Política de privacidad
Publícala como página de la misma app (`privacidad.html`). Debe ser accesible sin iniciar sesión.

## Pasar la PWA a Google Play (opcional, TWA)
1. Cumple antes todos los requisitos de instalabilidad y obtén buen puntaje en Lighthouse.
2. Genera el paquete Android con **PWABuilder** (pwabuilder.com) o **Bubblewrap** (`npx @bubblewrap/cli init --manifest=<url>/manifest.webmanifest`).
3. Guarda el *keystore* y sus contraseñas en un lugar seguro: sin él no se pueden publicar actualizaciones.
4. Publica el archivo `assetlinks.json` en `<tu-dominio>/.well-known/assetlinks.json` con la huella SHA-256 de la firma (si no, la app muestra la barra del navegador).
5. Sube el `.aab` a Play Console y sigue `checklist-google-play.md`.
