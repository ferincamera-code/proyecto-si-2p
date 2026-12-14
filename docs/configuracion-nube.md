# Guía paso a paso, sin terminal: GitHub, Expo Snack, Supabase, Gemini y la política publicada

**Marielisa App (Expo SDK 54)** · 06/12/2026, actualizada el 07/12/2026 con lo aprendido al configurarla y el 13/12/2026 para la versión 2.1.0 (sección 10) · Todo se hace desde el navegador, salvo la alternativa opcional del paso 3 (túnel), que necesita un computador con Node. Tiempo estimado: 60 minutos.
Los nombres de los botones pueden cambiar un poco; si no encuentran uno, busquen la palabra en negrita.

**Orden recomendado:** 1) subir el proyecto a GitHub → 2) abrir la app en **Expo Snack** en **modo demostración** (ya se puede ver con Expo Go) → 3) *(opcional)* túnel para una clase → 4) publicar la política de privacidad → 5) crear la base en Supabase → 6) Gemini y la función del asistente → 7) conectar la app a Supabase → 8) probar.

---

## 1. Subir el proyecto a GitHub (web)

1. Descarguen y descompriman `proyecto-si-2p-main.zip`.
2. **El repositorio debe ser público** (la app toma de él las fotos de respaldo y Cloudflare publica la política): en GitHub → **Settings** → **General** → al final, **Change visibility** → **Public**. (En el proyecto no hay claves secretas; la revisión de seguridad lo comprueba.)
3. **Borren la carpeta de la PWA**, que ya no se usa: abran la carpeta `app` en GitHub → botón **⋯** (arriba a la derecha) → **Delete directory** → **Commit changes**. Si su GitHub no muestra esa opción, abran cada archivo de `app/` y usen **⋯ → Delete file**. Hagan lo mismo con `tests-e2e/recorrido_por_perfil.py`. (Su código sigue en el historial de GitHub.)
4. **Add file** → **Upload files** → arrastren desde la carpeta descomprimida: `mobile`, `tests`, `tests-e2e`, `web`, `docs`, `supabase`, `skill`, `package.json`, `wrangler.jsonc`, `.gitignore` y `README.md`. GitHub conserva las subcarpetas y reemplaza los archivos que ya existían.
5. En **Commit changes** escriban `feat: app con Expo SDK 54 (Ruta B)` → **Commit changes**.
6. **El workflow de pruebas** (`.github/workflows/pruebas.yml`) cambió: ábranlo en GitHub → lápiz (**Edit this file**) → borren todo y peguen el contenido nuevo del zip → **Commit changes**. (Las carpetas que empiezan con punto no siempre se pueden arrastrar.)
7. Pestaña **Actions** → "Pruebas de Marielisa App": los dos trabajos (`pruebas` y `recorrido`) deben terminar en verde ✔ (3–6 minutos). En el resultado de `recorrido`, abajo, está el archivo **capturas-recorrido** con las 31 pantallas.

## 2. Abrir la app en Expo Snack y en el teléfono (modo demostración)

### 2.1 Subir el proyecto a Snack *(actualizado el 07/12/2026)*
> **Import git repository está deshabilitado en Snack** ("Git imports have been temporarily disabled"). Por eso el código se sube arrastrando los archivos. Snack y GitHub quedan como **dos copias**: cada cambio se hace en los dos lugares (paso 2.4).

