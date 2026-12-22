# Resultados físicos del propietario para D.4.4

El propietario ejecutó los diez casos sobre el candidato `ea39287`.
Reportó **10 aprobados físicamente, 69 de 69 comprobaciones
correctas y 10 de 10 comprobaciones de restauración confirmadas**.
Cero casos principales fallidos y cero defectos funcionales nuevos
confirmados. Abel aprobó definitivamente D.4.4, la consolidación de
`861a3dccbf9b017cd157288ab4b05805c95fc6ca` y el candidato vigente.
[Reporte estructurado](design/d44-evidence/owner-report.json) ·
[Procedimiento original](haos-d44-checks.md).

## Inventario del propietario

| Campo | Resultado confirmado |
| --- | --- |
| Host, Core, Supervisor y HAOS | Raspberry Pi 5, 2026.12.0, 2026.12.0 y 18.5 |
| Zigbee y tira | ZHA, Sonoff MG24 Plus, GLEDOPTO GL-C-007P y tira RGB convencional |
| Entidad autorizada y uso habitual | `light.gledopto_gl_c_007p`, zona Recamara, modo Base |
| Política e intervalo | `service_only`, 0,75 s, perfil de recuperación Equilibrado |
| Candidato | `0.1.0-alpha.3`, `ea39287f7a8f508966c4c48f68470ad6b024684e` |
| Matter Hub | Home Assistant Matter Hub de RiDDiX 2.1.0, aplicación de HAOS. Puente existente **Climate & Covers** |
| Alexa | Echo Show 8 de segunda generación, español de México. Zona horaria reportada Pacífico |
| Exposición | Etiquetas de entidades. Se utilizó **Control por alexa** |
| Respaldo | El propietario confirmó que es recuperable y que registró la exposición habitual antes de los cambios |

El entorno físico se mantuvo desde D.4.2. Quedaron sin informar
las fechas de respaldo y por prueba, firmware adicional, versión
de la app Alexa, lista exhaustiva de dispositivos, marcas de tiempo
por orden y opciones efectivas de Matter Hub.

## Resumen de resultados

| Caso | Comprobaciones reportadas | Clasificación |
| --- | --- | --- |
| D44-01 · Inventario y preparación | 7/7 | Aprobada físicamente en el alcance reportado |
| D44-02 · Script nativo y exposición | 6/6 | Aprobada físicamente en el alcance reportado |
| D44-03 · Activación por voz | 5/5 | Aprobada físicamente en el alcance reportado |
| D44-04 · Permanencia del modo | 4/4 | Aprobada físicamente en el alcance reportado |
| D44-05 · Repetición e idempotencia | 6/6 | Aprobada físicamente en el alcance reportado |
| D44-06 · Avisos prioritarios | 7/7 | Aprobada físicamente en el alcance reportado |
| D44-07 · Apagado inteligente | 7/7 | Aprobada físicamente en el alcance reportado |
| D44-08 · Interruptor persistente | 9/9 | Aprobada físicamente en el alcance reportado |
| D44-09 · Nombres e identidad | 7/7 | Aprobada físicamente en el alcance reportado |
| D44-10 · Persistencia y restauración | 11/11 | Aprobada físicamente en el alcance reportado |

## Fichas por caso

El siguiente registro procede del reporte del propietario. Las
observaciones distinguen lo visto en Alexa, Matter Hub, Home Assistant,
Diagnóstico y la tira física.

### D44-01 · Inventario y preparación

- Matter Hub operativo.
- Alexa operativa.
- GLEDOPTO operativo.
- Destino único confirmado.
- Panel y Diagnóstico operativos.
- Respaldo recuperable confirmado.
- Exposición habitual registrada.

### D44-02 · Script nativo y exposición

- Modo creado sin interruptor opcional.
- Selector Nombre — Zona probado.
- Ejecución manual correcta.
- Contador correcto.
- Exposición por etiqueta correcta.
- Dispositivo único en Alexa.

El ID real fue `script.activar_cine_d42`, con nombre efectivo **Cine tira prueba** en Alexa.

### D44-03 · Activación por voz

- Comando reconocido.
- Una ejecución del script.
- Un incremento del contador.
- Cine seleccionado y ganador.
- Tira morada.

### D44-04 · Permanencia del modo

- El script vuelve a off.
- Alexa vuelve a mostrar apagado.
- Cine sigue seleccionado.
- La tira permanece encendida.

### D44-05 · Repetición e idempotencia

- Dos órdenes adicionales correctas.
- Una ejecución por orden según el propietario.
- Contador confirmado.
- request_id conservado.
- activated_at conservado.
- Sin solicitudes duplicadas ni destellos observados.

