# Pruebas y seguridad

## Pruebas automatizadas (mínimo 5)
Cada prueba se nombra con la historia y el criterio que verifica: `HU-03 C2: deshabilita Confirmar con carrito vacío`.

Cobertura mínima sugerida:
1. Una validación de formulario (dato inválido muestra error).
2. Un flujo principal renderiza los datos esperados (con el servicio simulado/mock).
3. El estado vacío de una lista.
4. El manejo de error de red.
5. Una función pura de `utils/` (cálculo de totales, formato, etc.).
6. La función inteligente: respuesta válida y respuesta con error (mock de la API).

Herramientas: Ruta A → Vitest + @testing-library/react; Ruta B → Jest + @testing-library/react-native.

## Plan de pruebas manual (si no se puede automatizar)

| ID | Historia/criterio | Pasos | Resultado esperado | Resultado obtenido | Estado |
|---|---|---|---|---|---|

Casos límite que siempre se prueban: sin conexión, campos vacíos, textos muy largos, caracteres especiales, rotar la pantalla, salir y volver, cerrar y reabrir (persistencia), sesión expirada.

## Lista de verificación de seguridad

| # | Verificación | Cómo comprobar |
|---|---|---|
| 1 | No hay claves secretas en el código del cliente | `python3 scripts/revisar_secretos.py app/` |
| 2 | `.env` no está en el repositorio | `git ls-files | grep .env` solo muestra `.env.example` |
| 3 | RLS activado en todas las tablas con datos de usuario | Panel de Supabase → Authentication → Policies |
| 4 | Un usuario no puede ver datos de otro | Probar con dos cuentas |
| 5 | La app solo pide los permisos que usa (cámara, ubicación...) | Revisar manifest / `app.json` |
| 6 | Se usan solo datos ficticios en pruebas | Revisar datos de semilla |
| 7 | Todo el tráfico es HTTPS | URL de despliegue y de APIs |
| 8 | El contenido de IA está etiquetado y es corregible | Revisión visual |
| 9 | Se limita el uso de la API de IA (por usuario o por minuto) | Revisar la Edge Function |
| 10 | El usuario puede borrar su cuenta o pedir el borrado | Probar el flujo |
| 11 | Las dependencias no tienen vulnerabilidades críticas | `npm audit --omit=dev` |

Registra en `docs/revision-seguridad.md` cada punto como Cumple / No cumple / No aplica, con evidencia.

## Herramientas según la ruta (agregado en v1.2.0)

| Qué probar | Ruta A0 (sin compilación) | Ruta A / B |
|---|---|---|
| Lógica pura (`js/core/`) | `node --test` (incluido en Node, sin instalar nada) | Vitest / Jest |
| Esquema SQL y RLS | `bash scripts/probar_sql_local.sh schema.sql pruebas.sql` | Igual |
| Flujos completos por perfil | Playwright o una prueba manual guiada con capturas | Igual |
| Secretos | `python3 scripts/revisar_secretos.py app/` | Igual |
| Instalabilidad PWA | `python3 scripts/verificar_pwa.py app/` | — |

Casos de seguridad que siempre se prueban con la base de datos: una clienta no ve pedidos ajenos, no puede cambiar su rol, no puede insertar pedidos directamente (solo por la función), no puede cambiar estados; el personal no puede quitar a la última administradora; cancelar devuelve el stock.
