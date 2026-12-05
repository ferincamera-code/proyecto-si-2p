# Bitácora de uso de IA

Agente usado: Claude (Opus 5.5)   Skill: mobile-app-builder (v1.2.0 al usarlo; v1.3.0 tras aplicar las mejoras de esta bitácora)

## Antecedentes: creación y pruebas del skill (4 de diciembre de 2026)

| Paso | Qué se hizo | Evidencia |
|---|---|---|
| Creación v1.0.0 | Con Claude, en una conversación aparte, se leyó el enunciado y se escribió el skill genérico: `SKILL.md` con las 6 etapas, `references/`, `assets/` y `scripts/`. El equipo pidió que sirviera para **cualquier negocio**, no solo para Marielisa. | `skill/mobile-app-builder/CHANGELOG.md` |
| Mejora v1.1.0 | Idea del equipo: que la Etapa 1 pida enlaces de referencia del negocio (web, redes, Maps), opcionales. | `CHANGELOG.md` |
| Prueba de activación | En un chat nuevo, con el skill instalado, se pidió una app sin mencionar el skill: se cargó solo ("Cargó habilidad mobile-app-builder"), pidió enlaces e hizo 4 preguntas. Claude también leyó su memoria de conversaciones anteriores y sugirió a Marielisa. | `evidencia/01`, `02` y `03` |
| Prueba de skill genérico | Chat nuevo: "Quiero crear una app para una cafetería pequeña…". El skill se activó y adaptó las preguntas a la cafetería, sin mencionar ropa ni a Marielisa. | `evidencia/04` |
| Mejora v1.2.0 | Se agregó la ruta "PWA sin compilación" para equipos que trabajan solo desde la web de GitHub, el modo demostración, el patrón de contexto precalculado para la IA y la prueba local del SQL. Estas lecciones salieron de un **prototipo de app hecho a mano** en la conversación de creación, siguiendo el skill sin activarlo. Ese prototipo **no se entrega**: la app oficial la construirá el skill en la Etapa 4. | `CHANGELOG.md` |
| Uso real (esta bitácora) | Las etapas 1 a 3 se hicieron con el skill activado en un chat nuevo. El skill cargó automáticamente y el equipo revisó cada entregable. | `evidencia/05` y filas 1–7 |

> **Aclaración:** en la conversación de creación también se redactó a mano una primera versión de los documentos de las etapas 1 a 3, siguiendo los pasos del skill sin que estuviera activado. Esa versión se descartó y se reemplazó por la de esta bitácora, hecha con el skill activado, para que el Avance 1 sea evidencia real del uso del skill.

