# Lista de verificación — Google Play

> Las reglas de las tiendas cambian. Antes de empezar, verifica los requisitos vigentes en la ayuda oficial de Play Console y anota la fecha de verificación en `docs/publicacion.md`.

## 1. Cuenta
- [ ] Cuenta de desarrollador creada (pago único de USD 25) y verificación de identidad completada.
- [ ] Tipo de cuenta anotado: **personal** u **organización**.
- [ ] Si es personal y fue creada después del 13 de noviembre de 2023: se necesita **prueba cerrada con al menos 12 testers inscritos durante 14 días continuos** antes de pedir acceso a producción. Las cuentas de organización no tienen este requisito.

## 2. Compilación firmada
- [ ] Identificador único del paquete definido (`com.empresa.app`) y que no cambiará.
- [ ] `versionCode` incrementado en cada subida; `versionName` legible (1.0.0).
- [ ] Archivo **.aab** generado (EAS Build en Ruta B; PWABuilder/Bubblewrap en Ruta A).
- [ ] Firma de la app por Google Play activada; clave de subida guardada de forma segura.
- [ ] Nivel de API de destino (targetSdk) igual o superior al mínimo que exige Google este año.

## 3. Contenido de la app (Play Console → Política)
- [ ] URL de la política de privacidad.
- [ ] Acceso a la app: si hay inicio de sesión, credenciales de prueba para los revisores.
- [ ] Anuncios: sí / no.
- [ ] Clasificación de contenido (cuestionario IARC).
- [ ] Público objetivo y edad.
- [ ] **Seguridad de los datos:** qué datos se recogen, si se comparten, si se cifran en tránsito y si el usuario puede pedir su borrado (debe coincidir con la política de privacidad).
- [ ] Declaración de IA generativa si la app genera contenido con IA.

## 4. Ficha de la tienda
- [ ] Nombre de la app (≤ 30 caracteres).
- [ ] Descripción corta (≤ 80 caracteres).
- [ ] Descripción larga (≤ 4000 caracteres).
- [ ] Ícono 512 × 512 px PNG.
- [ ] Gráfico destacado 1024 × 500 px.
- [ ] Mínimo 2 capturas de pantalla de teléfono.
- [ ] Categoría y datos de contacto (correo).

## 5. Prueba cerrada
- [ ] Pista de prueba cerrada creada y versión subida.
- [ ] Lista de testers (correos de Google o Grupo de Google) cargada.
- [ ] Enlace de inscripción compartido; cada tester acepta y **descarga desde Google Play**.
- [ ] Captura de Play Console con el número de testers inscritos y fecha de inicio.
- [ ] Los testers usan la app durante los 14 días (no solo instalarla) y envían comentarios.
- [ ] Se publica al menos una versión corregida durante la prueba.

## 6. Acceso a producción
- [ ] Después de los 14 días: Panel → "Solicitar acceso a producción"; responder preguntas sobre la prueba, la app y su preparación.
- [ ] Captura de la solicitud enviada. La revisión puede tardar hasta 7 días.
- [ ] Al aprobarse: crear versión en producción y enviar a revisión.

## 7. Evidencias para el informe
Capturas con fecha de: cuenta creada, prueba cerrada activa, testers inscritos, solicitud de producción, app publicada y enlace público.