1. Creen una cuenta gratuita en **expo.dev** (**Sign up**); la usarán en Snack y en Expo Go. *(Por indicación del profesor, esta cuenta reemplaza a la de Google Play.)*
2. En GitHub: **Code → Download ZIP** y descompriman. Abran la carpeta `mobile`.
3. Abran **snack.expo.dev**, inicien sesión y creen un Snack nuevo (**+ New Snack**).
4. **Antes de subir nada**, borren los archivos de ejemplo del Snack (clic derecho o ⋮ → **Delete**): `components`, `assets` y `README.md`. `App.js` no se puede borrar: se reemplaza en el paso 6. *(Si no se borran, Snack renombra los nuevos como `App 1.js` o `assets 1` y la app sigue usando los de ejemplo.)*
5. Seleccionen todo el contenido de `mobile` (**Cmd + A**) y arrástrenlo al panel de archivos de Snack. Debe decir "79 files imported successfully".
6. Abran `App.js` y `package.json` en Snack y comprueben que sean los de la app (`// Marielisa App…` y `"name": "marielisa-app"`). Si no, ábranlos en GitHub → **Raw** → copiar todo → pegar en Snack.
7. Abajo, en el selector de versión, elijan **Expo SDK 54.0.0**. Si Snack ofrece **agregar o corregir dependencias**, acepten (no acepten actualizaciones a otro SDK).
8. Pónganle nombre `marielisa-app` y **Save**. Queda la dirección fija `https://snack.expo.dev/@ferincamera/marielisa-app`.

### 2.2 Abrirla con Expo Go
1. En cada teléfono, instalen **Expo Go** desde la App Store o Google Play (es la versión para SDK 54).
2. En Snack, a la derecha, elijan la pestaña **My Device** (o **Expo Go**): aparece un **QR**.
   - **iPhone:** escaneen el QR con la **cámara** y toquen el aviso para abrir en Expo Go.
   - **Android:** abran **Expo Go** → **Scan QR code**.
3. La app abre en el **catálogo** con la marca **DEMO**. Toquen **Ingresar** y, en "Modo demostración", un perfil (administradora, vendedora, encargada o clienta) y **Ingresar** (contraseña `demo1234`). También pueden crear una cuenta de clienta y hacer un pedido completo. Para recuperar contraseña en la demostración, el código es `123456`.

### 2.3 Que las compañeras la abran a cualquier hora
- Compartan la dirección guardada (`https://snack.expo.dev/@su-cuenta/marielisa-app`): al abrirla en el teléfono, Snack ofrece **abrir en Expo Go**; desde un computador muestra el QR para escanear. No hace falta que ustedes tengan Snack abierto.
- Dentro de Expo Go, los proyectos abiertos quedan en **Recently opened** para volver a entrar.
- Pueden pegar el QR o el enlace en la presentación o en el aula virtual.

### 2.4 Cuando cambien algo
Como Snack no se sincroniza con GitHub, hagan **cada cambio en los dos lugares**: en GitHub (lápiz → **Commit changes**, o **Upload files** con las mismas carpetas) y en Snack (abrir el archivo en GitHub → **Raw** → copiar → pegar en el mismo archivo de Snack → **Save**). Los teléfonos ven la versión nueva al volver a abrirla (en Expo Go, sacudan el teléfono → **Reload**).

> Snack también muestra una vista **Web** a la derecha: sirve para mirar rápido, pero la prueba que vale es en Expo Go.

## 3. *(Opcional)* Sesión de prueba en clase con `npx expo start --tunnel`

Sirve si Snack falla o si quieren ver los cambios al instante. **Necesita un computador** (del laboratorio) con **Node.js LTS** (nodejs.org) e internet; los teléfonos pueden estar en cualquier red.

1. Descarguen el repositorio: en GitHub → **Code** → **Download ZIP** → descompriman.
2. Abran una terminal en la carpeta `mobile` (Windows: en el Explorador, escriban `cmd` en la barra de dirección; Mac: clic derecho en la carpeta → **Nueva terminal en la carpeta**).
3. Instalen las dependencias: `npm install`
4. Ajusten las versiones a SDK 54 por si alguna quedó distinta: `npx expo install --fix`
5. Inicien con túnel: `npx expo start --tunnel`. La primera vez pregunta si instala `@expo/ngrok`: respondan **Y**. (En Windows, si el túnel no conecta, permitan ngrok en el antivirus o firewall.)
6. Aparece un **QR** en la terminal: escanéenlo como en el paso 2.2. Con el túnel la carga es más lenta que en Snack.
7. Para terminar, `Ctrl + C` en la terminal. Mientras la terminal esté abierta, los teléfonos pueden entrar; al cerrarla, ya no.