| # | Fecha | Etapa | Prompt (resumen o texto) | Qué produjo el agente | ¿Error del agente? | Qué se corrigió y por qué | Tiempo ahorrado / invertido |
|---|---|---|---|---|---|---|---|
| 1 | 2026-12-04 | 1. Descubrimiento | "Quiero crear una app para Marielisa Taller de Modas…" y respuestas sobre el negocio, el problema, los perfiles, los datos personales, las métricas y la función de IA, con enlaces a la web, Instagram y Google Maps. | Revisó la web (categorías, precios, dirección, horarios y color de marca; Instagram y Maps bloquearon el acceso automático) y redactó `caso-negocio.md` con una métrica principal medible y los supuestos marcados. | Sí | El equipo revisó el borrador y encontró dos problemas. (1) El hosting elegido, GitHub Pages, no permite tiendas en línea, así que se cambió a Cloudflare Pages (ver Error 1). (2) El caso ocupaba casi 3 páginas y el límite es 2, así que se resumió (ver Error 2). También se confirmaron datos que estaban como supuestos: 15 trabajadores y la transferencia como único medio de pago. | ~10 min invertidos (estimado por la hora de los mensajes, 23:50–23:57). Estimamos que redactar el caso a mano nos habría tomado unas 2 horas. |
| 2 | 2026-12-04 | 1. Descubrimiento | "En tus referencias dice que GitHub Pages solo publica la raíz o /docs y que no está pensado para comercio. ¿No conviene otra opción?" | Revisó los términos de GitHub Pages, Vercel, Netlify y Cloudflare Pages y recomendó Cloudflare Pages. Actualizó el caso de negocio. | Corrección del Error 1 | Se cambió el hosting a Cloudflare Pages, cuyo plan gratuito permite uso comercial y publicar la carpeta `app/`. | ~5 min invertidos (estimado por la hora de los mensajes, 23:57–00:01). |
| 3 | 2026-12-05 | 1. Descubrimiento | "El caso solo puede tener una extensión de 2 páginas." Luego: "Hay 15 trabajadores y medio de pago transferencia." | Resumió el caso de unas 1.200 a unas 820 palabras, comprobó que ocupa 2 páginas al convertirlo a PDF y reemplazó los supuestos por los datos confirmados. | Corrección del Error 2 | La tabla de la función inteligente pasó a viñetas y la justificación del hosting se movió a `decisiones.md` (Etapa 4). Se quitaron los supuestos ya confirmados. | ~5 min invertidos (estimado por la hora de los mensajes, 00:01–00:06). |
| 4 | 2026-12-05 | 2. Requisitos | "Aprobado el caso de negocio… Sigamos con la etapa 2: escribe las historias de usuario del MVP. Necesitamos mínimo 8, cada una con criterios Dado/Cuando/Entonces y al menos un criterio de error o caso límite. Incluye historias para la función inteligente (alertas, recomendaciones y asistente), para borrar la cuenta y para la privacidad; la cédula debe ser opcional. Marca cuáles son Must para el MVP." | `historias-usuario.md`: 4 roles, 20 historias (16 Must, 3 Should, 1 Could) y una lista Won't. Cada historia tiene de 2 a 6 criterios con al menos un caso de error o límite. Incluye cédula opcional con validación (HU-02), alertas (HU-12), recomendaciones (HU-13), asistente con respaldo sin IA (HU-14), privacidad (HU-15) y borrado de cuenta (HU-16), además de una tabla que relaciona las historias con las métricas. | Sí (ver Errores 3 y 4) | El equipo revisó el borrador: (1) el MVP de 16 historias Must suma 15 días y no cabe en el plazo; (2) la tabla de métricas asociaba criterios que no evitan pedidos duplicados. Ver fila 5. | **Inicio:** 00:13 · **Fin:** 00:15 (redacción del agente, ~2 min) |
| 5 | 2026-12-05 | 2. Requisitos | "Si sumo las estimaciones de las 16 historias Must da unos 15 días… deja como Must solo lo indispensable para resolver el problema de inventario y ventas… En la tabla de métricas, HU-02 criterio 4 trata de cuentas duplicadas y HU-06 criterio 3 de stock agotado… Corrige la tabla." | Repriorizó a 9 historias Must (7,5 días-persona) y pasó 7 a Should, con una tabla que explica cada cambio. Ajustó HU-10, HU-11, HU-14 y HU-15 para que no dependan de las cuentas de clientas, y corrigió la tabla de métricas, incluidas dos asociaciones erróneas más (HU-14 y HU-12). | Corrección de los Errores 3 y 4 | En el MVP solo el personal usa la app y las ventas de todos los canales se registran en HU-06. Los pedidos de clientas pasan a Should. | **Inicio:** 00:17 · **Fin:** 00:19 (redacción del agente, ~2 min) |
| 6 | 2026-12-05 | 3. Arquitectura y diseño | "Aprobadas las historias. Antes de seguir, actualiza la sección 5 del caso de negocio para que el MVP coincida con la nueva priorización… sin pasar de 2 páginas. Luego sigamos con la etapa 3: mapa de pantallas con la navegación, prototipo de baja fidelidad de cada pantalla del MVP (como imagen o HTML que pueda abrir) y la arquitectura con el modelo de datos. Al final genera el PDF del caso de negocio y actualiza la bitácora con los tiempos." | (1) La sección 5 del caso quedó dividida en fase 1 (MVP) y fase 2, con un ajuste en la sección 6. (2) `mapa-pantallas.md`: 13 pantallas, navegación en Mermaid y tabla de permisos por perfil. (3) `prototipo/index.html` y 14 imágenes PNG en `prototipo/img/`. (4) `arquitectura.md`: Ruta A0, 9 tablas con RLS, funciones del servidor, Edge Function con Gemini, diagramas y riesgos. (5) `caso-negocio.pdf`. | Sí, corregido por el propio agente | Al actualizar la sección 5, el caso pasó a 3 páginas; el agente recortó las secciones 2, 3, 7 y 9 y volvió a verificar que ocupara 2. En el primer PDF las listas salían pegadas al texto y un título quedaba solo al final de la página 1; se corrigió el formato. Falta la revisión del equipo. | **Inicio:** 00:21 · **Fin:** 00:25 (redacción del agente, ~4 min) |
| 7 | 2026-12-05 | 3. Arquitectura y diseño | "En el prototipo, P4 Inicio (vendedora) muestra '3 variantes con stock bajo · Ver', pero en la tabla de permisos la vendedora no tiene acceso a las alertas (P11). Corrige el prototipo o la tabla para que coincidan, regenera las imágenes y actualiza la bitácora, incluyendo el fin de la Etapa 3." | Quitó el aviso de alertas del P4 de la vendedora y aclaró en la nota que solo la administradora y la encargada lo ven. Ajustó la fila de P4 en `mapa-pantallas.md` y regeneró las 14 imágenes. | Corrección del Error 5 | Se corrigió el prototipo y no la tabla: HU-12 define que las alertas son para la administradora y la encargada de inventario, así que la tabla era la correcta. La vendedora sigue viendo lo agotado en P6 y P8. | **Inicio:** 00:30 · **Fin:** 00:31 (~1 min) |


