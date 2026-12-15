# Envío a producción con Expo Go · Marielisa App 2.1.0

**Avance 3 · 13/12/2026.** Por indicación del profesor, el envío a producción se basa en Expo Go en lugar de Play Console.

| Paso de Google Play | Equivalente hecho con Expo | Evidencia |
|---|---|---|
| Subir la versión final firmada | Versión **2.1.0** publicada en el Snack `@ferincamera/marielisa-app` (Expo SDK 54), el mismo enlace que usan los testers | `docs/evidencia/avance3/envio/01-snack-version-final.png` |
| Solicitar acceso a producción | La versión 2.1.0 queda como versión de producción: conectada a Supabase (datos reales) y a Gemini, sin modo demostración (`DEMO: false`) | `docs/evidencia/avance3/envio/02-app-2.1.0-en-expo-go.png` |
| Revisión de la tienda | Pruebas automáticas en verde (108 de Node, 104 de SQL/RLS, concurrencia y recorrido) y prueba en iPhone de cada corrección | `docs/evidencia/version-2.1.0/iphone/` y GitHub Actions |
| Versión publicada | Release `avance-3` en GitHub con el código exacto de la 2.1.0 | https://github.com/ferincamera-code/proyecto-si-2p/releases/tag/avance-3 |

Para publicar en una tienda real más adelante: compilación firmada con EAS Build y envío con EAS Submit a Google Play (cuenta de USD 25) o App Store (USD 99 al año).
