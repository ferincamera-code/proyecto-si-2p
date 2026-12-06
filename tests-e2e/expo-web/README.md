# Recorrido automático de la app Expo en un navegador

Compila la app de `mobile/` para un navegador común, cambiando React Native y las librerías de Expo por
piezas de reemplazo (`shims/`), y recorre las 22 pantallas con cada perfil (101 comprobaciones).
Las piezas de reemplazo fallan si hay texto fuera de `<Text>` o imágenes sin tamaño, dos errores que
cierran la app en un teléfono. **No reemplaza la prueba con Expo Go** (`docs/plan-pruebas.md`, sección 4).

GitHub Actions lo ejecuta en cada cambio (trabajo `recorrido`) y guarda las capturas.

En un computador con Node 22 y Python 3:

```
mkdir -p /tmp/tools && cd /tmp/tools && npm init -y && npm install esbuild@0.25 react@19.1.0 react-dom@19.1.0
pip install playwright && python -m playwright install chromium
cd <repositorio>
NODE_PATH=/tmp/tools/node_modules node tests-e2e/expo-web/build.mjs
python3 -m http.server 8770 --directory tests-e2e/expo-web/out    # en otra ventana
python3 tests-e2e/expo-web/recorrido.py http://127.0.0.1:8770/index.html capturas
```

`window.__MARIELISA_E2E__` solo se activa en esta página de prueba: permite abrir una pantalla por su
nombre (como un enlace) para comprobar que las reglas de acceso la bloquean.
