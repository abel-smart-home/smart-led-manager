# Contrato de liberación manual

`smart_led_manager/admin/release_manual` usa el WebSocket de Home
Assistant con `require_admin`. Recibe `entry_id`, un `entity_id` literal
`light.*`, la `manual_revision` de esa luz y, opcionalmente,
`repair_only`. El coordinador comprueba bajo su bloqueo que sigue
asociado a la entrada cargada, aplica las opciones vigentes y administra
el destino individual. El endpoint rechaza grupos, referencias indirectas
y solicitudes de otra revisión.

La revisión es una correlación de runtime que cambia al entrar un
manual nuevo sobre la luz o al sustituir el coordinador. Se obtiene de
`runtime.manual_release[entity_id].revision` en el diagnóstico
administrativo. El servicio histórico conserva destinos, permisos y
respuesta; con `enabled: false` comparte la misma operación por luz y
procesa los destinos por orden de ID. Un fallo detiene ese recorrido y
las operaciones anteriores conservan el resultado que ya alcanzaron.

El motor retira exclusivamente los dos IDs exactos
`manual:<entity_id>` y `manual:detected:<entity_id>` que corresponden
al destino único en una sola operación. El coordinador entrega el
cambio de ganador por la vía habitual y confirma el Store cuando
corresponde. Si sigue ganando un aviso, su identidad, plazo y
temporización se conservan. Sin ganador, termina la intervención del
motor sobre el destino. Un modo Apagada que resulte ganador sí
produce su intención de apagado.

| Resultado | Significado |
| --- | --- |
| `confirmed` | Operación lógica aplicada. Incluye destino, revisión, IDs retirados y `persistence` como `confirmed` o `not_required`. Una reparación válida puede tener una lista vacía de IDs. |
| `no_change` | Ya no quedaban los IDs y el destino carecía de una escritura pendiente de reparación. |
| Error WebSocket | Permisos, destino, revisión o coordinador impiden la operación. El diagnóstico vigente indica qué acción sigue siendo aplicable. |
| `uncertain` | Store no confirmó el guardado. `persistence` vale `unconfirmed`. El diagnóstico muestra la intención que el motor conserva y el guardado pendiente. |

## Fallo, recuperación y concurrencia

El cambio en RAM se aplica antes de confirmar la escritura. Si Store
falla, el archivo puede conservar la solicitud anterior y un reinicio
puede restaurarla. La sección de la luz conserva un aviso de guardado
pendiente aunque ambos manuales ya hayan desaparecido de RAM. Ese
estado se elimina cuando una escritura del conjunto vigente se confirma.
El formato de Store y las solicitudes persistentes ajenas se conservan.

Tras revisar la causa del fallo y actualizar Diagnóstico, un
administrador puede solicitar deliberadamente la reparación WebSocket
con `repair_only: true` y la revisión vigente. Esa operación guarda
el conjunto actual de solicitudes y jamás retira un manual nuevo.
La UI conserva los controles del diseño aprobado. El botón de
liberación corresponde al manual que muestra el diagnóstico, incluso
si otro control tiene prioridad. Una segunda pulsación para la misma
luz se bloquea mientras está en curso. La reconexión vuelve a leer
Diagnóstico y conserva la incertidumbre del resultado interrumpido.
Las escrituras del Store, el arbitraje y la respuesta reportada por
Home Assistant tienen garantías independientes de la respuesta física.
[Procedimiento de recuperación administrativa](administrative-recovery.md).

Dos llamadas con la misma revisión pueden obtener `confirmed` y
`no_change`. Si se crea un manual nuevo entre ellas, una llamada
obsoleta se rechaza con `manual_changed`; una liberación nueva requiere
la revisión del manual presente. Una llamada que espera el bloqueo
y encuentra el coordinador retirado también se rechaza. El proceso
de retirada espera el bloqueo de una liberación aceptada, y la entrega
utiliza la cancelación y los límites del controlador vigente.

## Lectura y soporte

La tarjeta muestra el nombre publicado por HA, el ID literal y todas
las zonas aplicables. Los nombres de manuales generados se distinguen
por origen e ID. Los nombres personalizados y los datos históricos
sin origen inequívoco se conservan. Actividad reciente usa el origen,
el ID y el destino del propio registro histórico para localizar los
dos orígenes manuales. El vocabulario ES/EN se aplica
solo a Diagnóstico y es-419 usa las etiquetas en español.

**Órdenes pendientes** refleja el trabajo de transporte. **Iluminación
conservada** refleja la intención que guarda el controlador. **Estado
reportado coincidente (Home Assistant)** refleja una lectura de HA.
La vista previa es una representación de la intención del motor. La
descarga nativa y el snapshot administrativo conservan el mecanismo
compartido de redacción.
