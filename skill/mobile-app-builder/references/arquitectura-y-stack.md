# Arquitectura y stack

## Rutas tecnológicas

| Capa | Ruta A — PWA | Ruta B — Nativa (Expo) |
|---|---|---|
| Interfaz | React + Vite (+ React Router) | React Native + Expo (+ Expo Router) |
| Instalación | "Agregar a pantalla de inicio" desde el navegador | Google Play / App Store |
| Datos y login | Supabase (Postgres + Auth + RLS) | Supabase |
| Función inteligente | Supabase Edge Function o Vercel Function que llama a la API del modelo | Igual |
| Despliegue | Cloudflare Pages o Netlify (ver `publicacion-pwa.md` → "Elegir el hosting") | EAS Build + EAS Submit |
| Google Play | Opcional: empaquetar como TWA con Bubblewrap o PWABuilder | Directo |
| Requisitos del equipo | Solo navegador y Node.js | Node.js, cuenta Expo; para iOS cuenta Apple |

**Cómo elegir:** Ruta A si el usuario no programa, no tiene Android Studio, el profesor o cliente acepta una web instalable, o se necesita iOS sin pagar Apple. Ruta B si se necesitan funciones nativas (Bluetooth, notificaciones en segundo plano avanzadas, sensores) o publicar en tiendas sin envoltorio.

Alternativas válidas si el usuario las justifica: Firebase en lugar de Supabase; Flutter en lugar de Expo.

## Plantilla de `docs/arquitectura.md`

```markdown
# Arquitectura — <nombre de la app>

## 1. Ruta y stack
Ruta elegida y motivo. Tabla de capas.

## 2. Mapa de pantallas
Ver docs/mapa-pantallas.md. Lista: pantalla → historias que cubre.

## 3. Navegación
Diagrama Mermaid (flowchart) con pantallas y transiciones.

## 4. Modelo de datos
Diagrama Mermaid erDiagram + tabla por entidad:
| Campo | Tipo | Obligatorio | Descripción | Dato personal (sí/no) |

## 5. Reglas de acceso (RLS)
| Tabla | Leer | Crear | Editar | Borrar |

## 6. Servicios
Autenticación, almacenamiento, función inteligente (API, endpoint, datos enviados, límites, costo estimado).

## 7. Diagrama de componentes
Cliente ↔ Supabase ↔ Edge Function ↔ API del modelo.

## 8. Riesgos técnicos
```

## Ejemplo de diagramas

```mermaid
flowchart LR
  Login --> Inicio
  Inicio --> Catalogo
  Catalogo --> Detalle
  Detalle --> Carrito
  Inicio --> Asistente[Asistente IA]
  Inicio --> Perfil
```

```mermaid
erDiagram
  PROFILES ||--o{ ORDERS : hace
  ORDERS ||--|{ ORDER_ITEMS : contiene
  PRODUCTS ||--o{ ORDER_ITEMS : aparece_en
```

## Buenas prácticas de diseño
- Mínimo 4 pantallas; cada pantalla con un objetivo claro.
- Navegación inferior (tabs) con máximo 5 opciones para apps móviles.
- Botones de al menos 44×44 px, contraste suficiente, textos legibles (≥ 16 px).
- Estados obligatorios en cada pantalla con datos: cargando, vacío, error, con datos.
- Diseña primero para teléfono vertical (360–414 px de ancho).

## Ruta A0 — PWA sin compilación (agregada en v1.2.0)

Para equipos que no usan la terminal y suben archivos por la web de GitHub.

- **Estructura:** `index.html`, `manifest.webmanifest`, `sw.js`, `privacidad.html`, `css/`, `icons/`, `js/app.js` (enrutador y diseño), `js/core/` (lógica pura, sin DOM: se prueba con `node --test`), `js/services/` (datos), `js/views/` (pantallas).
- **Módulos ES nativos:** `<script type="module" src="js/app.js">`. Las librerías se importan desde un CDN, por ejemplo `import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'`.
- **Rutas con `#/`** (`#/catalogo`, `#/prenda/123`): funcionan en cualquier hosting estático sin configurar redirecciones.
- **Rutas relativas** en manifest y service worker (`./`, `icons/...`) para que la app funcione también dentro de una subcarpeta.
- **Escapa todo dato de usuario** antes de insertarlo con `innerHTML` (función `esc()`), o usa `textContent`.
- **Interfaz de servicio única** con dos implementaciones: `local.js` (modo demostración en `localStorage`) y `cloud.js` (Supabase). `api.js` elige según la configuración.

## Hosting

| Opción | Cómo | Nota |
|---|---|---|
| Cloudflare Pages / Netlify | Importar el repositorio, carpeta publicada = carpeta de la app, sin comando de build | **Recomendado para negocios** que venden o reciben pedidos (verifica los términos vigentes del plan gratuito) |
| Vercel | Igual (*Framework* = Other) | El plan gratuito (Hobby) es solo para uso no comercial: úsalo únicamente para prototipos |
| GitHub Pages | Solo publica la raíz o `/docs` de una rama; para otra carpeta hace falta un workflow de GitHub Actions | Sus términos no están pensados para tiendas en línea |

## Errores comunes con Supabase (aprendidos en v1.2.0)

