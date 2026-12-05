# Arquitectura y stack

## Rutas tecnológicas

| Capa | Ruta A — PWA | Ruta B — Nativa (Expo) |
|---|---|---|
| Interfaz | React + Vite (+ React Router) | React Native + Expo (+ Expo Router) |
| Instalación | "Agregar a pantalla de inicio" desde el navegador | Google Play / App Store |
| Datos y login | Supabase (Postgres + Auth + RLS) | Supabase |
| Función inteligente | Supabase Edge Function o Vercel Function que llama a la API del modelo | Igual |
| Despliegue | Vercel, Netlify o GitHub Pages (HTTPS obligatorio) | EAS Build + EAS Submit |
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
