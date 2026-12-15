# Recuperar un guardado pendiente de liberación manual

Usa este procedimiento si **Configuración → Diagnóstico** muestra que
el guardado de la liberación sigue pendiente para una luz administrada.
En ese caso, el motor puede haber retirado el manual en memoria y Store
puede conservar todavía la versión anterior. Revisa primero **Ajustes →
Sistema → Registros** y corrige la causa del fallo de escritura.

El procedimiento requiere una sesión administradora en la interfaz de
Home Assistant. Los ejemplos usan la consola del navegador en esa misma
pestaña y aprovechan su sesión autenticada. Usa el ID exacto que aparece
debajo del nombre de la luz en Diagnóstico. [WebSocket de Home Assistant](https://contributors.home-assistant.io/core/internals/websocket-api/).

## 1. Lee el guardado pendiente y la revisión vigente

Sustituye `light.ejemplo` por la luz afectada y ejecuta este bloque. Es
una lectura. Comprueba que `persistence_pending` sea `true` en la fila
de esa luz. Si vale `false`, el diagnóstico actual ya no muestra una
reparación pendiente para ella.

```javascript
const entityId = "light.ejemplo";
const hass = document.querySelector("home-assistant")?.hass;
if (hass?.user?.is_admin !== true) throw Error("Se requiere una sesión administradora.");

const entries = await hass.callWS({
  type: "config_entries/get",
  domain: "smart_led_manager",
});
if (entries.length !== 1) throw Error("Comprueba la entrada de Smart LED Manager.");
const entryId = entries[0].entry_id;

const readRuntime = async () => (await hass.callWS({
  type: "smart_led_manager/admin/diagnostics",
  entry_id: entryId,
})).runtime;

const manualIds = [`manual:${entityId}`, `manual:detected:${entityId}`];
const activeManuals = (runtime) => runtime.requests.filter(({ request_id }) => {
  const decision = runtime.request_decisions[request_id];
  return manualIds.includes(request_id) &&
    (decision?.winning_targets.includes(entityId) || decision?.masked_targets.includes(entityId));
}).map(({ request_id, updated_at }) => ({ request_id, updated_at }));

const before = await readRuntime();
const light = before?.manual_release?.[entityId];
if (!light) throw Error("Comprueba que el coordinador esté cargado y la luz esté administrada.");
console.log({
  persistence_pending: light.persistence_pending,
  manual_revision: light.revision,
  manuales_vigentes: activeManuals(before),
});
```

## 2. Solicita una reparación deliberada

En la misma consola ejecuta una vez el bloque siguiente con la revisión
recién consultada. `repair_only: true` guarda las solicitudes vigentes
y deja intacto cualquier manual actual.

```javascript
if (!light.persistence_pending) throw Error("La luz no tiene un guardado pendiente.");
const result = await hass.callWS({
  type: "smart_led_manager/admin/release_manual",
  entry_id: entryId,
  entity_id: entityId,
  manual_revision: light.revision,
  repair_only: true,
});
console.log(result);
```

- `status: "confirmed"`, `persistence: "confirmed"` y `removed: []`
  confirman que se guardó el conjunto vigente.
- `status: "no_change"` con `persistence: "not_required"` indica que ya
  no hacía falta escribir para esa luz. Confírmalo con una lectura nueva.
- Ante `status: "uncertain"`, un error o una desconexión, vuelve a leer
  el diagnóstico y revisa los registros. `manual_changed` indica que
  cambió la revisión consultada. Cualquier reintento debe ser deliberado,
  con la revisión actual y `repair_only: true`.

## 3. Verifica el estado posterior

```javascript
const after = await readRuntime();
console.log({
  persistence_pending: after?.manual_release?.[entityId]?.persistence_pending,
  manual_revision: after?.manual_release?.[entityId]?.revision,
  manuales_vigentes: after ? activeManuals(after) : null,
});
```

Comprueba que `persistence_pending` sea `false` para esa luz y pulsa
**Actualizar** en Diagnóstico. Un control manual de creación posterior
puede reutilizar el identificador anterior. Identifícalo por la
revisión vigente y por los campos `request_id` y `updated_at` de la
solicitud activa. Una recarga del coordinador también cambia la revisión.
Si se ha recargado, consulta el estado actual antes de interpretar el
cambio. La confirmación de Store acredita el guardado del conjunto vigente.

Si Core se reinicia antes de confirmar la reparación, puede recuperar
del Store una solicitud manual histórica que había desaparecido de la
memoria. En ese caso, abre Diagnóstico después del reinicio y comprueba
qué manual está vigente antes de decidir si corresponde liberarlo.
[Contrato y resultados de persistencia](manual-release-contract.md#fallo-recuperación-y-concurrencia).