- **No borres archivos de Storage con SQL** (`delete from storage.objects`): Supabase lo bloquea. Bórralos desde la app con la API de Storage antes de llamar a la función.
- **En PL/pgSQL, `registro IS NULL`** solo es verdadero si *todos* los campos son nulos. Para saber si un `SELECT ... INTO` encontró fila, usa `IF NOT FOUND`.
- **Toda operación que cambia stock** va en una función `security definer` que bloquea las filas (`FOR UPDATE`) y valida antes de escribir. Nunca descuentes stock desde el cliente.
- **Protege el cambio de rol** con un trigger: una usuaria no puede subirse de perfil aunque la política RLS le permita editar su propio perfil.
- **Calcula los totales en el servidor** con los precios de la base de datos, nunca con los que envía el cliente.
- **Prueba el esquema en local** con `scripts/probar_sql_local.sh` antes de pedirle al usuario que lo ejecute en su proyecto.

## Ruta B sin terminal: Expo Go y Expo Snack (agregado en v1.4.0)

Aprendido al probar una app real con Expo Go en un iPhone desde Snack (diciembre de 2026). Verifica cada punto contra la documentación vigente, porque estos servicios cambian.

- **SDK:** usa el de Expo Go publicado en las tiendas, no el más reciente. Con otro SDK, Expo Go en iPhone no abre la app.
- **Subir el código a Snack:** la opción *Import git repository* puede estar deshabilitada. Alternativa sin terminal: descargar el ZIP del repositorio y **arrastrar el contenido de la carpeta de la app** al panel de archivos de Snack. Antes, borra los archivos de ejemplo del Snack nuevo (`App.js`, `assets/`, `components/`), porque Snack no los reemplaza: renombra los nuevos como `App 1.js`, `assets 1`, etc.
- **Punto de entrada:** Snack arranca desde `App.js`. No pongas `"main": "index.js"` ni un `index.js` con `registerRootComponent`: en el teléfono da "No default export of 'index.js' to render".
- **Polyfill de URL:** Expo SDK 50 o posterior ya incluye `URL` estándar. No cargues `react-native-url-polyfill`: en Expo Go desde Snack hizo fallar `createClient` de supabase-js con "Invalid supabaseUrl: Provided URL is malformed".
- **Imágenes incluidas en la app:** en Expo Go desde Snack pueden no cargar en el iPhone aunque se vean en la vista web. Da a cada foto un respaldo en una URL pública (el repositorio público o el hosting) y úsalo en el `onError` de `<Image>`; con el backend, las fotos vienen de su almacenamiento público.
- **Lista para subir a Snack (agregado en v2.0.1):** cuando la app tenga más de un archivo, entrega `docs/subir-a-snack.md` con:
  - cada archivo que va a Snack con su **ruta exacta**, igual a la de los `import` (si `App.js` dice `import … from './core/reservas'`, el archivo va en `core/reservas.js`);
  - cómo crear una carpeta en Snack: crear o renombrar el archivo escribiendo `carpeta/archivo.js`, y borrar los `Untitled file.js` que queden vacíos;
  - qué **no** se sube: archivos `*.test.js` y carpetas de pruebas (no hacen falta para abrir la app);
  - que el `package.json` de Snack **no se reemplaza**: solo se agregan las dependencias que falten con *Add dependency*, aceptando la versión que propone Snack.
  En la prueba de portabilidad, el equipo par generó una app correcta, pero su primer intento en Snack falló con "Unable to resolve module 'core/reservas.js'" porque subió el archivo fuera de su carpeta.
- **Dos copias del código:** si Snack no se sincroniza con GitHub, cada cambio se hace en los dos lugares. Que el agente entregue los archivos completos (no fragmentos) para pegarlos con *Raw* → copiar → pegar, y un ZIP con las mismas rutas del repositorio para GitHub.
- **Pruebas en el navegador:** si el recorrido automático compila la app con piezas de reemplazo, fuérzalo al modo demostración aunque `config.js` apunte al backend.
- **Cuenta de desarrollador:** con Expo Go, la cuenta que se usa es la de **expo.dev**; Google Play ($25) solo hace falta para publicar en la tienda.
- **Testers en Expo Go (desde el 12/05/2026):** Expo Go solo abre proyectos de la cuenta con la que se inicia sesión o de una organización de la que se es miembro. Cada tester necesita su cuenta de Expo y ser miembro; planifica las invitaciones antes de la prueba cerrada (`publicacion-expo-go.md`).
- **Cambios de servidor y app en orden:** primero la base de datos, luego la función del servidor y al final la app, para que una app nueva nunca llame a una función vieja.

## Correos de inicio de sesión en Supabase (agregado en v1.4.0)

Desde el 03/06/2026, los proyectos gratuitos que usan el correo por defecto de Supabase **no pueden editar las plantillas** (por ejemplo, para enviar un código de 6 dígitos en vez de un enlace), y ese correo solo llega a direcciones del equipo del proyecto. Si la app necesita recuperar contraseñas por correo con clientas reales, planifica un **SMTP propio** desde la Etapa 3; si no, documenta la alternativa (la administradora cambia la contraseña desde el panel) como limitación conocida.

