# Convenciones de código

## Estructura (Ruta A — PWA con React + Vite)

```
app/
├── public/            # manifest.webmanifest, íconos, sw.js
├── src/
│   ├── pages/         # una carpeta o archivo por pantalla
│   ├── components/    # componentes reutilizables
│   ├── services/      # acceso a Supabase y a la función inteligente
│   ├── hooks/         # lógica reutilizable (useAuth, useOrders...)
│   ├── utils/         # funciones puras (formato, validaciones)
│   └── main.jsx
├── supabase/functions/ # Edge Functions (aquí vive la llamada a la IA)
├── tests/
├── .env.example       # nombres de variables, sin valores reales
└── README.md
```

En la Ruta B (Expo) usa `app/` de Expo Router para pantallas y la misma división `components/ services/ hooks/ utils/`.

## Nombres
- Componentes y pantallas: `PascalCase` (`OrderList.jsx`).
- Funciones y variables: `camelCase`; constantes: `UPPER_SNAKE_CASE`.
- Tablas y columnas de base de datos: `snake_case` en plural (`order_items`).
- Archivos de prueba: `<Nombre>.test.jsx`.

## Reglas
1. Un componente por archivo; máximo ~200 líneas, si crece se divide.
2. La interfaz no llama directamente a Supabase: pasa por `services/`.
3. Toda llamada de red tiene `try/catch`, estado de carga y mensaje de error entendible.
4. Valida los datos del formulario en el cliente **y** protege la base con RLS.
5. Variables de entorno:
   - Públicas (pueden ir al cliente): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (la anon key es pública por diseño; la seguridad la dan las RLS).
   - Secretas (solo backend): claves de APIs de IA, `service_role` de Supabase. Se configuran como *secrets* de la Edge Function o de Vercel. Nunca con prefijo `VITE_` ni `EXPO_PUBLIC_`.
6. `.env` está en `.gitignore`; se versiona solo `.env.example`.
7. Commits pequeños con prefijos: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`.
8. Sin código muerto ni `console.log` de depuración en la versión publicada.
9. Accesibilidad: `alt` en imágenes, `label` en campos, foco visible.

## Separar lógica e interfaz de datos (agregado en v1.4.0)

Guarda la lógica pura (cálculos de stock, totales, permisos, validaciones) en `core/`, sin importar React, el navegador ni el backend, y toda lectura o escritura de datos detrás de una sola interfaz (`services/api.js`) con dos implementaciones: modo demostración y nube. Así un cambio de ruta (por ejemplo, de PWA a Expo) reutiliza la lógica, el modo demostración y sus pruebas sin cambios.


## Textos cortos en la barra de pestañas (agregado en v2.0.1)

Los nombres de las pestañas de la barra inferior deben caber en una línea en un teléfono angosto: una o dos palabras cortas, como máximo unos 10 caracteres (por ejemplo "Reservas" en lugar de "Mis reservas"). Revísalo en la captura del teléfono real antes de entregar. En la prueba de portabilidad, "Mis reservas" se partió en dos líneas en un iPhone.
