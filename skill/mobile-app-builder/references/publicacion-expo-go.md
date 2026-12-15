# Publicación con Expo Go (cuando no se usa una tienda)

Aprendido en el proyecto Marielisa App (diciembre de 2026), donde el profesor pidió basar en Expo Go todo lo que el enunciado pedía sobre Google Play. Verifica cada punto en la documentación vigente de Expo: sus reglas cambian (por ejemplo, desde el 12/05/2026 Expo Go solo abre proyectos de la cuenta con la que se inicia sesión o de una organización de la que se es miembro).

## 1. Equivalencias

| Google Play | Expo Go |
|---|---|
| Cuenta de desarrollador (USD 25) | Cuenta gratuita de expo.dev |
| Compilación firmada `.aab` | Proyecto guardado en Expo Snack con el SDK de Expo Go de las tiendas, y el mismo código en el repositorio con su release |
| Ficha de la tienda | Ficha del proyecto con los mismos campos: descripciones, ícono 512 × 512, gráfico 1024 × 500, capturas, clasificación de contenido y seguridad de los datos (aunque Expo no los pida, el usuario los necesita para su entrega y para publicar después) |
| Prueba cerrada + enlace de inscripción | Testers invitados como **miembros** de la cuenta de Expo + un formulario de inscripción |
| Captura de Play Console con los testers | Página Members de expo.dev + respuestas del formulario |
| Acceso a producción | Versión final publicada en el mismo enlace del Snack, con un release en el repositorio; para una tienda real más adelante: EAS Build y EAS Submit |

## 2. Prueba cerrada con Expo Go

1. **Antes de invitar:** cada tester crea una cuenta gratuita en expo.dev y te da su correo o usuario.
2. Invita a cada tester como miembro (expo.dev → la cuenta → Members) con el rol más bajo disponible. Si la página pide convertir la cuenta en organización, decide con el usuario antes de aceptar.
3. El tester inicia sesión en Expo Go con **su** cuenta y abre el enlace del Snack. Sin ser miembro verá "This playground belongs to …" y, si toca "open one of your own", un Snack vacío.
4. Respaldo: la vista web del Snack en el navegador (no cuenta como prueba en Expo Go; anótalo).
5. Formulario de inscripción: nombre o apodo, tipo de teléfono, ¿abriste la app en Expo Go?, ¿hiciste un pedido de prueba?, comentarios. Sin recoger correos. Cruza las respuestas con los comentarios: un tester puede marcar "sí, abrí la app" y contar en los comentarios que lo hizo en el navegador.
6. Defectos: un issue por hallazgo con la plantilla del skill; al corregir, cierra el issue con la versión y pide al tester que confirme. Guarda su confirmación (captura del mensaje, sin datos personales) como evidencia.

## 3. Evidencias para la entrega

- Captura de la cuenta de expo.dev con el proyecto.
- Captura de Members con los testers.
- Capturas del formulario (resumen) y de las confirmaciones.
- Captura del Snack guardado con la versión final ("envío a producción") y el release del repositorio.
