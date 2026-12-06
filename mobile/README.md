# Marielisa App (Expo SDK 54)

App móvil de Marielisa Taller de Modas, hecha con React Native y Expo. Se prueba con **Expo Go**.

- **Expo Snack (sin terminal):** importar esta carpeta desde GitHub (`…/tree/main/mobile`) y escanear el QR con Expo Go. Pasos en `docs/configuracion-nube.md`.
- **Con un computador:** `npm install`, luego `npx expo start --tunnel`.
- **Modo demostración:** `src/config.js` → `DEMO: true` (contraseña de los perfiles `demo1234`; código de recuperación `123456`).
- **Supabase:** `DEMO: false` y la URL y la clave pública en `src/config.js`. La clave de Gemini nunca va aquí: vive en los secretos de la Edge Function.

Las pruebas están fuera de esta carpeta (`../tests`) para que Snack solo vea el código de la app.
