# Causa raíz y límites de la confirmación

## Fronteras de estado

| Paso | Evidencia disponible | Alcance |
| --- | --- | --- |
| 1. Mutación | WS `admin/mutate` valida administrador, entrada, revisión, selección y condiciones del borrado. Genera un recibo por `mutation_id`. | Aceptación de una operación contra las opciones de la entrada registradas en RAM. |
| 2. Opciones y catálogo en memoria | `async_update_entry` asigna opciones. El catálogo refleja la revisión de la entrada y la ausencia del ID. | El dato desapareció del catálogo vigente en ese proceso. |
| 3. Recarga | El listener recarga la entrada. `editor/status` devuelve `ready` si la revisión que usa el coordinador coincide con la de opciones. | Coordinador disponible y listo para evaluar el nuevo catálogo. |
| 4. Configuración en disco | Rutina interna diferida de Core para `core.config_entries`, con IO posterior y errores registrados. | Solo una comprobación independiente del archivo en laboratorio o el arranque observado aporta evidencia de recuperación. El WS y el panel actuales carecen del resultado de escritura. |
| 5. Store de solicitudes | `runtime.persistence_pending` corresponde al guardado propio de solicitudes, que puede tener una reparación deliberada. | Se refiere al archivo de solicitudes, distinto de la ConfigEntry. |
| 6. Entrega | El coordinador calcula la intención vigente y el controlador emite órdenes bajo sus garantías. | Aplicar catálogo y persistir solicitudes no confirman el envío, el estado reportado ni la respuesta física. |

[Ruta de mutación](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/visual_editor.py#L1029) · [Estado en memoria](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/visual_editor.py#L324) · [Store propio](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/storage.py#L34) · [API de Core](apis-core.md).

## Por qué aparece el éxito incorrecto

`_async_send_editor_mutation` usa el bloqueo administrativo y, para eliminar un modo, también el bloqueo del coordinador para validar si está seleccionado. Calcula opciones y llama a `async_update_entry`. Guarda en RAM un recibo con la revisión y el ID del modo eliminado. Un uso repetido del mismo ID con otra huella da conflicto; el recibo equivalente puede devolverse mientras existe en el mismo proceso. `editor/status` consulta ese recibo, con límites de capacidad y de ciclo de vida. El recibo no está en el Store de configuración. Perderlo por reinicio o por su límite de retención deja incertidumbre sobre el intento anterior.

El frontend consulta estado y catálogo y comprueba igualdad con la revisión aplicada. Luego `_confirmModeDeletion` considera confirmado el borrado si el recibo pertenece al modo, la revisión coincide y el ID ya no figura. Ahí sale del editor, retira el borrador y muestra éxito. Los tres hechos son necesarios para conocer la aplicación de la revisión y no incluyen la confirmación de escritura. Core escribe más tarde y puede fallar después de que se haya preparado el recibo. [Confirmación del panel](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/frontend/visual-editor-panel.mjs#L710) · [Escritura de Core](apis-core.md).

`runtime.persistence_pending` protege contra mezclar el borrado con un guardado de solicitudes pendientes. El Store propio usa una escritura seguida de relectura para detectar divergencia de solicitudes en la ruta aplicable. Una ConfigEntry que alcanzó `ready` puede tener su archivo anterior conservado aunque ese indicador sea falso. Una recarga rápida, esperar un tiempo fijo o cancelar un aviso tampoco verifican el archivo de configuración.

## Concurrencia y ciclo de vida

El control de revisión y selección actual evita aplicar una confirmación obsoleta y se conserva. Un resultado incierto no autoriza repetir una mutación, sustituir opciones por el borrador anterior o restaurar instantáneas del coordinador. Options Flow toma la revisión de configuración y Core actualiza las opciones al finalizar el formulario. El listener puede observar otra revisión durante una recarga y vuelve a comprobar la revisión aplicada antes de publicar disponibilidad. A nivel del panel, solo se puede atribuir un catálogo observado a un intento con una revisión y un recibo coherentes. [Recarga](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/visual_editor.py#L251) · [Options Flow local](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/config_flow.py#L326).

Su traspaso de recarga se limita a solicitudes temporales compatibles de la misma entrada. Conserva el ganador vigente por destino, identidad y vencimiento, y deja fuera destinos que ya no estén autorizados y solicitudes vencidas. La alternativa B conserva esa lógica y las reglas de reinicio. La restauración de un archivo en la VM se hizo con Core detenido para que el ensayo leyera la última configuración realmente escrita. En el producto no se propone restaurar el archivo anterior.
