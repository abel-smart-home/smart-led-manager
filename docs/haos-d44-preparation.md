# Preparación de D.4.4 con Matter Hub y Alexa

El propietario autorizó preparar la validación con su hardware actual y
revisará el plan antes de ejecutarlo. D.4.1 y D.4.2 están cerradas.
D.4.3 sigue aplazada por falta de un segundo controlador. El propietario
opera la Raspberry Pi, Matter Hub y Alexa. Los diez casos comienzan
pendientes.
[Ficha de inventario](haos-d44-owner-results.md#inventario-del-propietario) ·
[Guía de los diez casos](haos-d44-checks.md).

## Equipo y candidato

El punto de partida reportado en D.4.2 es Raspberry Pi 5, Core y
Supervisor 2026.12.0, HAOS 18.5, ZHA con Sonoff MG24 Plus y un GLEDOPTO
GL-C-007P conectado a una tira RGB convencional. Confirma que sigue
siendo `light.gledopto_gl_c_007p`, que la política habitual es
`service_only` y que el intervalo mínimo configurado es 0,75 s.
Registra los cambios si los hubo.

| Dato | Referencia |
| --- | --- |
| Versión | `0.1.0-alpha.3` |
| SHA funcional ya instalado | `ea39287f7a8f508966c4c48f68470ad6b024684e` |
| Árbol del componente | `b08444002901c99b6df291627f42675ba8b7fa19` |
| ZIP aprobado | `Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip`, 47 archivos |
| SHA-256 | `016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da` |

Si el candidato ya está instalado, empieza desde esa configuración.
Si hay un desajuste, documenta la versión y el origen de la instalación
y revisa con el propietario qué candidato se probará. El procedimiento
de respaldo y recuperación del ZIP sigue disponible como referencia.
[Manifiesto de integridad](../SHA256SUMS_D41.txt) ·
[Instalación y reversión del candidato](haos-d42-preparation.md).

## Respaldo y línea base

1. Completa el inventario, incluida la versión exacta y el proveedor o
   repositorio del puente. En una instalación como aplicación o
   complemento de HAOS, abre su ficha instalada y la interfaz web
   habitual. En Docker u otra instalación, usa su panel habitual y
   registra la versión o etiqueta de la imagen. Usa «no informado»
   para los datos que no puedas comprobar.
2. Conserva una copia reciente de Home Assistant y su kit de emergencia
   si corresponde, guardados en privado fuera de la Raspberry Pi. Si el
   puente usa almacenamiento externo, comprueba cómo se respalda esa
   instalación. Guarda localmente el export del puente si tu edición
   documenta esa opción, o registra sus filtros de inclusión y exclusión,
   etiquetas y lista de entidades mediante capturas sin secretos.
   [Respaldos de Home Assistant](https://www.home-assistant.io/common-tasks/general/backups/).
3. Anota la zona, selección de modo, estado físico y estado ZHA de la
   tira. Identifica qué reglas, automatizaciones, grupos o rutinas podrían
   interferir. Si hay que aislar alguno, registra su estado y limita el
   cambio a lo imprescindible para esta luz. Mantén los ajustes de
   prioridades y recuperación efectivos para poder restaurarlos.
4. En Matter Hub y Alexa verifica que el puente habitual es accesible
   y compara las entidades que ya reconoce. Para la línea base usa una
   orden habitual conocida si el propietario confirma que actúa solo
   sobre el destino de prueba. Si afectaría otros equipos, deja constancia
   del funcionamiento habitual informado y verifica el trayecto de voz con
   el script temporal en D44-03.
5. Conserva el emparejamiento y el funcionamiento del puente habitual.
   Evita cambios de puerto, actualización, restablecimiento, descubrimiento
   masivo o desvinculación. Si la incorporación de una entidad exige algo
   de eso en tu edición, deja la variante pendiente para revisión.

## Exponer una sola entidad de prueba

La evidencia de alpha.2 usó Matter Hub `2.0.60`. El propietario
confirmará qué edición y versión están instaladas hoy. Se consultó el
contrato oficial de RiDDiX para `v2.0.60`, que admite filtros por
identificador de entidad y documenta que la orden de encendido dispara
un script expuesto. El tipo de dispositivo y su nombre visible en Alexa
se anotan según lo que muestre esa instalación. Para otra versión o
fork, contrasta sus instrucciones antes de aplicar un filtro. Si la
interfaz instalada no ofrece el ajuste documentado, anota la diferencia
y detén la exposición hasta revisar esa edición.
[Documentación versionada de RiDDiX v2.0.60](https://github.com/RiDDiX/home-assistant-matter-hub/blob/v2.0.60/README.md#entity-filters) ·
[Configuración de puentes en RiDDiX](https://riddix.github.io/home-assistant-matter-hub/getting-started/bridge-configuration) ·
[Configuración del proyecto original t0bst4r](https://github.com/t0bst4r/home-assistant-matter-hub/blob/main/docs/Getting%20Started/Bridge%20Configuration.md).

1. En Home Assistant identifica el `entity_id` real del script o
   interruptor recién creado en su ficha o en **Herramientas para
   desarrolladores → Estados**. Verifica que el nombre de voz sea
   distinto de los dispositivos, scripts, grupos y rutinas existentes.
   Para D44-02 a D44-07 se expone el script del caso. Para D44-08 y
   D44-09 se expone el interruptor del caso. Las entidades habituales
   conservan sus filtros y exposición.
2. Abre la interfaz web de Matter Hub y edita **el puente ya emparejado
   con Alexa**. Si el editor de tu versión ofrece el filtro
   `pattern`, añade una inclusión con el identificador completo y
   sin comodines, por ejemplo `script.cine_tira_prueba` solo si ese
   es el ID real. Mantén las demás inclusiones y exclusiones. Si la
   instalación usa una etiqueta de entidad que ya se incluye en el
   filtro, puedes añadirla únicamente a la entidad temporal, después
   de verificar que esa etiqueta tampoco amplía la exposición por otros
   puentes. Usa un solo método para poder revertirlo con precisión.
3. Confirma que el cambio esperado es **una sola entidad temporal**.
   Usa la vista previa si la interfaz documentada la ofrece. Guardar
   una inclusión en una lista vacía o con reglas amplias puede cambiar
   el conjunto de dispositivos. Conserva ese filtro y pausa el recorrido
   si el editor no permite confirmar que los habituales quedan iguales.
   Si una exclusión general o una inclusión amplia interfiere, conserva
   la regla habitual y revisa el recorrido antes de modificarla.
4. Guarda el cambio y actualiza el puente según el procedimiento de
   esa versión. Para cambios de etiquetas, algunas ediciones requieren
   editar y guardar el puente para refrescarlas. Si el único camino
   disponible implica reiniciar el complemento o volver a emparejarlo,
   deja el caso pendiente para revisión. Comprueba en la aplicación
   Alexa, sección **Dispositivos**, que aparece un único dispositivo
   para el nombre de prueba. Anota el nombre real y el tipo que muestra.
   Ante un duplicado, identifica qué entidad lo origina y revierte solo
   el cambio temporal antes de seguir. [Dispositivos y control en Alexa](https://digprjsurvey.amazon.com/csad/help/node/G3RKPNRKF33ECTW7?theme=light).
5. Anota la regla o etiqueta exacta que se agregó. Al pasar al siguiente
   dispositivo, retira la exposición temporal anterior y verifica la
   lista. Presta atención a las inclusiones automáticas por grupo o
   dominio para que un interruptor del modo no se publique junto con
   su script. Conserva el nombre efectivo registrado por Alexa aunque
   el nombre visible en Home Assistant sea distinto.

## Restaurar la instalación habitual

1. Conserva las trazas y el resumen de cada caso. Retira solamente la
   inclusión exacta o etiqueta de las entidades de prueba que anotaste.
   Restituye los filtros y etiquetas iniciales y comprueba la lista del
   puente y Alexa. Si queda un dispositivo de prueba en Alexa, identifica
   ese dispositivo como temporal antes de retirarlo desde su ficha, si
   la app ofrece esa operación individual. Si la acción afectaría al
   puente o a dispositivos habituales, detente y registra el pendiente.
2. Cancela los avisos temporales activos. En la zona de prueba desactiva
   el modo temporal y vuelve a seleccionar el original, o usa **Sin
   modo** si así estaba. El motor vuelve a evaluar las demás solicitudes
   cuando se libera la selección. Comprueba la luz real y el estado ZHA.
3. Desde sus editores retira solo los scripts, modos, avisos y ayudantes
   que se crearon para D.4.4. Elimina la zona temporal únicamente si la
   creaste para esta etapa, está libre de dependencias y puedes conservar
   o restaurar la membresía habitual. Reactiva los controles que aislaste.
4. Verifica el panel, Diagnóstico, una sola entrada, la tira y el
   funcionamiento habitual del puente y Alexa. Si revertir los cambios
   puntuales no basta, conserva la evidencia y revisa el procedimiento
   del respaldo compatible con el propietario antes de una restauración
   amplia. Los respaldos y las claves de recuperación se guardan en privado.
   [Preparación y reversión en HAOS](haos-d42-preparation.md#limpieza-y-reversión).
