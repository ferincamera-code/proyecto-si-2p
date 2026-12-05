# Historias de usuario — formato y reglas

## Formato

```markdown
### HU-01 · <Título corto>
**Como** <rol>, **quiero** <acción> **para** <beneficio>.

**Prioridad:** Must | Should | Could | Won't   **Estimación:** S | M | L
**Pantallas:** <se completa en la Etapa 3>

**Criterios de aceptación**
1. **Dado** <contexto>, **cuando** <acción>, **entonces** <resultado observable>.
2. **Dado** <contexto de error o límite>, **cuando** <acción>, **entonces** <resultado>.
```

## Reglas (INVEST)
- **Independiente:** se puede construir sin esperar a otra historia, en lo posible.
- **Negociable:** describe el qué, no el cómo técnico.
- **Valiosa:** el beneficio ("para...") es concreto para el rol.
- **Estimable:** está claro qué hay que construir.
- **Pequeña (Small):** se completa en uno o dos días; si no, divídela.
- **Testeable:** cada criterio se puede comprobar con un sí o un no.

## Reglas para los criterios
- Mínimo 2 por historia; al menos uno cubre un error o caso límite (campo vacío, sin conexión, dato inválido, sin permisos).
- Usa valores concretos ("muestra un mensaje 'Ingresa un correo válido'", "en menos de 3 segundos"), no adjetivos ("rápido", "amigable").
- Nada de detalles de implementación ("se guarda en Supabase") salvo que sea un requisito del negocio.

## Historias obligatorias en todo MVP
1. Registro / inicio de sesión (si la app maneja datos por usuario).
2. Flujo principal del negocio (el que resuelve el problema).
3. Persistencia: los datos siguen ahí al cerrar y volver a abrir la app.
4. Función inteligente, incluido qué pasa si falla.
5. Privacidad: el usuario puede ver la política y pedir borrar su cuenta o sus datos.

## Priorización MoSCoW
- **Must:** sin esto el MVP no resuelve el problema.
- **Should:** importante, pero el MVP funciona sin ello.
- **Could:** deseable si sobra tiempo.
- **Won't (por ahora):** fuera del alcance de esta versión; se documenta para después.

## Ejemplo (negocio genérico de pedidos)

### HU-03 · Hacer un pedido
**Como** cliente, **quiero** agregar productos al carrito y confirmar el pedido **para** no tener que llamar por teléfono.

**Prioridad:** Must   **Estimación:** M

**Criterios de aceptación**
1. **Dado** que tengo productos en el carrito, **cuando** presiono "Confirmar pedido", **entonces** veo un número de pedido y el pedido aparece en "Mis pedidos".
2. **Dado** que el carrito está vacío, **cuando** abro el carrito, **entonces** el botón "Confirmar pedido" está deshabilitado y veo el mensaje "Tu carrito está vacío".
3. **Dado** que no hay conexión, **cuando** confirmo el pedido, **entonces** veo "Sin conexión, intenta de nuevo" y el carrito no se pierde.
