# Evidencias de D.4.4 con Matter Hub y Alexa

El propietario ejecutó diez casos sobre `ea39287` con una sola tira,
RiDDiX Matter Hub 2.1.0 y un Echo Show 8 de segunda generación. Reportó
69 de 69 comprobaciones correctas y confirmó las diez comprobaciones
de restauración. Abel aprobó definitivamente D.4.4, la consolidación
`861a3dc` y el candidato vigente `ea39287`.

| Referencia | Qué conserva |
| --- | --- |
| [Inventario y fichas](../../haos-d44-owner-results.md) | Resultados comunicados por el propietario y restauración confirmada |
| [Reporte estructurado](owner-report.json) | Fuente, alcance del entorno, resultados, limitaciones y observaciones de usabilidad |
| [Preparación y restauración](../../haos-d44-preparation.md) | Filtros, exposición reversible y configuración inicial |
| [Recorrido D44](../../haos-d44-checks.md) | Secuencia, pruebas complementarias y criterios |
| [Antecedente alpha.2](../../haos-test-plan.md#alexa-y-matter-hub--validación-alpha2) | Validación histórica de interruptores físicos con Matter Hub `2.0.60` |
| [Contrato D.3](../d3-reference/Smart_LED_Manager_D3_diseno_aprobado.md) | Scripts y caso externo D3-10 |
| [Guía D.3.1](../../haos-d31-checks.md#plan-práctico-del-propietario) | Apagada, liberación y caso externo D31-10 |
| [Cierre D.4.2](../../haos-d42-owner-results.md) | Candidato, resultados Zigbee individuales y restauración anterior |
| [Diseño aprobado de D.4.4.1](../d441-usability/README.md) | Cuatro mejoras y 25 casos aprobados para diseño. Implementación sin autorizar y casos pendientes |

El reporte anterior del propietario describe scripts habituales como
«a dormir», «modo pasión» y «luz ambiente» reconocidos como interruptores
por Alexa. Esas ejecuciones conservan su alcance histórico. El ejemplo
**Modo pasion** usa una acción directa de luz con rojo, 90 % y transición
de 8 s, después de controlar un Sonoff y esperar un segundo. No se
informó la identidad de la luz destino ni se acreditó la migración o
ejecución de ese script habitual como parte de D.4.4.

El reporte conserva los recuentos y las observaciones del propietario
sin marcas de tiempo por orden ni valores literales de trazas, de
`request_id` o de `activated_at`. D44-05 terminó con el contador
acumulado en 5 y el recorrido ideal desde cero sumaba 4. Se conserva la
observación de una ejecución por orden y la diferencia sigue sin
reconciliar. D44-06 mantuvo el contador en 6 antes y después de los avisos.
D44-09 acreditó **Luz para leer prueba** como alias reconocido en ese
puente y Echo. `preferEntityAlias` y el mecanismo del reconocimiento
quedaron sin comprobar.

## Qué acredita cada evidencia

| Evidencia | Alcance |
| --- | --- |
| Frase real, hora, respuesta y dispositivo en Alexa | La orden pronunciada y lo que reconoció Alexa |
| Dispositivo, filtro y registro o actividad de Matter Hub, cuando exista | Qué entidad se publicó y qué pudo observarse en el puente |
| Traza, ID de ejecución, estado de `script.*` y contador opcional en Home Assistant | Cuántas ejecuciones se observaron y qué acción del script terminó. El contador complementa la traza |
| Selector, `runtime.requests` y **Ganadoras por luz** | Selección, identidad, antigüedad y arbitraje de la integración |
| Estado, atributos y registro de ZHA | Estado reportado y fallos de comunicación observables |
| Observación del propietario o vídeo opcional | Respuesta física de la tira |
| CI, simulaciones y luces Demo | Comportamiento del software en sus entornos. La voz necesita evidencia del recorrido real |

Registra tiempos con la zona horaria y comparte únicamente trazas, capturas
o fragmentos pertinentes. Retira nombres personales, direcciones, tokens,
códigos, QR de emparejamiento y credenciales de las copias que compartas.

## Aislar una incidencia

1. Si Alexa no reconoce la entidad o el nombre, comprueba **Dispositivos**,
   las rutinas, los grupos, el idioma usado y lo que expuso el puente.
   Registra la respuesta literal. Una orden no enviada queda fuera
   del recuento de ejecuciones esperadas en Home Assistant.
2. Si aparece el dispositivo pero no llega la orden a Home Assistant,
   comprueba su ficha del puente y el estado visible en la app. Si es
   seguro y no altera los controles habituales, compara un toque desde
   la app Alexa con una ejecución local del mismo script en Home
   Assistant. Registra cuál fue voz, app o prueba local. Si falla solo
   la voz, deja esa variante con la limitación observada.
3. Si Home Assistant recibe la orden, abre la traza y comprueba si
   completó la acción SLM con el modo y zona correctos. En Diagnóstico
   separa selección, solicitud ganadora, retención y errores de envío.
   Si el modo gana pero la tira difiere, captura el estado y los
   registros de ZHA antes de cambiar el contexto, y revisa el control
   nativo cuando sea seguro.
4. Si aparece un dispositivo ajeno, una rutina inesperada, ejecuciones
   en bucle, pérdida de conectividad habitual o duplicados que no
   puedes aislar, detén el caso y revierte solo el cambio de prueba.
   Registra pasos mínimos, frecuencia, impacto y evidencias con un ID
   `INC-D44-xx`. Clasifica el origen como confirmado o hipótesis.
   La propuesta de corrección se presenta antes de cualquier cambio
   fuera del alcance documental.

## Seguimiento de browser_update del cierre D.4.2

En `99a5b2f564a32c990d8a3a0aa26573ddc22f04d6` dos intentos del PR
registraron fallos de importación dinámica desde `frontend_latest`
de Home Assistant, durante el regreso a D.1 y el paso histórico de
reversión desde D.3 a D.2, respectivamente. El tercer intento del PR
y la ejecución del push terminaron correctamente sin cambiar el
componente ni las comprobaciones. La causa definitiva queda abierta.

- [Primer intento del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47942239565/job/147058458435)
- [Segundo intento del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47942239565/job/147061271065)
- [Tercer intento del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47942239565/job/147064455453)
- [Ejecución de push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47942228715/job/147058416371)

Si el fallo reaparece, conserva el primer intento, la fase, el módulo,
el error y el run del mismo SHA en push o PR. Revisa la secuencia de
Core y del navegador y compara los registros disponibles antes de
proponer una reproducción acotada que capture el estado de la petición
nativa. Mantén la aserción de errores activa y presenta la propuesta
antes de cualquier cambio funcional.

## Seguimiento de browser_update de la preparación D.4.4

- En el primer commit, `8ad38d3`, el PR agotó la espera de Chromium
  antes de comenzar el recorrido de actualización. [Registro del arranque](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47952727662/job/147094755458).
- En `c000e41` el primer intento del PR volvió a registrar una importación
  fallida de `frontend_latest` durante el retorno histórico a D.1.
  [Registro de la importación](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47952990264/job/147095660816).
- El push y la única repetición del PR sobre `c000e41` pasaron.
  [CI del push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47952983018) ·
  [Repetición del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47952990264/job/147098090376).

Propuesta para una intervención autorizada: capturar la salida
`stderr` de Chromium desde el arranque, la disponibilidad de DevTools,
el código HTTP y los eventos de red de las peticiones fallidas, y sus
marcas de tiempo antes y después de reiniciar Core. Conservar las
aserciones y una comparación con un intento satisfactorio en el mismo
SHA. Los antecedentes muestran dónde se detectó cada fallo. La causa
de cada uno sigue sin demostrarse.

## Seguimiento de browser_update de la consolidación D.4.4

En el commit `861a3dccbf9b017cd157288ab4b05805c95fc6ca` el primer
intento del PR falló al importar `frontend_latest/74629.9e8b5b8144abd62d.js`
de Home Assistant al volver a D.1. La comprobación acumuló una
excepción en el navegador y la aserción de ausencia de errores falló.
El push y el segundo intento del PR completaron el recorrido.
[Fallo inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47972735246/job/147162580569) ·
[Push satisfactorio](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47972726728/job/147162552602) ·
[Segundo intento satisfactorio](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47972735246/job/147164362189).

El mismo log recoge `SyntaxError: The requested module './rule-controls.mjs' does not provide an export named 'panelNavigation'`.
El recorrido instala deliberadamente la revisión original de C.2.6,
carga el módulo antiguo desde el service worker y comprueba ese mensaje
en la fase **original C.2.6 defect**. La fase histórica se registró antes
del fallo posterior de importación nativa. El mensaje de `panelNavigation`
acredita la reproducción prevista de la revisión histórica.
[Prueba del recorrido de caché](../../../tests/frontend/ha-upgrade.mjs) ·
[Registro del incidente original](../../haos-test-plan.md#incidente-de-actualización-de-c25-a-c26).

El log también advirtió que el acceso a `device_registry.devices`
como mapping mediante `.values()` dejará de funcionar en Home Assistant
**2027.9.0**, según el propio aviso. Las dos ocurrencias señalan
`visual_editor.py:757` durante las fases de C.2.5. La revisión
histórica C.2.5 usa `.devices.values()`; el candidato `ea39287`
itera `.devices`. Se mantiene el aviso con su contexto histórico.
El log no establece una relación causal con el fallo de importación.

Antes de publicar alpha.3 queda pendiente investigar las importaciones
nativas intermitentes y el tiempo de arranque de Chromium agotado,
capturando `stderr`, peticiones fallidas y sus marcas de tiempo en
relación con los reinicios de Core. La comparación deberá conservar
las aserciones y distinguir los errores esperados del recorrido histórico.