## 4. Publicar la política de privacidad (URL pública para el Avance 2)

La política está en `web/privacidad.html` y la app muestra el mismo texto.

**Publicada:** https://proyecto-si-2p.ferincamera.workers.dev/privacidad.html (versión 1.0; contacto por Instagram @marielisa.ec; plazos 1 y 2 años).

**Si ya tienen el proyecto en Cloudflare** (con `wrangler.jsonc`): no hagan nada más; al subir el `wrangler.jsonc` nuevo, Cloudflare publica la carpeta `web`. En 1–2 minutos, abran `https://SU-PROYECTO…/privacidad.html` (la misma dirección de antes más `/privacidad.html`).

**Si es la primera vez:**
1. Cuenta gratuita en **dash.cloudflare.com** → **Workers & Pages** → **Create application** → **Import a repository** (o pestaña **Pages** → **Import an existing Git repository**).
2. **Connect GitHub** → elijan el repositorio → con `wrangler.jsonc` en la raíz, Cloudflare toma la carpeta `web` sola; si pide datos: **Build command** vacío (o `exit 0`) y **Build output directory** = `web`.
3. **Deploy** → anoten la dirección y abran `…/privacidad.html`.

**Después:** copien esa dirección en `mobile/src/config.js` → `PRIVACY_URL: 'https://…/privacidad.html'` (lápiz en GitHub → **Commit changes**) y reimporten en Snack. La app mostrará "Abrir la versión publicada en la web" debajo de la política.

**Completar la política:** el número de WhatsApp, el correo y los plazos marcados **[por confirmar]** se cambian en **dos archivos**: `web/privacidad.html` y `mobile/src/content/privacyPolicy.js`. Si quedan distintos, la prueba automática "la política de la app es el mismo texto…" falla en **Actions** y les dice dónde.

## 5. Crear la base de datos en Supabase (sin cambios respecto de la versión anterior)

### 5.1 Proyecto
1. **supabase.com** → **Start your project** (inicien sesión con GitHub). *(Proyecto creado el 06/12/2026: `marielisa-app`, región São Paulo, plan Free.)*
2. **New project**: nombre `marielisa-app`, una contraseña de base de datos fuerte (guárdenla) y la región más cercana (São Paulo o East US). Plan **Free**. Esperen 1–2 minutos.

### 5.2 Tablas, reglas y funciones
1. **SQL Editor** → **New query**.
2. En GitHub abran `supabase/schema.sql` → **Copy raw file** → péguenlo completo → **Run**.
3. Debe decir **Success. No rows returned**. Ejecútenlo **una sola vez**. Si ya tenían una versión anterior, creen un proyecto nuevo o ejecuten primero `supabase/borrar_todo.sql`.
4. En **Table Editor** deben aparecer las 12 tablas, cada una con **RLS enabled**.
5. En **Storage**: `product-photos` (público) y `payment-proofs` (**privado**). Si `payment-proofs` aparece público: **Edit bucket** → desactiven **Public bucket**.

### 5.3 Inicio de sesión y código para recuperar la contraseña
1. **Authentication** → **Sign In / Providers**:
   - **Email** activado.
   - **Allow new users to sign up**: **activado** (las clientas crean su cuenta; toda cuenta nueva nace como clienta).
   - **Confirm email**: **desactivado** (HU-02 C1, `SUPUESTO`). Si aparecen cuentas falsas, actívenlo.