El contador acumulado terminó en **5**. El recorrido ideal desde cero habría terminado en **4**. Quedaron sin informar el origen del incremento adicional, la cronología exhaustiva y los valores literales de `request_id` y `activated_at`. El propietario reportó una ejecución por orden y ausencia de solicitudes duplicadas. El total acumulado queda sin reconciliar y los destellos se evaluaron visualmente. El recorrido carece de medición de transmisiones Zigbee.

### D44-06 · Avisos prioritarios

- Cine activado por voz.
- El aviso rojo interrumpe Cine.
- Cine sigue seleccionado.
- Cine se recupera sin repetir el script.
- El contador no cambia durante los avisos.
- El aviso ámbar se pausa y reanuda.
- Cine se recupera al finalizar ambos avisos.

El contador se mantuvo en **6 antes y después de los avisos**.

### D44-07 · Apagado inteligente

- Script de Apagada funciona localmente.
- Apagada activada por voz.
- Termina el script y Apagada permanece.
- El controlador sigue alimentado.
- El aviso rojo enciende temporalmente la tira.
- Apagada se recupera sin repetir el script.
- Cine vuelve a encender por voz.

### D44-08 · Interruptor persistente

- Interruptor único en Alexa.
- Activación de Lectura por voz.
- Desactivación de Lectura por voz.
- Sincronización de Home Assistant hacia Alexa.
- Interruptor encendido durante el aviso.
- Cambiar a Cine desactiva Lectura.
- Desactivar Lectura no afecta Cine.
- Interruptor del modo Apagada encendido con la tira apagada.
- Aviso sobre Apagada y retorno correctos.

### D44-09 · Nombres e identidad

- Nombre personalizado correcto.
- Alias registrado en Home Assistant.
- entity_id conservado.
- Sin entidades duplicadas.
- El script anterior sigue funcionando.
- Nombre efectivo en Alexa comprobado.
- Alias reconocido por Alexa.

ID **`switch.recamara_recamara_lectura_d44`**, nombre efectivo **Lectura nocturna prueba**, alias reconocido **Luz para leer prueba**. El reconocimiento se comprobó con RiDDiX 2.1.0 y ese Echo Show 8. El estado de `preferEntityAlias` y el mecanismo del reconocimiento no se informaron.

### D44-10 · Persistencia y restauración

- Recarga conserva modo seleccionado.
- Recarga conserva interruptor e identidad.
- Interruptor funciona por Alexa después de recargar.
- Script funciona por Alexa después de recargar.
- Una ejecución por cada orden recibida.
- Reinicio de Core conserva modo seleccionado.
- Alexa funciona después de reiniciar Core.
- Sin ejecuciones espontáneas ni solicitudes duplicadas.
- Panel y Diagnóstico funcionan.
- Matter Hub conserva su emparejamiento.
- Configuración habitual restaurada.

El propietario confirmó la recarga y el reinicio de Core. Terminó el recorrido sin observaciones adicionales en este caso.

## Restauración confirmada

1. Etiqueta **Control por alexa** retirada de los scripts e interruptores D44.
2. Dispositivos habituales de Alexa disponibles.
3. Avisos temporales activos cancelados.
4. Base seleccionado en Recamara.
5. Scripts temporales Cine, Reposo y Lectura eliminados.
6. Modos Cine D44, Apagada D44 y Lectura D44 eliminados.
7. Avisos Rojo D44 y Ámbar D44 eliminados.
8. Contadores y ayudantes temporales eliminados.
9. Política `service_only` confirmada.
10. Funcionamiento habitual de la tira, Matter Hub, Alexa y panel confirmado.

## Antecedentes y observaciones

Los scripts habituales «a dormir», «modo pasión» y «luz ambiente»
conservan su registro histórico. El ejemplo **Modo pasion** controla
un Sonoff, espera un segundo y llama directamente a `light.turn_on`
con rojo RGB, brillo 90 % y transición de 8 s. Quedó sin confirmar
la identidad de esa luz y si el ejemplo se ejecutó o migró en D.4.4.

Durante la preparación del Grupo 2, la tira quedó morada y Diagnóstico
mostró `Detected manual control light.gledopto_gl_c_007p`. El
propietario liberó el control con `smart_led_manager.set_manual_override`,
`enabled: false` y el destino correspondiente. Pudo continuar. Una
solicitud residual es compatible con la observación y su origen quedó
sin confirmar. Las cuatro observaciones de usabilidad quedan en
[diseño aprobado de D.4.4.1](design/d441-usability/README.md).
