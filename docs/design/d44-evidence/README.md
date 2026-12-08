# Evidencias de D.4.4 con Matter Hub y Alexa

El propietario autorizó preparar diez casos en el candidato `ea39287`.
La ejecución física queda pendiente de su revisión. El ensayo usa
una sola tira y conserva el estado de las etapas D.4.1 a D.4.3.

| Referencia | Qué conserva |
| --- | --- |
| [Inventario y fichas](../../haos-d44-owner-results.md) | Resultados que comunicará el propietario |
| [Preparación y restauración](../../haos-d44-preparation.md) | Filtros, exposición reversible y configuración inicial |
| [Recorrido D44](../../haos-d44-checks.md) | Secuencia, pruebas complementarias y criterios |
| [Antecedente alpha.2](../../haos-test-plan.md#alexa-y-matter-hub--validación-alpha2) | Validación histórica de interruptores físicos con Matter Hub `2.0.60` |
| [Contrato D.3](../d3-reference/Smart_LED_Manager_D3_diseno_aprobado.md) | Scripts y caso externo D3-10 |
| [Guía D.3.1](../../haos-d31-checks.md#plan-práctico-del-propietario) | Apagada, liberación y caso externo D31-10 |
| [Cierre D.4.2](../../haos-d42-owner-results.md) | Candidato, resultados Zigbee individuales y restauración anterior |

El reporte anterior del propietario describe scripts habituales como
«a dormir», «modo pasión» y «luz ambiente» reconocidos como interruptores
por Alexa. Se conserva como antecedente. Si se observa de nuevo alguno
sin afectar otros equipos, registra el resultado por separado de la
prueba controlada de D.4.4.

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