2. **Plantilla de recuperación de contraseña: no se puede editar en el plan gratuito.** Desde el 03/06/2026, los proyectos gratuitos que usan el correo de Supabase no pueden cambiar las plantillas (para enviar el código de 6 dígitos que pide la app) y ese correo solo llega a direcciones del equipo del proyecto. **Mientras tanto:** si una trabajadora olvida su contraseña, la administradora se la cambia en **Authentication → Users → ⋮ → Reset password / Update user**. La recuperación con código funciona completa en el modo demostración (código `123456`). **Para producción:** configurar un SMTP propio (**Authentication → Emails → SMTP Settings**, por ejemplo con Gmail y una contraseña de aplicación) y luego editar la plantilla **Reset Password** con `Tu código para crear una contraseña nueva en Marielisa App es: {{ .Token }}`.
3. **URL Configuration:** ya no es necesario configurarla para la app.

> El servicio de correo gratuito de Supabase envía pocos correos por hora; alcanza para probar. Para uso real conviene configurar un SMTP propio (**Authentication → Emails → SMTP Settings**).

### 5.4 Crear al personal y asignar perfiles
1. **Authentication** → **Users** → **Add user** → **Create new user**: correo y contraseña de cada trabajadora; marquen **Auto Confirm User**.
2. **SQL Editor** → **New query** → una línea por persona → **Run**:

```sql
update public.profiles p set role = 'admin',     full_name = 'Marielisa (propietaria)' from auth.users u where u.id = p.id and u.email = 'correo-admin@ejemplo.com';
update public.profiles p set role = 'seller',    full_name = 'Nombre Vendedora'        from auth.users u where u.id = p.id and u.email = 'correo-vendedora@ejemplo.com';
update public.profiles p set role = 'inventory', full_name = 'Nombre Encargada'        from auth.users u where u.id = p.id and u.email = 'correo-inventario@ejemplo.com';
```

3. Revisar: `select u.email, p.full_name, p.role, p.active from public.profiles p join auth.users u on u.id = p.id;`
4. Desactivar a alguien: `update public.profiles p set active = false from auth.users u where u.id = p.id and u.email = '…';`

### 5.5 Catálogo inicial con las fotos de Marielisa (recomendado)
1. **Storage** → `product-photos` → **Create folder** → `products` → **Upload files** con las 16 fotos de `mobile/assets/productos/` (en GitHub: abrir cada foto → **Download raw file**). Los nombres deben quedar iguales.
2. **SQL Editor** → pegar `supabase/catalogo_inicial.sql` → **Run**: **16 prendas y 48 variantes** con stock 0.
3. En la app, la encargada registra el stock real con **± Stock** → **Ingreso** y corrige precios, tallas o colores en **Editar prenda**.

### 5.6 Datos para la app
**Project Settings** → **API Keys**: copien la **Project URL** (`https://xxxx.supabase.co`) y la **Publishable key** (`sb_publishable_…`) o, si solo hay claves *legacy*, la **anon public**. **Nunca** la *secret* ni la *service_role*.

## 6. Gemini y la función del asistente (sin cambios)

### 6.1 Clave de Gemini
1. **aistudio.google.com** → **Get API key** → **Create API key** → copien la clave.
2. No activen la facturación: el nivel gratuito alcanza para el MVP.
3. Confirmen que exista un modelo **Flash-Lite**; la función usa `gemini-flash-lite-latest` por defecto.

### 6.2 Edge Function `assistant`
1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor** → nombre `assistant`.
2. Peguen todo `supabase/functions/assistant/index.ts` → **Deploy function**.
3. **Edge Functions** → **Secrets** → **Add new secret**:

| Nombre | Valor | ¿Obligatorio? |
|---|---|---|
| `GEMINI_API_KEY` | la clave de AI Studio | Sí |
| `GEMINI_MODEL` | otro modelo Flash-Lite, solo si el alias no funciona | No |

   **No configuren `ALLOWED_ORIGIN`** (era para la página web): la app de Expo Go no es una página. La función igual exige la sesión de una trabajadora y el límite diario.
4. Dejen activada la verificación de JWT. Si el asistente responde siempre "sin IA" y en **Logs** hay errores 401, desactiven **Verify JWT**: la función verifica la sesión por su cuenta.

**La clave de Gemini va solo aquí.** Nunca en `mobile/`, en Snack ni en GitHub.

## 7. Conectar la app a Supabase

