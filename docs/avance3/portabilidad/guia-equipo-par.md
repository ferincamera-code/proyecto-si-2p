<!-- Actualizada el 15/12/2026 con las observaciones O1 a O3 de la prueba de portabilidad -->
# Prueba de portabilidad del skill `mobile-app-builder` · guía para el equipo par

Gracias por probar nuestro skill. El objetivo es ver si **otro equipo, sin nuestra ayuda**, puede usarlo para crear una app mínima para **un negocio distinto de Marielisa**. Toma entre 60 y 90 minutos.

## Lo que necesitan
- Una cuenta de Claude con skills habilitados.
- El archivo `mobile-app-builder.skill` (versión 2.0.0) que les pasamos, o la carpeta `skill/mobile-app-builder/` de https://github.com/ferincamera-code/proyecto-si-2p
- Un negocio real o inventado (una cafetería, una papelería, un gimnasio, un emprendimiento de un compañero…).

## Pasos
1. **Instalar el skill:** en Claude, vayan a la sección de skills y agreguen `mobile-app-builder.skill` (o súbanlo como skill personalizado). Anoten si algo no fue claro.
2. **Abrir un chat nuevo** y escribir un mensaje con **su negocio ya escrito**. El skill se llama **`mobile-app-builder`**. Ejemplo listo para copiar y cambiar:
   > Quiero crear una app móvil para una cafetería pequeña de mi barrio. Usa el skill mobile-app-builder.
3. **Responder las preguntas** que haga el agente (Etapa 1). Pueden inventar datos; si no saben algo, díganlo.
4. **Llegar al menos hasta una app mínima que se pueda abrir** (Etapa 4), con 2 o 3 pantallas. Si el agente propone Expo Go o una página web, sigan su recomendación.
5. **No nos pidan ayuda durante la prueba.** Si se traban, anoten dónde y qué hicieron para seguir.
6. **Llenar la hoja de observaciones** (`hoja-observaciones.md`) y devolvérnosla con 2 o 3 capturas.

## Abrir la app en Expo Go con Snack
- Entren a snack.expo.dev con **su** cuenta de Expo y abran Expo Go con la misma cuenta.
- Suban cada archivo con la ruta que usa el `import`: si `App.js` dice `./core/reservas`, el archivo va en `core/reservas.js` (créenlo escribiendo `core/reservas.js` como nombre).
- No suban los `*.test.js` ni reemplacen el `package.json` de Snack: solo agreguen dependencias con *Add dependency*.

## Qué evaluamos
- Si el skill se activó solo o tuvieron que pedirlo.
- Si las preguntas y los pasos se entendieron.
- Si la app mínima funcionó.
- Qué cambiarían.

Sus observaciones se convierten en cambios del skill y se anotan en su `CHANGELOG.md` con su crédito.
