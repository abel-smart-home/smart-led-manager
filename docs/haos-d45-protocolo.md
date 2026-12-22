# D.4.5 · Estabilidad física durante 72 horas

**Estado inicial** · Campaña autorizada y preparada. El periodo comienza con la confirmación de Abel y su fecha y hora local de inicio en America/Tijuana. Registra también el desfase UTC para conservar la duración exacta si cambia la hora local.

**Seguimiento y cierre del propietario** · Inicio confirmado el 15/12/2026 a las 14:20 (America/Tijuana). El 21/12/2026 a las 13:33, tras 143 h 13 min sobre `2a530a0`, Abel informó uso activo aparentemente correcto y una limitación con el control manual y los modos solicitados por voz. Posteriormente confirmó el inventario, funcionamiento habitual, conservación de configuración y restauración, y aprobó D.4.5 y las [cuatro comprobaciones físicas focalizadas](haos-d45-mr-checks.md) de D.4.5-R.1 sobre `ff5408c`. Se conserva el detalle de hitos no documentados en el [registro](haos-d45-resultados-plantilla.md). El propietario autorizó la consolidación D.4.6 sin repetir la ventana.

**Instalación de referencia** · Raspberry Pi 5 con HAOS 18.5 y Core 2026.12.2, ZHA, Sonoff Dongle MG24 Plus y GLEDOPTO GL-C-007P. Usa la exposición de Matter Hub y Alexa que ya funciona en esa instalación. Candidato `2a530a0814b6e6efb33f54078d75a0d322bd133c`, árbol `74b60b7a69a178c9c33e124276467a7ad965206f`, versión `0.1.0-alpha.3`. El componente instalado y su configuración de red se mantienen congelados durante la ventana. [Instalador e integridad aprobados](design/d441-usability/c-evidence/c3/integridad-instalador.json).

## Verificación inicial

1. Confirma el SHA del ZIP instalado, el inventario anterior y la disponibilidad de la tira autorizada. Usa como referencia el cierre físico R.2/C.3.
2. Comprueba que el respaldo habitual es recuperable. Anota la hora local, la versión de Core, el estado que reporta ZHA, el modo Base y la política manual habitual. Guarda un diagnóstico inicial desde **Smart LED Manager → Configuración → Diagnóstico**.
3. Con una sola luz autorizada, activa y libera un modo que ya uses. Comprueba que el ganador siguiente coincide con el vigente en Diagnóstico. Devuelve la iluminación a su estado habitual.
4. Confirma a Codex la fecha y hora exactas en las que comenzó la ventana. Cuenta las 24, 48 y 72 horas desde ese momento.

## Calendario y comprobaciones

| Momento | Comprobación | Registro mínimo |
| --- | --- | --- |
| Inicio | Inventario, estado de la luz, modo Base, diagnóstico y activación/liberación ordinaria. | Hora con zona, SHA, modo anterior y posterior, observación física. |
| Durante las primeras 24 h | Usa la iluminación con normalidad. Verifica una regla habitual, un aviso breve y un control manual conforme a la política existente. Observa que el aviso cede al ganador vigente al vencer y que el manual se libera según su regla. | Hora, intención, ganador y reacción de la tira. Marca cualquier operación que quede aún por comprobar. |
| A las 48 h | Comprueba un script habitual y una única orden de Alexa de la exposición existente. Comprueba que el modo o aviso responde y el script termina como de costumbre. Revisa catálogo, selección, disponibilidad y actividad reciente. | Hora, nombre del script, entidad expuesta, respuesta de la tira y orden observada. |
| A las 72 h | Verifica el mismo SHA, los modos, reglas, avisos y preferencias. Revisa persistencia de la configuración durante el uso, ganador vigente y entrega en Diagnóstico. Comprueba el retorno a Base o a tu modo habitual y revisa los registros de toda la ventana. | Hora final, diagnóstico, resultado por superficie, incidencias, recuperación si ocurrió y confirmación de restauración. |

El uso ordinario puede repartir estas comprobaciones entre hitos. Si hubo un reinicio natural o un reinicio de Core por mantenimiento, conserva la hora, el motivo y el estado anterior y posterior. Si no hubo reinicio, consigna «sin reinicio durante la campaña» en la comprobación de ciclo de vida. La persistencia tras reinicio conserva su evidencia previa. Si no ocurre un evento de recuperación, consigna «sin evento natural observado».

## Eventos naturales e incidencias

- Ante una luz `unavailable`, conserva hora local, entidad, transición de ida y vuelta, ganador, tiempo restante del aviso, órdenes o errores y estado físico observado. Al regresar, comprueba si se aplica la intención aún vigente y si un aviso vencido queda descartado. Conserva los parámetros de ZHA, el canal y los dispositivos.
- Evita desconectar la tira, el coordinador, la Raspberry Pi o la red para crear un incidente. Para cada evento natural registra el inicio, el final, lo que esperabas ver, lo que ocurrió, el impacto y cómo se recuperó.
- Consulta **Ajustes → Sistema → Registros** y **Smart LED Manager → Configuración → Diagnóstico**. Conserva extractos de Smart LED Manager, Core, ZHA y el puente de voz en la ventana del evento. Cuando sea aplicable, registra selección, ganador, entrega y estado reportado. Resume la observación física por separado.
- Antes de compartir el diagnóstico, elimina credenciales, direcciones privadas y datos personales. Para un evento natural conserva el intervalo de tiempo, los IDs necesarios y los errores técnicos. Evita compartir respaldos enteros.

## Criterios de evaluación

- **Interrumpir** ante órdenes a luces no autorizadas, pérdida de configuración, un bucle de órdenes, falta persistente de control o una situación en la que convenga recuperar el uso normal. Registra el punto de interrupción y conserva la evidencia antes de restaurar lo necesario.
- **Repetir** si un cambio de candidato, un cambio de inventario o una interrupción impide evaluar la ventana con el mismo componente. Acuerda y registra un nuevo inicio efectivo. Registra aparte las incidencias naturales evaluables y su recuperación.
- **Aprobar** tras 72 horas con los hitos y usos ordinarios cubiertos, inventario y componente conservados, respuesta coherente de prioridades y temporizadores, sin defectos abiertos atribuibles al candidato ni pérdida de configuración. La aprobación de Abel se registra después de revisar la evidencia. Una ausencia de `unavailable` conserva el estado anterior de las variantes físicas que exigían observar ese evento.

Para cerrar, entrega la plantilla con inicio y fin, resultados de los cuatro hitos, registro de incidencias o confirmación de que no hubo, diagnósticos inicial y final, extractos relevantes y confirmación de restauración. D.4.3 sigue aplazada por el segundo controlador. D42-11 sigue parcial, F4-06 conserva su resultado no reproducido y el alcance de red Zigbee sigue limitado a observación sin medición de paquetes. [Plantilla de resultados](haos-d45-resultados-plantilla.md).