1. En GitHub abran `mobile/src/config.js` → lápiz (**Edit this file**).
2. Cambien:

```js
  DEMO: false,
  SUPABASE_URL: 'https://xxxx.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_…', // la publishable o la anon
```

3. **Commit changes** → `feat: conectar con Supabase` → y el mismo cambio en Snack (`src/config.js` → **Save**, paso 2.4). *(Conectada el 06/12/2026 con el proyecto `vciexxlxermrevotbxnc`; la clave publishable es pública por diseño: la seguridad la dan las reglas RLS.)*
4. Para volver a la demostración, cambien solo `DEMO: true`.

## 8. Comprobar que todo funciona

1. Abran la app en Expo Go (Reload). Ya no debe aparecer **DEMO**.
2. Administradora → aceptar la política → **Más → Ajustes** (envío y datos bancarios) → **Inventario → + Prenda** con **Tomar foto** o **Elegir foto**, tallas y colores → **± Stock** → Ingreso.
3. En otro teléfono, sin sesión: catálogo → prenda → **Agregar al carrito** → **Carrito** → **Inicia sesión para pedir** → **Crear cuenta de clienta** → confirmar el pedido → **Subir comprobante** (una captura).
4. Vendedora: **Inicio** muestra "pedidos por verificar" → **Pago confirmado** → **Marcar como enviado** → **Marcar como entregado**. En **Ventas** aparece la venta del canal **App**.
5. **Asistente** → "¿Cuántos … quedan en talla M?": la respuesta dice **Generado por IA**.
6. **¿Olvidaste tu contraseña?**: con Supabase en el plan gratuito no llega el código (paso 5.3.2); pruébenlo en el modo demostración.
7. Completen la tabla de la sección 4 de `docs/plan-pruebas.md` con un Android y un iPhone.

### Si algo falla

| Síntoma | Qué revisar |
|---|---|
| Snack: "Git imports have been temporarily disabled" | Suban los archivos arrastrándolos (paso 2.1). |
| Aparecen `App 1.js` o `assets 1` | No se borraron los archivos de ejemplo antes de subir: borren el de ejemplo y renombren el nuevo (paso 2.1.4). |
| Expo Go: "No default export of 'index.js' to render" | Borren `index.js` en Snack y la línea `"main"` de `package.json`: Snack arranca desde `App.js`. |
| "Invalid supabaseUrl: Provided URL is malformed" | Quiten `react-native-url-polyfill` de `package.json` y de `src/services/supabaseLib.js` (Expo SDK 54 ya trae `URL`). |
| En el iPhone salen letras en lugar de las fotos | La app las busca en GitHub (`PHOTOS_URL` en `config.js`): el repositorio debe ser público. |
| Expo Go: "Project is incompatible with this version of Expo Go" | El Snack no está en SDK 54: cámbienlo abajo en Snack (paso 2.1.5) y guarden. |
| Snack marca un paquete con error de versión | Usen el botón de Snack para corregir la versión (paso 2.1.6). |
| "No se pudo iniciar la app · Falta configurar SUPABASE_URL…" | `mobile/src/config.js`: los dos valores entre comillas y `DEMO: false`. |
| "Correo o contraseña incorrectos" con datos correctos | En **Authentication → Users**, que exista y esté confirmada. |
| Una trabajadora entra y ve el catálogo de clientas | Falta asignarle su perfil (paso 5.4). |
| El correo de recuperación no trae código | Plan gratuito sin SMTP propio: la plantilla no se puede editar (paso 5.3.2). |
| "El código no es válido o ya venció" | Pidan otro código y úsenlo en la hora siguiente; si pidieron varios, vale el último. |
| No se puede subir el comprobante o una foto | Permitir el acceso a fotos o cámara en los ajustes del teléfono (Ajustes → Expo Go). Bucket `payment-proofs` creado (5.2.5). Imagen de hasta 5 MB. |
| El asistente siempre responde "sin IA" | **Edge Functions → assistant → Logs**: 400/403 = clave; 404 = modelo (`GEMINI_MODEL`); 401 = paso 6.2.4. |
| "Llegaste al límite de consultas de hoy" | Se usaron las 30 consultas del día; se reinicia a medianoche. |
| La app no muestra los cambios | Hacer el cambio también en Snack (2.4) y, en Expo Go, sacudir → **Reload**. |
| Supabase dice que el proyecto está pausado | Proyecto gratuito sin uso por una semana: **Restore project**. |

