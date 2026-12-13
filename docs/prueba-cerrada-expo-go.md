# Prueba cerrada con Expo Go (equivalente a la prueba cerrada de Google Play)

**Marielisa App** · Avance 2 · Por indicación del profesor, la app se prueba con **Expo Go** en lugar de Google Play, con **3 a 5 compañeros del curso** como testers (`docs/evidencia/avance2/testers/00-indicacion-profesor-testers.png`).

| Requisito original (Google Play) | Equivalente con Expo Go |
|---|---|
| Compilación firmada (.aab) subida | Versión publicada en Expo Snack con la cuenta de desarrollador de **expo.dev** (`ferincamera`), Expo SDK 54, y la misma versión en GitHub (release `avance-2`) |
| Enlace de inscripción | Formulario de Google Forms "Prueba cerrada · Marielisa App": https://forms.gle/7UPAPuZ2jJ2NuZYa8 · App: https://snack.expo.dev/@ferincamera/marielisa-app |
| Lista con al menos 12 testers inscritos | **3 testers inscritos** (mínimo de 3 a 5 fijado por el profesor), tabla de abajo |

## Testers inscritos

Resultado del formulario al 13/12/2026 (3 respuestas; capturas en `docs/evidencia/avance2/testers/`, de 00 a 03). Los comentarios se asignan en el orden en que aparecen en el resumen del formulario.

| # | Tester | Teléfono | ¿Abrió la app? | Comentario |
|---|---|---|---|---|
| 1 | Sebastián | iPhone | Sí (formulario) | "Muy bien, solo muy pocos productos." Comenta que parece una tienda solo para mujeres. |
| 2 | Justin | iPhone | Sí (formulario) | Quisiera el asistente también como clienta y un contacto para envíos, cambios o problemas. |
| 3 | Adriana | iPhone | Sí, pero **en la vista web de Snack desde la computadora**: en el teléfono Expo Go le dio error | Le gustan el diseño y los colores. Señala que acepta correos inventados, que no hay límite de intentos de contraseña, sugiere el carrito arriba a la derecha y pregunta por el logo. |

**Resumen del formulario:** 3 de 3 en iPhone; 3 de 3 respondieron que pudieron abrir la app (una de ellas en el navegador, no en Expo Go); 2 de 3 hicieron un pedido de prueba y 1 no lo intentó.

**Por qué una tester no pudo abrirla en Expo Go:** desde el 12/05/2026, Expo Go solo abre proyectos de la cuenta con la que se inicia sesión o de una organización de la que se es miembro. Los testers necesitan una cuenta de Expo y ser miembros de la cuenta `ferincamera` (bitácora, Error 18).

## Hallazgos

Los hallazgos se registran como issues en GitHub y se corrigen en el Avance 3 (`docs/avance3/informe-prueba-cerrada.md`).

| # | Hallazgo | Tester | Gravedad (1 a 4) | Estado |
|---|---|---|---|---|
| H1 | Una tester no pudo abrir la app en Expo Go en su teléfono (regla de cuentas de Expo) | Adriana | 3 · Alto | Error 18: invitar a los testers como miembros |
| H2 | No hay intentos máximos al equivocarse de contraseña | Adriana | 2 · Medio | Revisar los límites de Supabase Auth y documentarlos |
| H3 | Se pueden crear cuentas con correos inventados | Adriana | 2 · Medio | Decisión del MVP: "Confirm email" está desactivado porque el plan gratuito no permite correos propios; se documenta |
| H4 | La clienta no tiene un contacto para envíos, cambios o problemas | Justin | 2 · Medio | Agregar un acceso al Instagram o WhatsApp del negocio |
| H5 | Pocos productos visibles | Sebastián | 1 · Bajo | Catálogo con stock de prueba; los productos reales los confirma Marielisa |
| H6 | Sugerencia: carrito arriba a la derecha y un logo visible | Adriana | 1 · Bajo | Evaluar en el Avance 3 |
| H7 | Sugerencia: asistente también para clientas | Justin | 1 · Bajo | Fuera del MVP (el asistente es para el personal) |

## Pendiente
- Capturas de cada tester con la app abierta (`tester-01.png` a `tester-03.png`), si las envían.