**Etapa 2:** inicio 00:13 · fin 00:21 (aprobación del equipo), 8 min.
**Etapa 3:** inicio 00:21 · fin 00:31, con la corrección del prototipo (10 min).

## Errores del agente analizados

### Error 1: hosting no apto para un negocio con ventas
- **Qué hizo el agente:** en la sección de costos del caso de negocio eligió GitHub Pages para publicar la app. Las condiciones de GitHub no permiten usar Pages como alojamiento de tiendas en línea ni de sitios cuyo fin principal sean las transacciones comerciales, y la app de Marielisa recibe pedidos de clientas. Además, Pages solo publica la raíz o la carpeta `/docs`, y en este proyecto `docs/` guarda la documentación, no la app. El skill ya advertía las dos cosas en `references/arquitectura-y-stack.md`, pero el agente no lo tuvo en cuenta al redactar los costos.
- **Cómo lo detectamos:** revisión del equipo. Al leer las referencias del skill vimos la advertencia sobre GitHub Pages y le preguntamos al agente si convenía otra opción.
- **Corrección aplicada:** el agente revisó los términos vigentes de cada servicio y se cambió el hosting a **Cloudflare Pages**. Su plan gratuito permite uso comercial y no limita el ancho de banda. Se conecta al repositorio desde la web, sin terminal, y en "Root directory" se indica `app`. Se descartó Vercel Hobby porque es solo para uso no comercial, y Netlify quedó como respaldo.
- **Cambio en el skill para que no se repita:** `references/publicacion-pwa.md` recomienda Vercel y presenta GitHub Pages como opción gratuita sin advertir sobre el uso comercial, lo que contradice a `arquitectura-y-stack.md`. Propuesta: recomendar Cloudflare Pages (o Netlify) para apps de negocios que reciben pedidos, dejar Vercel Hobby y GitHub Pages solo para prototipos no comerciales y anotar el cambio en `CHANGELOG.md`.
- **Estado:** aplicado en el skill **v1.3.0** (ver `skill/mobile-app-builder/CHANGELOG.md`).