## 9. Después (Etapa 6)

- Política completada y publicada el 06/12/2026: https://proyecto-si-2p.ferincamera.workers.dev/privacidad.html
- Configurar un SMTP propio para la recuperación de contraseña por correo (paso 5.3.2).
- **Si más adelante piden Google Play:** con Expo se genera el archivo de la tienda con **EAS Build** (expo.dev, plan gratuito con cola) y se sigue `skill/mobile-app-builder/references/checklist-google-play.md`. Una cuenta personal de Play Console exige una prueba cerrada con 12 testers durante 14 días.

## 10. Actualizar a la versión 2.1.0 (13/12/2026)

Hallazgos de la prueba cerrada: asistente de la clienta (HU-21), "Contactar a Marielisa", bloqueo tras 5 contraseñas incorrectas, carrito y logo en la cabecera del Catálogo y política de privacidad 1.1. **Orden: primero la base, luego la función, al final la app** (así la app nueva nunca llama a una función vieja).

1. **Base de datos:** Supabase → **SQL Editor** → **New query** → peguen todo `supabase/actualizacion-2.1.0.sql` → **Run**. Debe decir **Success. No rows returned**. Si lo ejecutan dos veces no pasa nada. *(No vuelvan a ejecutar `schema.sql`: borraría la base.)*
2. **Comprobar:** en una consulta nueva, `select key, value from settings where key in ('customer_ai_daily_limit', 'privacy_version');` debe mostrar `10` y `1.1`.
3. **Edge Function:** **Edge Functions** → `assistant` → pestaña **Code** (o **Edit function**) → borren todo, peguen `supabase/functions/assistant/index.ts` de la versión 2.1.0 → **Deploy**. Los secretos (`GEMINI_API_KEY`) no cambian.
4. **GitHub:** suban los archivos cambiados del zip en sus mismas carpetas (**Add file → Upload files**). Cloudflare publica sola la política 1.1 (`web/privacidad.html`).
5. **Snack:** reemplacen los archivos de la lista de cambios (pegando el contenido completo de cada uno) y creen `src/core/customerAssistant.js`, `src/core/loginGuard.js` y `src/screens/CustomerAssistantScreen.js` → **Save**.
6. **Probar con Expo Go:**
   - Al entrar, cada cuenta vuelve a aceptar la política (versión 1.1).
   - Como clienta: pestaña **Asistente** → "¿Hay Date Night Dress en talla M?" (etiqueta **Generado por IA**), "¿Cómo va mi pedido?" y "¿A qué hora abren?" (debe decir "No tengo esa información" y mostrar **Contactar a Marielisa**).
   - Como vendedora: el asistente del personal responde igual que antes y no aparece la pestaña de la clienta.
   - En Ingresar, 5 contraseñas incorrectas seguidas muestran "Demasiados intentos. Espera 1 minuto."
7. **Límite de las clientas:** para cambiarlo, `update settings set value = '15' where key = 'customer_ai_daily_limit';` en el SQL Editor.

| Síntoma | Qué revisar |
|---|---|
| La clienta ve "No tienes acceso al asistente" | Falta el paso 1 (la base todavía tiene la regla anterior: solo personal). |
| La clienta siempre recibe "respuesta calculada sin IA" | Falta el paso 3 o en **Logs** de la función hay errores; con la función anterior la clienta no tiene contexto. |
| Todas deben aceptar la política otra vez | Es lo esperado: la versión 1.1 explica el asistente de la clienta (D83). |
