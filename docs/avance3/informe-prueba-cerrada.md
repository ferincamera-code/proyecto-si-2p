# Informe de la prueba cerrada · Marielisa App

**Avance 3 · 13/12/2026.** Prueba con **Expo Go** (por indicación del profesor, en lugar de Google Play) con **3 compañeros del curso** (el profesor fijó de 3 a 5).

- App: https://snack.expo.dev/@ferincamera/marielisa-app
- Inscripción: https://forms.gle/7UPAPuZ2jJ2NuZYa8 · testers: `docs/prueba-cerrada-expo-go.md`
- Defectos: [GitHub Issues](https://github.com/ferincamera-code/proyecto-si-2p/issues?q=is%3Aissue) con la plantilla "Reportar un defecto" (7 issues, todos cerrados)

## 1. Resumen

| Indicador | Valor |
|---|---|
| Testers | 3 (Sebastián, Justin, Adriana) · 3 iPhone |
| Hallazgos | 7: 1 alto (3), 3 medios (2), 3 bajos (1) |
| Corregidos | 6 de 7 (H1 en el proceso; H2, H4, H5, H6 y H7 en la app o los datos) |
| No corregidos | 1 (H3, justificado) |
| Versión con las correcciones | 2.1.0 (13/12/2026), probada en iPhone con Supabase y Gemini |
| Verificación de los testers | Los 3 testers volvieron a probar la versión 2.1.0 y confirmaron que los hallazgos que reportaron quedaron corregidos (13/12/2026, por mensaje al equipo) |
| Pruebas automáticas tras las correcciones | 108 de Node + 104 de seguridad de la base (SQL/RLS) + concurrencia + recorrido, en verde |

## 2. Hallazgos y correcciones

Gravedad: 4 crítico · 3 alto · 2 medio · 1 bajo.

| # | Hallazgo | Tester | Gravedad | Corrección | Versión | Probado por el equipo | Verificado por el tester |
|---|---|---|---|---|---|---|---|
| H1 | La app no abre en Expo Go en el teléfono de un tester ("This playground belongs to ferincamera") | Adriana | 3 · Alto | Desde el 12/05/2026 Expo Go solo abre proyectos de la cuenta o de una organización de la que se es miembro: los testers se agregan como miembros de la cuenta de Expo (bitácora, Error 18) | Proceso | Sí | ✔ |
| H2 | No hay límite de intentos de contraseña | Adriana | 2 · Medio | Tras 5 contraseñas incorrectas seguidas, el botón se bloquea 60 s: "Demasiados intentos. Espera 1 minuto." | 2.1.0 | Sí (`evidencia/version-2.1.0/iphone/02`) | ✔ |
| H3 | Se pueden crear cuentas con correos inventados | Adriana | 2 · Medio | **No se corrige:** sin SMTP propio, el plan gratuito de Supabase no permite enviar correos de confirmación (`docs/decisiones.md`). Riesgo bajo: la cuenta solo da acceso a sus propios pedidos | — | — | — |
| H4 | La clienta no tiene contacto para envíos, cambios o problemas | Justin | 2 · Medio | Botón "Contactar a Marielisa" (Instagram @marielisa.ec) en Cuenta, en sus pedidos y en el asistente | 2.1.0 | Sí (`…/04` y `…/05`) | ✔ |
| H5 | Pocos productos disponibles | Sebastián | 1 · Bajo | Stock registrado en las 16 prendas desde Inventario (datos de prueba hasta que Marielisa confirme los reales) | Datos | Sí (`…/01`) | ✔ |
| H6 | Carrito solo abajo y sin logo visible | Adriana | 1 · Bajo | Logo "M" junto al título y carrito con el número de prendas arriba a la derecha del Catálogo | 2.1.0 | Sí (`…/01`) | ✔ |
| H7 | Asistente también para clientas | Justin | 1 · Bajo | Nueva historia HU-21: asistente de compras para clientas. El servidor arma el contexto (catálogo "Disponible"/"Agotada" sin cantidades, reglas de compra y solo sus pedidos); responde "No tengo esa información" y ofrece contacto si no sabe | 2.1.0 | Sí (`…/03` y `…/04`) | ✔ |

## 3. Cómo se corrigió

1. Cada hallazgo se registró como issue en GitHub con la plantilla de defectos.
2. Las correcciones las hizo el agente con el skill `mobile-app-builder` (bitácora, fila 23): primero la historia HU-21 (Etapa 2), luego el código, las pruebas y la política de privacidad 1.1.
3. El equipo revisó el resultado (pruebas, revisión de secretos y que el contexto de la clienta no tenga cantidades ni datos de otras personas), lo instaló en Supabase, GitHub y Snack, y lo probó en un iPhone.
4. Cada issue se cerró con la versión que lo corrige; H3 se cerró como "no planificado" con su motivo.
5. Los 3 testers volvieron a probar la versión 2.1.0 y confirmaron al equipo, por mensaje, que lo que reportaron quedó corregido (13/12/2026). Esas confirmaciones fueron mensajes privados y no se publican en el repositorio, que es público; la evidencia de cada corrección son los issues cerrados con su versión y las capturas de la versión 2.1.0 en `docs/evidencia/version-2.1.0/iphone/`.

## 4. Lo que aprendimos

La prueba con personas encontró lo que las 108 pruebas automáticas no podían ver: la regla de cuentas de Expo Go, la falta de un canal de contacto y la necesidad de un asistente para las clientas, que es la mejora más útil para vender. Dos lecciones van al skill v2: planificar desde el inicio las invitaciones de los testers en Expo, y preguntar en la Etapa 1 qué necesita la clienta para comprar sin escribir por mensaje.