### Error 2: el caso de negocio superaba las 2 páginas
- **Qué hizo el agente:** redactó un caso de unas 1.200 palabras (casi 3 páginas), aunque el skill indica "máximo 2 páginas" para `caso-negocio.md`.
- **Cómo lo detectamos:** revisión del equipo frente al límite de extensión de la entrega.
- **Corrección aplicada:** se resumió a unas 820 palabras sin quitar ninguna de las 9 secciones. Se verificó que ocupa 2 páginas al convertirlo a un documento de formato estándar.
- **Cambio en el skill para que no se repita:** agregar a la Etapa 1 del `SKILL.md` que el agente compruebe la extensión antes de entregar el caso (unas 850 palabras como máximo).
- **Estado:** aplicado en el skill **v1.3.0** (ver `skill/mobile-app-builder/CHANGELOG.md`).

### Error 3: el MVP no cabía en el plazo y la suma estaba mal
- **Qué hizo el agente:** marcó 16 historias como Must sin comparar el total con el plazo del Avance 2, aunque el skill exige que el MVP quepa en el tiempo disponible. Además, al resumir dijo que el MVP sumaba unos 13 días, cuando la suma correcta de sus propias estimaciones es 15.
- **Cómo lo detectamos:** revisión del equipo, sumando las estimaciones de la tabla.
- **Corrección aplicada:** se dejaron 9 historias Must (7,5 días-persona). Las demás pasaron a Should, cada una con su motivo, en la sección "Cambios de priorización" de `historias-usuario.md`.
- **Cambio en el skill para que no se repita:** en la Etapa 2 del `SKILL.md`, preguntar la fecha de entrega y la cantidad de integrantes antes de priorizar, y sumar las estimaciones de las historias Must, mostrando el cálculo, antes de entregar.
- **Estado:** aplicado en el skill **v1.3.0** (ver `skill/mobile-app-builder/CHANGELOG.md`).

### Error 4: tabla de métricas con historias que no aportan a la métrica
- **Qué hizo el agente:** asoció a "cero pedidos duplicados" el criterio 4 de HU-02 (cuentas duplicadas) y el criterio 3 de HU-06 (stock agotado). Al corregirlo, el agente encontró dos asociaciones más sin justificación: HU-14 en "tiempo por venta" y HU-12 en "errores de inventario".
- **Cómo lo detectamos:** revisión del equipo, leyendo cada criterio citado.
- **Corrección aplicada:** la tabla ahora separa historias Must y Should y explica qué aporta cada una a su métrica.
- **Cambio en el skill para que no se repita:** al relacionar historias con métricas, citar solo criterios cuyo resultado cambie directamente el indicador y explicar en una frase cómo lo hacen.
- **Estado:** aplicado en el skill **v1.3.0** (ver `skill/mobile-app-builder/CHANGELOG.md`).

### Error 5: el prototipo contradecía la tabla de permisos
- **Qué hizo el agente:** en el prototipo de P4 Inicio (vendedora) puso el aviso "3 variantes con stock bajo · Ver", que lleva a P11. Sin embargo, en `mapa-pantallas.md` la vendedora no tiene acceso a las alertas, y HU-12 las asigna a la administradora y a la encargada de inventario.
- **Cómo lo detectamos:** revisión del equipo, comparando cada pantalla del prototipo con la tabla "Qué ve cada perfil".
- **Corrección aplicada:** se quitó el aviso del inicio de la vendedora y se dejó un enlace a Inventario. La nota de P4 explica qué ve cada perfil y se regeneraron las imágenes.
- **Cambio en el skill para que no se repita:** en la Etapa 3, cuando una pantalla cambia según el perfil, prototipar la versión de cada perfil o anotar las diferencias en la nota de la pantalla, y comprobar cada pantalla contra la tabla de permisos antes de entregar.
- **Estado:** aplicado en el skill **v1.3.0** (ver `skill/mobile-app-builder/CHANGELOG.md`).

## Métricas acumuladas
- Horas invertidas con el skill: ~38 min (Etapa 1 ~20 min, Etapa 2 ~8 min, Etapa 3 ~10 min; estimado por la hora de los mensajes)
- Errores del agente detectados por el equipo: 5, y los 5 se convirtieron en mejoras del skill (v1.3.0)
- Costo de APIs y cuentas (USD): 0
- Líneas de código generadas por el agente / corregidas a mano: 0 / 0
