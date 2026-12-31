# Plan de validación física en HAOS

Este plan debe ejecutarlo el propietario sobre su instalación y hardware. Las
pruebas unitarias, los mocks y la simulación de estados no constituyen evidencia
de HAOS, Zigbee, GLEDOPTO, Alexa o Matter Hub.

**Base física de 0.1.0.** D.4.5 y D.4.5-R.1 cerradas por el
propietario. El componente aprobado es `ff5408c`. Consulta la
[matriz D.4.6](haos-d46-consolidacion.md) para el estado actual y los
pendientes históricos; los apartados siguientes conservan sus fechas,
entornos y candidatos originales.

La promoción a 0.1.0 cambia las declaraciones de versión del componente.
La [matriz de mantenimiento](mantenimiento-alpha3.md) incorpora Core
2026.12.3 y conserva 2026.11.0, 2026.11.2 y 2026.11.3. Las pruebas físicas
siguen asociadas a sus candidatos originales. El [registro de Marketplace](marketplace-validacion.md)
distingue la comprobación automatizada de distribución del laboratorio con
luces Demo.

## Registro de ejecución

| Campo | Valor |
|---|---|
| Fecha/hora | Pendiente |
| Zona horaria | `America/Tijuana` |
| Commit y versión | `f283d36a4a11834fa812043697a0dead33de3110`, `0.1.0-alpha.1` |
| Home Assistant Core | `2026.11.2` |
| Home Assistant OS | `18.5` |
| Supervisor | `2026.11.0` |
| Python | `3.14.10` |
| Hardware y plataforma | Raspberry Pi 5; `aarch64` |
| Tipo de instalación | Home Assistant OS |
| Estado del sistema | `healthy`; `supported` |
| Instalación de Smart LED Manager | Manual en `/config/custom_components/smart_led_manager/` |
| Coordinador Zigbee y firmware | Sonoff Dongle-P MG24 Plus; firmware pendiente |
| Modelos/firmware de controladores LED | GLEDOPTO GL-C-007P; firmware pendiente |
| Integraciones de luz | ZHA; `light.gledopto_gl_c_007p` |
| Home-Assistant-Matter-Hub | Instalado, versión `2.0.60`; validación funcional pendiente |
| Ejecutor | Propietario |
| Resultado general | **Validación física parcial completada — casos aprobados y pendientes detallados abajo** |

No cambies el resultado a “aprobado” sin conservar observaciones y evidencia
por caso. Realiza una copia de seguridad y evita probar parpadeos con personas
fotosensibles presentes.

## Preparación

1. Instala el commit candidato en una instancia de prueba de HAOS.
2. Configura al menos dos tiras, preferiblemente una GLEDOPTO RGB+CCT y otra con
   capacidades distintas, en habitaciones diferentes.
3. Verifica primero encendido, apagado, brillo y color desde la integración
   física de cada entidad.
4. Autoriza sólo esas entidades en Smart LED Manager y deja otra luz sin
   autorizar como control negativo.
5. Registra estados, capacidades y latencia aproximada de referencia.

## Casos funcionales

| ID | Procedimiento | Resultado esperado | Resultado/observaciones |
|---|---|---|---|
| F-01 | Intenta una acción sobre la luz no autorizada. | Se rechaza toda la llamada; ninguna luz cambia. | **Aprobada.** `light.sonoff_100268aa47_1` no estaba autorizada y la integración rechazó la solicitud con `These lights are not authorized for Smart LED Manager: light.sonoff_100268aa47_1`. |
| F-02 | Activa P40 azul en dos tiras y P60 verde sólo en una. | Una queda verde y la otra azul. | Pendiente |
| F-03 | Actualiza P40 a rojo mientras P60 gana; cancela P60. | No hay cambio durante P60; después aparece rojo. | **Aprobada, 6/6.** Azul P70 quedó enmascarado por verde P90; se actualizó a rojo y, al cancelar P90, apareció el rojo actualizado. No reapareció el azul ni hubo errores. |
| F-04 | Prueba empates con `newest`, `oldest` y `lexical`. | Resultado determinista según la política. | **Aprobada.** `newest` 6/6, `oldest` 6/6 y `lexical` 7/7. Cada cancelación recuperó la solicitud correcta; en `lexical` ganó `a_prueba_f04_azul` sobre `z_prueba_f04_rojo`. Se restauró `newest`; sin errores. |
| F-05 | Envía `notify` P70 y una alarma de prueba P100. | Gana P100; después se reevalúa el aviso sólo si sigue vigente. | **Aprobada, 7/7.** Secuencia física: azul P60 → naranja P70 → violeta P100 → naranja P70 → azul P60. La alerta venció a los 8 s y el aviso a los 30 s; no quedaron solicitudes temporales obsoletas ni hubo excepciones. |
| F-06 | Ejecuta `blink` y `pulse`, después reemplaza/cancela. | La tarea anterior se detiene sin cuadros tardíos. | **Aprobada en el escenario ejecutado, 8/8.** Un `pulse` violeta P90 se canceló durante su ejecución y regresó azul fijo P60; no reapareció durante 30 s. `blink` también funcionó durante notificaciones y recarga. Sin excepciones. |
| F-07 | Crea regla de estado y cambia la fuente. | Activa/libera sin sondeo perceptible. | **Aprobada, 7/7.** Una regla temporal sobre `input_boolean` activó naranja y, al desactivarse, devolvió el color de la regla de temperatura. Se repitió la secuencia y se eliminaron regla y ayudante; sin errores. |
| F-08 | Recorre una regla numérica y después usa `unknown`/`unavailable`. | Colores correctos; valores inválidos nunca se vuelven cero. | **Completamente aprobada.** Interpolación y `unavailable`: 9/9; la tabla `20:0,0,255;25:0,255,0;30:255,0,0` produjo azul, verde, rojo y un intermedio a 27.5 °C, y `unavailable` liberó la regla antes de reactivarse con un valor válido. Variante `unknown`: 7/7 con `f283d36`; valor 25 mostró magenta, `unknown` liberó la regla y devolvió el control habitual sin interpretarse como cero, y valor 26 recuperó el magenta. Regla y ayudante se eliminaron sin errores. |
| F-09 | Apaga una tira y prueba `allow_turn_on` falso/verdadero. | Sólo la solicitud autorizada puede encenderla. | **Aprobada, 6/6.** Rojo P100 con `allow_turn_on: false` permaneció apagado 10 s; al actualizar la misma solicitud con `true`, se encendió rojo. Cancelación y retorno habitual correctos; sin errores. |
| F-10 | Cambia manualmente la luz con `service_only`. | No se crea una solicitud externa implícita. | **Aprobada, 7/7.** Con la política **Only explicit manual action**, un cambio directo a rojo fue reafirmado automáticamente al azul P100 vigente y permaneció azul tras 15 s. Cancelación correcta; sin errores. |

## Desconexión, carga y recuperación

| ID | Procedimiento | Resultado esperado | Resultado/observaciones |
|---|---|---|---|
| R-01 | Activa azul persistente P95; desconecta la alimentación; mantén el estado ZHA en `on`/`off`; actualiza el mismo `request_id` a rojo y reconecta sin provocar un evento `unavailable`. | El fallo conserva la intención, invalida la caché y agenda recuperación acotada. Al responder de nuevo se aplica automáticamente el rojo vigente, sin acción adicional, comandos obsoletos ni tareas huérfanas. | **Aprobada con `f283d36`, 8/8.** El envío rojo inicial falló con el GLEDOPTO desconectado y ZHA aún disponible. Al recuperar alimentación se reintentó automáticamente y terminó rojo, sin reinicio, acción adicional ni excepciones sin manejar. Se observaron advertencias controladas de intento y espera Zigbee. |
| R-02 | Desconecta durante un aviso corto y reconecta tras su vencimiento. | El aviso obsoleto no se reproduce; cuando el dispositivo responda se aplica sólo la ganadora vigente. Los fallos transitorios se contienen y los intentos terminan de forma acotada, sin duplicar animaciones. | **Aprobada con `f283d36`, 7/7.** El aviso naranja venció desconectado; al reconectar se recuperó automáticamente el azul persistente y nunca reapareció el naranja. No hubo acciones adicionales ni excepciones sin manejar; sí advertencias controladas por fallos Zigbee. |
| R-02-C | Cancela una solicitud durante la recuperación Zigbee y reconecta. | La solicitud cancelada no se reproduce; se aplica la ganadora vigente. | **Aprobada, 7/7.** Rojo P100 se canceló tras fallar desconectado; al reconectar regresó azul P80 y el rojo nunca apareció. Sin excepciones sin manejar. |
| R-03 | Reinicia Home Assistant Core con solicitudes persistente y temporal. | Se recupera sólo lo válido; no hay temporizadores duplicados. | **Aprobada con `f283d36`, 7/7, para reinicio de Core.** Violeta persistente P95 sobrevivió; verde P70 quedó en espera y apareció al cancelar violeta. Limpieza correcta y sin errores. No se reinició todo HAOS. |
| R-04 | Recarga y después elimina la entrada. | No quedan listeners, animaciones u órdenes tardías. | **Recarga aprobada en el alcance físico ejecutado, 8/8.** `homeassistant.reload_config_entry` detuvo `blink` naranja, recuperó azul persistente y no reapareció la animación en 30 s. La eliminación no se ejecutó entonces en la Raspberry Pi; posteriormente M-16 la aprobó en laboratorio HAOS para alpha.2. |
| R-05 | Genera cambios rápidos de sensor y varias animaciones. | Deduplicación/rate limit evitan tormenta y HA sigue estable. | **Carga mixta aprobada con `f283d36`, 9/9.** Se ejecutaron 20 cambios sucesivos de un sensor numérico, una notificación `pulse` P95 y su interrupción por `blink` P98. Al finalizar los avisos se recuperó el control numérico y el estado final fue verde, correspondiente al último valor 25. No hubo colores atrasados, excepciones ni errores inesperados; los elementos temporales se eliminaron correctamente. No fue una prueba de estrés extremo con múltiples dispositivos. |
| R-06 | Usa grupos Zigbee si están disponibles y observa multicast/unicast. | Sin duplicados inesperados; registrar comportamiento real. | Pendiente |

### Cobertura automatizada complementaria de R-04

- `async_unload_entry` cubre descarga exitosa, fallo al descargar plataformas y
  retirada del runtime sólo tras un cierre correcto.
- `async_shutdown` cubre la cancelación y espera de recuperación, expiración,
  animación y controlador, además de liberar listeners de luces, listeners de
  reglas y evaluaciones diferidas.
- Una prueba de integración descarga con `blink` activo y verifica que no haya
  cuadros tardíos, comandos pendientes ni tareas de recuperación restantes.
- `async_remove_entry` y `SmartLEDStorage` cubren eliminación del Store; una
  instancia nueva con la misma clave carga una lista vacía y no recupera
  solicitudes antiguas.

Esta cobertura automatizada no sustituyó en su momento la eliminación de la
entrada. M-16 añadió después una eliminación completa en laboratorio HAOS para
alpha.2, sin convertirla retroactivamente en una prueba Raspberry/Zigbee de
R-04 sobre alpha.1.

## Incidencias encontradas y corregidas

1. En versiones anteriores a `cf57d64` se observó `Task exception was never
   retrieved` junto con `HomeAssistantError: Failed to send request: device did
   not respond`. `cf57d64` contuvo esas excepciones y añadió recuperación
   controlada.
2. Con `cf57d64`, ZHA podía mantener `on`/`off` durante la desconexión: la
   intención roja quedaba retenida, pero no se reenviaba al reconectar.
   `f283d36` añadió recuperación de fondo sin depender sólo de
   `unavailable`.

Ambos escenarios se repitieron físicamente con `f283d36` y fueron
satisfactorios. Las advertencias controladas, por ejemplo un intento fallido
seguido de `retrying current intent in 5.00 seconds`, son diagnóstico esperado
de una comunicación Zigbee fallida y no deben ocultarse.

## Escenarios pendientes de alpha.1

- F-02: dos tiras independientes y resolución simultánea por destino.
- R-04: eliminación física en la Raspberry Pi del registro alpha.1; M-16 ya
  cubre la eliminación y limpieza de alpha.2 en laboratorio HAOS.
- Estrés extremo adicional con simultaneidad intensa, múltiples dispositivos y
  varias tiras; no forma parte de la carga mixta aprobada en R-05.
- R-06: grupos Zigbee y comportamiento multicast/unicast.
- Otros modelos GLEDOPTO y combinaciones RGB, RGBW y RGB+CCT.
- Firmware del coordinador, firmware del controlador y fecha/hora exacta de
  ejecución.

La validación específica de Alexa/Matter Hub se efectuó posteriormente con
alpha.2 y se registra abajo; no se atribuye retroactivamente a alpha.1.

## Registro independiente de `0.1.0-alpha.2`

Estos resultados fueron **reportados por el propietario** y reúnen dos capas de
evidencia: las pruebas físicas de noviembre de 2026 sobre Raspberry Pi,
ZHA/GLEDOPTO y pruebas posteriores de laboratorio en HAOS VirtualBox con luces
Demo. Codex no ejecutó las pruebas en HAOS. La fecha y hora exactas, el firmware
del coordinador y el firmware del GLEDOPTO no fueron proporcionados y
permanecen pendientes.

| Campo | Valor |
|---|---|
| Commit y versión | `8e21b28`, `0.1.0-alpha.2` |
| Home Assistant | Core `2026.11.2`; OS `18.5`; Supervisor `2026.11.0` |
| Python y hardware | `3.14.10`; Raspberry Pi 5 `aarch64` |
| Zona horaria | `America/Tijuana` |
| Zigbee | ZHA; Sonoff Dongle-P MG24 Plus; firmware pendiente |
| Controlador y entidad | GLEDOPTO GL-C-007P; firmware pendiente; `light.gledopto_gl_c_007p` |
| Catálogo probado | Zona Sala; modos Cine y Lectura |
| Matter | Home-Assistant-Matter-Hub `2.0.60` |
| Resultado general | **Validación consolidada: 16 casos completos, 3 parciales y 1 pendiente de hardware físico** |

### Entornos y alcance de la evidencia

| Capa | Entorno | Alcance |
|---|---|---|
| Hardware físico | Raspberry Pi 5, ZHA, Sonoff Dongle-P MG24 Plus y GLEDOPTO GL-C-007P | Evidencia física real de selección, prioridades, animaciones, recuperación Zigbee, reinicio de Core, traducción, clasificación y Alexa/Matter Hub descrita por caso. |
| Laboratorio HAOS | HAOS en VirtualBox; integración Demo; `light.office_rgbw_lights` RGBW y `light.living_room_rgbww_lights` RGBWW | Varias zonas, estados de diagnóstico, eliminación de entrada/Store, recuperación de solicitudes guardadas y actualización/reversión. No prueba dos controladores Zigbee reales. |
| Automatización | Pytest en la matriz de Home Assistant y validadores del PR | Regresiones de motor e integración, Hassfest y HACS/Marketplace. No sustituye ninguna comprobación visual o de hardware. |

Las 16 pruebas completas son el resultado **consolidado** de esas capas. No
representan 16 pruebas completas sobre Zigbee físico. Cuando la consolidación
no identifica por separado el entorno de una repetición reportada, el registro
no la atribuye a hardware adicional.

## Resultados consolidados M-01 a M-20

| ID | Estado | Evidencia reportada | Origen, alcance pendiente u observación |
|---|---|---|---|
| M-01 | **Completa** | Se repitió la activación del mismo modo fijo y de un modo animado `pulse`; ambos conservaron el comportamiento idempotente esperado. | Confirmación adicional del propietario; no se registra como una nueva prueba con dos dispositivos Zigbee. |
| M-02 | **Completa** | Cine y Lectura se sustituyeron de forma exclusiva; al activar uno el otro pasó a OFF y el selector reflejó la selección. | No se midió latencia; no se atribuye una medición inexistente. |
| M-03 | **Completa** | Cine P50 quedó seleccionado bajo una notificación roja P70; al vencer el aviso, Cine recuperó automáticamente el control físico. | — |
| M-04 | **Completa** | Cine se desactivó mientras P70 ganaba y no reapareció al terminar la notificación. | — |
| M-05 | **Completa** | La regla numérica P40 siguió procesando el sensor detrás de Cine P50 y, al liberar Cine, apareció el color del valor más reciente, no uno obsoleto. | La interfaz actual de puntos RGB es técnica y se propone mejorar en alpha.3. |
| M-06 | **Pendiente de hardware físico; simulación satisfactoria** | En HAOS VirtualBox, dos zonas sobre `light.office_rgbw_lights` y `light.living_room_rgbww_lights` funcionaron independientemente, conservaron prioridades y recuperaron solicitudes inferiores. | Las dos entidades procedían de Demo. Falta repetir con dos controladores Zigbee reales. |
| M-07 | **Completa** | Tras reiniciar Home Assistant Core, el modo seleccionado y su configuración se recuperaron sin reactivación manual. | No equivale a reiniciar todo HAOS. |
| M-08 | **Completa** | **Sin modo** desactivó la selección, sincronizó interruptores y liberó la intención sin ordenar un apagado físico forzado. También se repitió sin ninguna solicitud inferior activa y funcionó correctamente. | M-05 conserva además la evidencia de recuperación de una regla inferior. |
| M-09 | **Completa** | Se editó el color de Cine; tras guardar, recargar y reiniciar Core prevaleció la definición nueva y no reapareció el color anterior. | Guardar Options Flow recarga la entrada; no fue una edición en caliente sin interrupción. |
| M-10 | **Parcial** | Un modo temporal activo se eliminó y dejó de estar disponible para Smart LED Manager. | Home Assistant conservó una entidad residual en su registro y el propietario la eliminó manualmente. La integración no limpió automáticamente ese registro. |
| M-11 | **Completa** | Con el GLEDOPTO sin alimentación se alternó Cine/Lectura; al reconectar se aplicó únicamente el naranja de Lectura, que era la selección final. | Los fallos de comunicación durante la desconexión fueron esperados. |
| M-12 | **Completa** | Con ZHA aún mostrando `on`, Lectura se recuperó automáticamente al responder otra vez el controlador. | Sólo consta el primer fallo de 8 posibles intentos; no se afirma que se observaran los ocho. |
| M-13 | **Completa** | Alternancias rápidas mediante interruptores y selector dejaron como ganadora la última selección, con entidades sincronizadas y color correcto. | No fue estrés extremo ni multidispositivo. |
| M-14 | **Completa** | Con solicitudes P50 se verificaron `newest`, `oldest` y `lexical`; al cancelar la ganadora se recuperó el modo correcto. | La configuración habitual quedó en `newest`. |
| M-15 | **Parcial** | `light.luz_no_autorizada` fue rechazada y los selectores sólo ofrecieron la tira autorizada. Los dos registros WebSocket/script correspondían al mismo rechazo. | No se inyectaron datos alterados manualmente para intentar eludir la lista autorizada. |
| M-16 | **Completa en laboratorio** | Además de la recarga con `pulse`, se eliminó la entrada después de usar un modo animado. Desaparecieron la integración y sus entidades virtuales sin errores; `/config/.storage` no conservó archivos `smart_led_manager.*`. | Ejecutada en laboratorio HAOS. No se atribuye a la Raspberry Pi ni a hardware Zigbee físico. |
| M-17 | **Parcial** | `blink` rojo P70, `pulse` rojo y cancelación anticipada de un `pulse` de 60 s funcionaron; Cine recuperó el control sin órdenes rojas tardías. | No se repitió físicamente toda la batería alpha.1; el resto conserva su evidencia heredada y automatizada. |
| M-18 | **Completa en el alcance de diagnóstico** | En Raspberry Pi ya se habían observado `winner`, `masked` y `no_mode`. En VirtualBox, un modo P70 compartido entre dos luces Demo produjo `winner → partial → winner → no_mode`; durante `partial`, P90 controló Oficina mientras Sala conservó P70, y al cancelar P90 ambas recuperaron el modo. | Se confirmaron seis verificaciones. Los JSON originales de la ejecución VirtualBox no se adjuntaron y no se presenta como prueba física con dos Zigbee. |
| M-19 | **Completa en el alcance de recuperación probado** | En VirtualBox se añadieron al Store `smart_led_manager:mode:orphan_m19` y `lab_m19_unmanaged` sobre `light.kitchen_lights`. Tras reiniciar Core ambas desaparecieron; `lab_m20_oficina` permaneció y las luces siguieron operativas. | El registro confirmó el rechazo del objetivo no administrado. No se probó corrupción completa de la sintaxis JSON. |
| M-20 | **Completa en laboratorio** | Alpha.1 se configuró con una solicitud persistente P60 para Oficina y una regla numérica P40 para Sala. La actualización a alpha.2 aprobó siete comprobaciones y la reversión posterior del código a alpha.1, sin recrear la entrada, aprobó otras siete. | Conservó entrada, luces, solicitudes, regla y comportamiento anterior; la prueba fue HAOS VirtualBox, no hardware Zigbee físico. |

### Advertencia controlada de M-12

Durante la falta de respuesta se observó:

```text
Light command for light.gledopto_gl_c_007p failed on attempt 1/8: Failed to send request: device did not respond; retrying current intent in 5.00 seconds
```

La advertencia representa el primer fallo controlado y la espera progresiva de
la recuperación Zigbee. La tira terminó mostrando Lectura sin una nueva acción,
por lo que no se clasifica como defecto de recuperación.

### Rechazo controlado de M-15

La acción sobre `light.luz_no_autorizada` devolvió:

```text
These lights are not authorized for Smart LED Manager: light.luz_no_autorizada
```

Las entradas de registro de `homeassistant.components.websocket_api.http.connection`
y `homeassistant.helpers.script.websocket_api_script` reflejaron el mismo
rechazo deliberado; no fueron dos fallos independientes del motor.

### Recuperación controlada de M-19

Tras insertar en el almacenamiento de laboratorio una solicitud de modo
huérfana y otra dirigida a una luz no administrada, el reinicio de Core retiró
ambas sin afectar la solicitud válida. El registro mostró:

```text
Ignoring unauthorized or invalid stored request lab_m19_unmanaged: unmanaged targets: light.kitchen_lights
```

Esta evidencia cierra M-19 para la recuperación de solicitudes semánticamente
inválidas o no autorizadas. No demuestra recuperación frente a un archivo JSON
con sintaxis completamente corrupta, escenario que se conserva como prueba de
endurecimiento separada.

### Eliminación de definición frente al registro de entidades

M-10 confirmó que eliminar un modo retira su definición y su solicitud del
motor. Esto no equivale necesariamente a borrar de inmediato la entrada
persistente del Entity Registry de Home Assistant. La entidad residual quedó
marcada como no proporcionada y pudo eliminarse manualmente. Debe estudiarse en
un ciclo posterior si Smart LED Manager puede limpiar de forma selectiva las
entidades que realmente posee, sin eliminar registros indiscriminadamente ni
romper automatizaciones.

## Alexa y Matter Hub — validación alpha.2

La exposición fue **validada funcionalmente por el propietario** con
Home-Assistant-Matter-Hub `2.0.60`. Smart LED Manager creó interruptores para
Cine y Lectura; el propietario les asignó etiquetas en Home Assistant, Matter
Hub los expuso y Alexa permitió activar y desactivar ambos modos. La exclusividad
y la sincronización de estados en ambos sentidos fueron satisfactorias y no se
reportaron errores funcionales.

Smart LED Manager no se comunica directamente con Alexa ni con Matter Hub:
expone entidades `switch` y el puente presenta esas entidades al ecosistema
Matter. El estado del interruptor expresa **selección lógica del modo**, no una
confirmación física independiente del color.

Alexa recibió inicialmente nombres como **Smart LED Manager Cine**. El
propietario lo renombró manualmente a **Cine** para obtener órdenes naturales.
Queda propuesta para alpha.3 una estrategia de nombres o aliases breves que
pueda incluir la zona cuando existan duplicados, conservando los `unique_id` y
las automatizaciones existentes.

En alpha.3, D44-08 y D44-09 acreditaron la activación y desactivación
por voz de Lectura, sincronización, selección durante avisos,
identidad, nombre personalizado y el alias observado con Matter Hub
2.1.0. La aprobación original de Cine y Lectura en 2.0.60 conserva
su propio alcance. [Resultados de D.4.4](#resultados-físicos-de-d44).

## Clasificación y traducciones — verificadas

Con el commit `8e21b28`, el propietario confirmó en HAOS `2026.11.2` que:

- Smart LED Manager aparece en **Ajustes > Dispositivos y servicios >
  Integraciones**, no solamente como Ayudante;
- el Options Flow aparece en español con el perfil **Español
  (Latinoamérica)** (`es-419`);
- la actualización conservó luces autorizadas, reglas y modos;
- no aparecieron errores nuevos.

No se realizó una comprobación independiente con el perfil `es`; sólo se
atribuye validación física a `es-419`.

## Pendientes consolidados de alpha.2

- M-06: repetir las dos zonas con dos controladores Zigbee físicos; la
  simulación RGBW/RGBWW mediante Demo ya fue satisfactoria.
- M-10: evaluar el ciclo de vida del Entity Registry tras eliminar modos.
- M-15: configuración alterada en un entorno seguro, sin manipular la
  instalación principal.
- M-17: no se repitió toda la matriz física heredada de alpha.1.
- Endurecimiento adicional: corrupción sintáctica completa de un archivo JSON;
  M-19 ya cubre solicitudes guardadas huérfanas y no autorizadas.
- Firmware del coordinador y del GLEDOPTO, y fecha/hora exacta de ejecución.
- Estrés extremo multidispositivo, grupos Zigbee/R-06 y otros controladores.

## Cierre

Adjunta este archivo actualizado o un informe equivalente al PR candidato,
incluyendo fallos y limitaciones. Un fallo de hardware/integración externa debe
distinguirse de un fallo del motor, pero no ocultarse. La autorización para
fusionar o publicar sigue siendo una decisión separada.

## `0.1.0-alpha.3`, Bloque A — resultado reportado

| Campo | Registro |
|---|---|
| Fecha del reporte | 23 de noviembre de 2026 |
| Entorno | HAOS VirtualBox |
| Versión | `0.1.0-alpha.3`, Bloque A |
| SHA | `fa9ecd650485e27ee1f1f22654972a1c47379c17` |
| Resultado | **8/8 aprobadas por reporte del propietario** |
| Evidencia | Resultados comunicados por el propietario; no se recibieron ni se atribuyen logs o métricas adicionales. |

| Caso | Alcance | Resultado reportado |
|---|---|---|
| A-01 | Migración alpha.2 → alpha.3 | Aprobada |
| A-02 | Organización de dispositivos | Aprobada |
| A-03 | Conservación de entidades | Aprobada |
| A-04 | Renombrar y asignar área | Aprobada |
| A-05 | Exposición de switches | Aprobada |
| A-06 | Eliminación selectiva | Aprobada |
| A-07 | Persistencia y reinicio | Aprobada |
| A-08 | Regresión de prioridades | Aprobada |

Este resultado cierra el plan VirtualBox del Bloque A, pero no convierte la
ejecución en prueba física Zigbee. Continúan pendientes la repetición en
Raspberry Pi 5/ZHA/GLEDOPTO, la comprobación física de nombres y control por
Alexa/Matter Hub, M-06 con dos controladores Zigbee reales y las demás pruebas
físicas parciales heredadas de alpha.2. Alpha.3 no está completamente validada
ni publicada.

## `0.1.0-alpha.3`, Bloque B — resultado reportado

| Campo | Registro |
|---|---|
| Fecha del reporte | 23 de noviembre de 2026 |
| Entorno | HAOS VirtualBox |
| SHA funcional | `f8b9fc9ec8dc0a31378bb50595d605a2c88a48fe` |
| Resultado | **B-01 a B-10, 10/10 aprobadas por reporte del propietario** |
| Evidencia | Resultados comunicados por el propietario; no se recibieron ni se atribuyen capturas, logs o métricas adicionales. |

### HAOS VirtualBox — administrador y editor de reglas

| Caso | Procedimiento | Resultado esperado | Estado |
|---|---|---|---|
| B-01 | Actualiza desde el Bloque A sin eliminar la entrada. Abre una regla de estado antigua. | Conserva `id`, valores, luces, zonas, modos, selectores, switches y solicitudes persistentes; la regla heredada aparece habilitada. | Aprobada (reporte) |
| B-02 | Edita nombre, origen, condición, prioridad, RGB y brillo de una regla de estado activa. | Tras guardar y recargar se aplica sólo la definición nueva; no aparece una intención anterior. | Aprobada (reporte) |
| B-03 | Edita origen, destino, prioridad, modo y límites de una regla numérica. | Conserva el mismo `id` y responde al origen nuevo, sin órdenes del origen anterior. | Aprobada (reporte) |
| B-04 | Agrega, edita y elimina puntos con el selector RGB; intenta duplicar un valor y dejar un solo punto. | Ordena automáticamente, muestra la unidad disponible y bloquea duplicados o menos de dos puntos. No exige cadenas RGB. | Aprobada (reporte) |
| B-05 | Abre el editor, cambia metadatos y puntos y elige **Descartar cambios**. | No cambia opciones ni envía órdenes físicas intermedias. | Aprobada (reporte) |
| B-06 | Duplica una regla, revisa su nombre e identificador y actívala después de ajustar prioridad/destino. | La original queda intacta; la copia usa `id` nuevo y comienza deshabilitada. | Aprobada (reporte) |
| B-07 | Mantén una regla inferior enmascarada por un modo superior; edita color, prioridad y destino, luego libera el modo. | No hay destello intermedio; aparece únicamente la intención editada vigente en el destino nuevo. | Aprobada (reporte) |
| B-08 | Cambia los destinos de Sala a Oficina; después deshabilita y elimina la regla activa. | Sala deja de recibir la regla, Oficina recibe la vigente y, al deshabilitar/eliminar, no hay recuperación tardía. | Aprobada (reporte) |
| B-09 | Reinicia Core con una regla habilitada, otra deshabilitada y un modo persistente. | Se reconstruyen sólo intenciones vigentes; no se duplican listeners, solicitudes, animaciones ni entidades. | Aprobada (reporte) |
| B-10 | Provoca una actualización numérica dentro del intervalo mínimo y guarda otra definición antes de la evaluación diferida. | La tarea del catálogo anterior termina durante la recarga y no reintroduce la solicitud obsoleta. | Aprobada (reporte) |

Comprueba también que una notificación temporal activa puede terminar durante
la recarga: es la política documentada, no una edición completamente en
caliente. Si se observa una orden después de descartar el flujo o una regla
vieja reaparece, registra el log y detén la prueba.

### Raspberry Pi 5, ZHA y GLEDOPTO — repetición física separada

1. Repite B-02, B-04, B-07 y B-08 sobre
   `light.gledopto_gl_c_007p`, registrando cada orden visible y cualquier
   advertencia ZHA.
2. Cambia entre Sala y Oficina sólo si ambas tienen controladores reales. No
   marques M-06 completo usando dos entidades Demo o un único controlador.
3. Durante una recarga confirma que no queda una animación anterior ni se
   reproduce una regla eliminada al reconectar el controlador.
4. Reinicia Core y confirma la regla habilitada vigente, la regla deshabilitada
   ausente y la selección de modo persistente.
5. Si se prueba Matter Hub/Alexa, registra por separado los nombres y acciones
   recibidos. La organización correcta en Home Assistant no demuestra por sí
   sola compatibilidad de voz.

No ejecutes eliminaciones sobre la instalación principal sin copia de
seguridad. Este 10/10 corresponde a HAOS VirtualBox y no sustituye la repetición
física Zigbee pendiente.

## Registro de `0.1.0-alpha.3`, Bloque B.1

Usa una copia de seguridad o una instancia aislada. Registra SHA completo,
fecha/hora, versión de Home Assistant, navegador, tamaño de pantalla y resultado
real. Las pruebas automatizadas no cuentan como ejecución visual HAOS.

### HAOS VirtualBox — panel gráfico avanzado

| Caso | Procedimiento | Resultado esperado | Estado |
|---|---|---|---|
| B1-01 | Actualiza la carpeta completa sin eliminar la entrada, reinicia Core e inicia sesión como administrador. | Smart LED Manager aparece en la barra lateral; `/smart-led-manager-editor` abre el panel sin YAML, CDN ni error de carga. Un usuario no administrador no puede acceder. | **Aprobada (reporte del propietario)**. El primer intento falló por `MappingProxyType`; se corrigió manualmente en `9ba3b0c` y se endureció después. |
| B1-02 | Abre una regla numérica creada en el Bloque B. | Aparecen el mismo nombre, `id`, origen, estado, unidad, modo y puntos; prioridad, destinos y brillo se muestran sin alterarse. | **Aprobada (reporte del propietario)** |
| B1-03 | Revisa una curva con intervalos desiguales, negativos y decimales en tema claro y oscuro, escritorio y móvil. | Barra, eje, marcas y etiquetas respetan posiciones reales; los datos siguen legibles y utilizables con teclado y tacto. | **Aprobada (reporte del propietario)** |
| B1-04 | Agrega un punto, cambia valor/color, selecciona desde barra y gráfica, elimina otro y prueba duplicado/NaN/menos de dos. | Ordena automáticamente; RGB/hex y muestra coinciden; validación impide guardar datos inválidos sin perder el borrador. | **Aprobada (reporte del propietario)** |
| B1-05 | Simula valores exactos, intermedios y fuera de extremos en `interpolate` y `ranges`. | Color, RGB/hex y punto/intervalo coinciden con la regla; no se envían órdenes `light.*` ni cambia la tira. | **Aprobada en HAOS VirtualBox (reporte); repetición física pendiente** |
| B1-06 | Modifica puntos y usa **Restaurar borrador**; repite y usa **Descartar y volver**. | Restaurar recupera lo cargado; descartar deja opciones, Store, motor y estado físico sin cambios. | **Aprobada en HAOS VirtualBox (reporte); repetición física pendiente** |
| B1-07 | Guarda una edición válida y vuelve a abrir tras la recarga. | Conserva `id` y todos los campos no editados; persiste sólo modo/puntos nuevos y la regla activa se reevalúa normalmente. | **Aprobada en HAOS VirtualBox (reporte); repetición física pendiente** |
| B1-08 | Abre la misma regla en dos sesiones; guarda en la primera y luego intenta guardar el borrador antiguo. | La segunda recibe conflicto claro, no sobrescribe y puede recargar la configuración vigente. | **Aprobada (reporte del propietario)** |
| B1-09 | Reinicia Core, descarga/recarga y elimina la entrada en la instancia aislada. | El panel reaparece sólo con entrada cargada; no quedan tareas, animaciones ni panel visible tras descargar/eliminar, y una instalación nueva no muestra reglas antiguas. | **Aprobada (reporte del propietario)** |
| B1-10 | Edita la misma regla con el editor nativo y repite una prioridad/modo/notificación del Bloque B. | Ambos editores siguen disponibles, el formato heredado continúa compatible y no hay regresión de prioridades, modos, zonas o recuperación. | **Aprobada en HAOS VirtualBox (reporte); repetición física pendiente** |

El propietario reportó el recorrido B1-01 a B1-10 como 10/10 sobre
`6ad79e0c3c388f714f08c727ba17f315807310a4` en HAOS VirtualBox. Sumado a A
8/8 y B 10/10, el total comunicado es 28/28. Este registro no atribuye capturas,
logs ni métricas no entregados y no convierte VirtualBox en prueba Zigbee.

### Repetición física separada

Después de B1-01 a B1-10 en VirtualBox, repite B1-05, B1-06, B1-07 y B1-10
con Raspberry Pi 5/ZHA/GLEDOPTO. Distingue la ausencia de órdenes durante la
simulación de la aplicación real posterior al guardado. No marques el panel
validado en hardware físico hasta recibir el reporte del propietario.

## Resultado de C.2.1 en VirtualBox

El propietario confirmó el 26 de noviembre de 2026 el recorrido práctico
en HAOS VirtualBox sobre `cf2f371353dc6321baaef67c0ca8858e6d564110`.
Resultado informado de 6/6, sin observaciones adicionales.

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| P-01 | Crear y guardar | Aprobada |
| P-02 | Editar y cancelar | Aprobada |
| P-03 | Guardar y salir | Aprobada |
| P-04 | Recargar la integración | Aprobada |
| P-05 | Persistencia | Aprobada |
| P-06 | Eliminar | Aprobada |

[Recorrido C.2.1](haos-c21-checks.md). Los casos C-01–C-20, U-01–U-06 y la
validación física Zigbee conservan su registro independiente.

## Plan pendiente de `0.1.0-alpha.3`, Bloque C

Sigue el [recorrido detallado C-01 a C-20](haos-block-c-walkthrough.md) para
preparar las entidades Demo, configurar cada regla y registrar los resultados.

### Incidencias antes de C.1

El propietario reprodujo en HAOS VirtualBox, sobre `1b3499c`, un salto desde
`/smart-led-manager-editor` a `/home/overview` durante la edición o el
guardado. También reportó campos que pedían JSON e identificadores de entidad
en el catálogo gráfico. El reporte disponible describe las pantallas y la
navegación. La evidencia adjunta al repositorio es textual.

El código anterior retiraba el panel al descargar la entrada en cada
guardado. El [enrutador del frontend 20261028.6](https://github.com/home-assistant/frontend/blob/20261028.6/src/layouts/partial-panel-resolver.ts)
reconstruye las rutas y selecciona la vista predeterminada cuando la ruta
activa desaparece. C.1 conserva el panel en la recarga de opciones, valida la
disponibilidad antes de escribir y usa controles gráficos para las reglas.
También comprueba la presencia de miembros de grupos, vuelve a resolver la
membresía y valida el destino justo antes del envío. C-03, C-06, C-08,
C-10 y C-19 incluyen regresiones específicas. Conserva las 10/10 de B.1
sobre su commit y repite su recorrido de edición en C.1.

### Casos

Ejecuta esta batería en una copia de HAOS VirtualBox partiendo de B.1. Registra
el SHA exacto instalado, fecha/hora, zona horaria, Home Assistant, navegador y
resultado observado. Usa el HEAD publicado de C.1, cuyo SHA funcional figura
en el [proceso de release](release.md). Todos los casos siguientes están
**pendientes** y sólo el propietario puede cerrarlos.

| Caso | Procedimiento | Resultado esperado | Estado |
|---|---|---|---|
| C-01 | Haz copia, actualiza la carpeta completa desde B.1 sin eliminar la entrada y reinicia Core. | Conserva `entry_id`, luces, Store, zonas, modos, entidades, nombres y reglas; aparece el catálogo unificado sin duplicados. | Pendiente |
| C-02 | Abre y ejecuta reglas heredadas de estado y numéricas, incluida una sin `enabled`. | Mantienen `id`, puntos, prioridad y comportamiento; la ausencia de `enabled` equivale a habilitada. | Pendiente |
| C-03 | Desde el panel crea, edita, duplica, deshabilita y elimina una regla de cada tipo; descarta otro borrador. | CRUD completo, copia con `id` nuevo y deshabilitada, guardado estable y descarte sin efectos físicos. | Pendiente |
| C-04 | Combina luces individuales y dos zonas con destinos superpuestos. | Se resuelve cada luz física una sola vez y ningún modo deja las luces de su zona. | Pendiente |
| C-05 | Selecciona un área y una etiqueta que incluyan luces administradas y ajenas. | Sólo aparecen/controlan las administradas; la vista previa muestra las exclusiones. | Pendiente |
| C-06 | Prueba grupo anidado válido y después ciclo, grupo opaco, miembro ausente y luz no autorizada. | El válido se expande a luces físicas; cada variante insegura se rechaza completa y no envía al grupo. | Pendiente |
| C-07 | Selecciona “todas las administradas” junto con otros destinos y luego intenta guardar una selección vacía. | Deduplica todas las autorizadas; vacío se rechaza y nunca se interpreta como todas. | Pendiente |
| C-08 | Con una regla continua activa cambia membresía de grupo, área o etiqueta y elimina/renombra una entidad. | Retira destinos anteriores, aplica sólo a los nuevos seguros, registra inválidos y no toca solicitudes ajenas. | Pendiente |
| C-09 | Crea puerta abierta AND (presencia OR ayudante) AND NOT alarma; alterna cada fuente y usa `unknown`/`unavailable`. | Reevalúa fuentes secundarias; NOT no convierte datos desconocidos en verdadero. | Pendiente |
| C-10 | Prueba horario diurno, 22:00–06:00, cambio de día y arranque dentro del intervalo en la zona local. | Entra/sale sin cambio del sensor; en el nocturno el día es el de inicio y no hay polling visible. | Pendiente |
| C-11 | Exige permanencia y rompe la condición antes del plazo; repite hasta cumplir y después recarga durante la espera. | Cancela el primer contador, reevalúa al cumplir y tras recarga empieza desde cero. | Pendiente |
| C-12 | Prueba `above`, `below`, `inside` y `outside` en los límites exactos, primero con color fijo y después con puntos/rangos. | Activación y RGB son independientes y respetan límites documentados y unidades sin conversión. | Pendiente |
| C-13 | Recorre la banda de histéresis y después publica `unknown`, `unavailable`, NaN/valor no numérico y recuperación. | No oscila en la banda; inválidos liberan y la recuperación parte del estado inicial seguro. | Pendiente |
| C-14 | Dispara una regla desde `input_button` y desde un trigger de cambio de estado. | Cada pulso crea una solicitud temporal; el botón no se interpreta como interruptor persistente. | Pendiente |
| C-15 | Dispara un evento del bus y una entidad del dominio `event`; haz que una condición descartada se cumpla después. | Sólo el evento actual activa; el descartado no se reproduce posteriormente. | Pendiente |
| C-16 | Configura un device trigger realmente disponible en la instancia y luego uno inválido. | El compatible se registra y cancela correctamente; el inválido se rechaza al guardar sin listener residual. | Pendiente |
| C-17 | Repite rápidamente el mismo evento, enmárcalo con prioridad superior y deja que venza. | Renueva una sola solicitud, no crea cola ni animación duplicada y una vencida nunca aparece al liberar la superior. | Pendiente |
| C-18 | Edita destinos, color y prioridad de una regla activa mientras está enmascarada; deshabilítala antes de liberar la superior. | Sólo existe la intención editada vigente y la deshabilitada no reaparece. | Pendiente |
| C-19 | Guarda en dos sesiones, prueba usuario no administrador, entrada descargada y previsualizaciones. | Conflicto claro, acceso denegado, escritura rechazada y cero cambios en luces, Store o motor. | Pendiente |
| C-20 | Reinicia, descarga/recarga, elimina en instancia aislada y repite prioridades, zonas, modos, panel y recuperación anteriores. | Sin listeners, timers, tareas, animaciones o solicitudes tardías; una instalación nueva no hereda reglas. | Pendiente |

### Repetición física Zigbee separada para C

Tras cerrar VirtualBox, repite C-04, C-08, C-12, C-13, C-17, C-18 y C-20 en
Raspberry Pi 5 con ZHA y controladores reales cuando el caso lo permita. M-06
sigue exigiendo dos controladores Zigbee. B-02, B-04, B-07, B-08, B1-05,
B1-06, B1-07 y B1-10 conservan su repetición física pendiente. Alexa/Matter
Hub, M-10, M-15 y M-17 mantienen el alcance parcial ya documentado. La mera
instalación de Matter Hub o la existencia de un device trigger no aprueba esas
pruebas.

## Resultado de C.2.2 en VirtualBox

El propietario confirmó **10/10 pruebas funcionales aprobadas** en HAOS
VirtualBox con Home Assistant Core 2026.11.3 y el SHA funcional
`7a0fc49c2eda8a15e9b0e658e10b6da2efaede29`.
[Guía usada para el recorrido](haos-c22-checks.md).

| Caso | Prueba | Resultado |
| --- | --- | --- |
| Q-01 | Centro de administración | Aprobada |
| Q-02 | Luces administradas | Aprobada |
| Q-03 | Crear y editar zonas | Aprobada |
| Q-04 | Protección de dependencias | Aprobada |
| Q-05 | Crear y editar modos | Aprobada |
| Q-06 | Activación exclusiva | Aprobada |
| Q-07 | Control externo | Aprobada |
| Q-08 | Borradores y recarga | Aprobada |
| Q-09 | Persistencia y eliminación | Aprobada |
| Q-10 | Regresión C.2.1 | Aprobada |

**Validación visual con observaciones.** El propietario indicó:

> Por lo que estuve probando es completamente funcional, solo que se presenta
> algo grande el menú principal, ya que abarca toda la pantalla completa, tal
> vez un ajuste de tamaño sería más conveniente

La observación sobre el tamaño se cerró al aprobar el inicio compacto en C.2.3.

## Resultado de C.2.3 en VirtualBox

El propietario aprobó **12/12** en HAOS VirtualBox con Home Assistant Core
2026.11.3 y el SHA `98e77d013ef03581f3aa1359d8576935effe4645`. Aprobó el
tamaño del inicio y la validación visual de C.2.3, sin observaciones.
[Guía usada para el recorrido](haos-c23-checks.md).

| Caso | Prueba | Resultado |
| --- | --- | --- |
| R-01 | Menú principal compacto | Aprobada |
| R-02 | Mis automatizaciones | Aprobada |
| R-03 | Temperatura | Aprobada |
| R-04 | Humedad | Aprobada |
| R-05 | Potencia instantánea | Aprobada |
| R-06 | Energía acumulada | Aprobada |
| R-07 | Seguridad | Aprobada |
| R-08 | Presencia | Aprobada |
| R-09 | Permanencia y espera al finalizar | Aprobada |
| R-10 | Simulación sin cambios físicos | Aprobada |
| R-11 | Guardado, borradores y recarga | Aprobada |
| R-12 | Persistencia y regresiones | Aprobada |

C-01–C-20, U-01–U-06 y las pruebas físicas conservan sus estados.

## Resultado de C.2.4 en VirtualBox

SHA funcional `05e0674c941f8b67f7b3a21bd66eb32a998eae68`.
Linux pasó 253 pruebas por versión de Core (`2026.11.0`, `2026.11.2` y
`2026.11.3`), con 85,19 % de cobertura con ramas. Pasaron las 12 pruebas
frontend, Ruff, Hassfest, HACS/Marketplace y el navegador con la integración
instalada en Core 2026.11.3.
[CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/45897281530) ·
[Validadores de HA](https://github.com/abel-smart-home/smart-led-manager/actions/runs/45897281548).

El propietario aprobó **8/8 casos y la revisión visual** con ese SHA en
HAOS VirtualBox, Core 2026.11.3.

| Caso | Prueba | Resultado |
| --- | --- | --- |
| S-01 | Catálogo de avisos | Aprobada |
| S-02 | Simulación y ejecución de avisos | Aprobada |
| S-03 | Selector nativo de Home Assistant | Aprobada |
| S-04 | Horario diurno | Aprobada |
| S-05 | Horario nocturno y reinicio | Aprobada |
| S-06 | Reglas avanzadas | Aprobada |
| S-07 | Guardado, borradores y persistencia | Aprobada |
| S-08 | Revisión visual | Aprobada |

El propietario informó inicialmente que las simulaciones funcionaban y
quiso comprobar la ejecución real de horarios y condiciones. Las dos
comprobaciones adicionales se realizaron con el mismo código.

| Comprobación real en HAOS VirtualBox | Resultado |
| --- | --- |
| A · Ejecución de un horario | Funcionó correctamente |
| B · Ejecución de una regla por condiciones | Funcionó correctamente |

Resultado adicional **2/2**. Observación final «todo correcto». Las
comprobaciones establecieron el funcionamiento en ese entorno y la causa
de la duda inicial quedó indeterminada. C-01–C-20, U-01–U-06 y las pruebas
físicas pendientes conservan sus estados.
[Guía de instalación, recuperación y recorrido](haos-c24-checks.md) ·
[Comparación visual y capturas de Core](design/c24-evidence/README.md).

## Resultado de C.2.5 en VirtualBox

SHA funcional `e9ac4753680f03a541483ddab43277039bb0d39e`.
Linux pasó 254 pruebas por versión de Core (`2026.11.0`, `2026.11.2` y
`2026.11.3`) con 85,43 % de cobertura con ramas. Pasaron las 12 pruebas frontend,
Ruff, Hassfest, HACS/Marketplace y el navegador con la integración instalada
en Core 2026.11.3. Se verificó el guardado al ocultar la barra, el acceso por
Options Flow y la descarga nativa del diagnóstico.
[CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46033976627) ·
[Validadores de HA](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46033976616).

El propietario aprobó **7/7 casos y la revisión visual** con ese SHA en
HAOS 18.4, Core 2026.11.3 y Supervisor 2026.11.0, sobre VirtualBox x86_64.
La instalación usó Python 3.14.10, zona `America/Tijuana` y Smart LED
Manager 0.1.0-alpha.3.

| Caso | Prueba | Resultado |
| --- | --- | --- |
| T-01 | General y barra lateral | Aprobada |
| T-02 | Prioridades y protección de red | Aprobada |
| T-03 | Restablecer y descartar | Aprobada |
| T-04 | Configuración nativa | Aprobada |
| T-05 | Recuperación | Aprobada |
| T-06 | Diagnóstico | Aprobada |
| T-07 | Persistencia y revisión visual | Aprobada |

El propietario pidió un acceso directo al inicio en los submenús tras
aprobar el recorrido. La solicitud se incorpora como mejora de navegación
de C.2.6. [Guía de C.2.5](haos-c25-checks.md) · [Capturas de C.2.5](design/c25-evidence/README.md).

### Evidencia adicional del diagnóstico del propietario

La entrada estaba cargada y el coordinador activo. El diagnóstico informó
cuatro luces administradas, tres zonas, tres modos configurados y activos,
dos definiciones habilitadas (una regla continua y un aviso) y tres solicitudes
activas al capturar. `last_error` era `null` e `issues` estaba vacío. El
desempate era `newest`, con intervalo de 0,80 s y control manual `service_only`.

El historial del motor registró que un aviso P92 desplazó un modo P80. El
aviso venció unos cinco segundos después y volvió a ganar el modo vigente.
Esto acredita las decisiones del motor en VirtualBox. La validación física
Zigbee mantiene su registro separado. Los tres destinos de
`pending_controller_targets` procedían de un campo que incluía intenciones
retenidas tras un envío, además de trabajo en curso. La captura por sí sola
no permite determinar si en ese momento había órdenes esperando.

C-01–C-20, U-01–U-06, M-06 y las demás pruebas físicas conservan sus estados.

## Cierre técnico inicial de C.2.6

SHA anterior `5a4d95eeb7143acc4d9af4dabaace2ab9cd4d872`. La matriz Linux
aprobó 264 pruebas por versión de Core (`2026.11.0`, `2026.11.2` y `2026.11.3`),
con 85,49 % de cobertura con ramas. Pasaron 12 pruebas frontend, Ruff,
navegador con Core 2026.11.3, Hassfest y HACS/Marketplace.
[CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46173340005) ·
[Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46173340063).

| Estado | Entorno y alcance |
| --- | --- |
| Completado | CI Linux y navegador Core. Inicio, Volver, diálogo y foco. Vencimiento durante espera o recuperación. Diagnóstico de envío, retención y disponibilidad. Carga, recarga, Store y ciclo de vida de avisos. |
| Histórico aprobado | El propietario aprobó P-01–P-06, Q-01–Q-10, R-01–R-12, S-01–S-08 y T-01–T-07 en sus respectivas revisiones de laboratorio. El cierre de C.2.4 incluye las dos comprobaciones adicionales de ejecución real en la VM. |
| Parcial heredado | M-10, M-15, M-17 y las variantes documentadas de Matter Hub/Alexa conservan su alcance. |
| Pendiente al publicar el SHA inicial | Los resultados posteriores del propietario están en el [cierre en VirtualBox](#cierre-de-c26-en-virtualbox). |
| Pendiente con Zigbee | Repeticiones físicas de C, A/B/B.1 y de versiones anteriores conservan sus estados. M-06 requiere dos controladores reales. |

[Guía integral en VirtualBox](haos-c26-checks.md) ·
[Comparación con las 25 referencias](design/c26-evidence/README.md) ·
[Investigación de avisos y diagnóstico](design/backend-mapping.md#estabilización-c26).

### Incidente de actualización de C.2.5 a C.2.6

| Entorno | Resultado |
| --- | --- |
| HAOS VirtualBox del propietario, Core 2026.11.3, SHA `5a4d95eeb7143acc4d9af4dabaace2ab9cd4d872` | El panel quedó vacío en Chrome habitual. La barra lateral y la ruta seguían disponibles. Falló **Ctrl + Mayús + R** y funcionó incógnito. La consola informó que `rule-controls.mjs` carecía de la exportación `panelNavigation`. El propietario detuvo la validación antes de iniciar los recorridos integrales. |
| Chrome en CI Linux, Core 2026.11.3, SHA `9aead4411229496bea0133e9a6c55da9a4d243d2` | Instalación limpia aprobada. La prueba con el mismo perfil reprodujo el fallo original y verificó actualización desde C.2.5, recarga normal, vuelta a C.2.5 y segunda actualización. Cargaron las cinco tarjetas y los siete módulos de la misma revisión. Pasaron Inicio, Volver, conservación y descarte del borrador, guardado confirmado y persistencia de luces, zona, modo activo, aviso y preferencia. Cero excepciones JavaScript en los recorridos corregidos. |
| HAOS VirtualBox del propietario, SHA corregido | Incidente cerrado tras aprobar las seis comprobaciones en el navegador habitual. [Resultados AC-01–AC-06](#cierre-de-c26-en-virtualbox). |

El archivo principal antiguo cambiaba su parámetro de revisión. Las
importaciones relativas de JavaScript conservaban las URL de los módulos
secundarios. El *service worker* del frontend de Home Assistant aplicaba
`StaleWhileRevalidate` a esas rutas y podía entregar los bytes de C.2.5
mientras renovaba la caché en segundo plano. Chrome confirmó que la
respuesta incompatible procedía de `CacheStorage`. La huella del módulo
entregado a Chrome coincidió con C.2.5 y la respuesta directa de Core
coincidió con C.2.6.
[Service worker de Home Assistant](https://github.com/home-assistant/frontend/blob/20261028.8/src/entrypoints/service-worker.ts#L186-L231).

La corrección registra en Core una copia inmutable de los archivos del
frontend. La huella SHA-256 de todo el conjunto forma parte de la ruta del
archivo principal y de las dependencias, incluidas las indirectas. La
regresión con Chrome y Core reinicia Core entre instalaciones, mantiene la
misma configuración y la misma caché y comprueba las respuestas de cada
módulo. [Evidencia de Chrome](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46176426082/artifacts/15276250924)
· [Pasos en HAOS VirtualBox](haos-c26-checks.md#primero--actualización-con-la-caché-existente).

Ruff y 266 pruebas con 85,59 % de cobertura con ramas pasaron en cada
versión de la matriz Linux (Core 2026.11.0, 2026.11.2 y 2026.11.3).
Pasaron las 12 pruebas frontend, Hassfest y HACS/Marketplace.
[CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46176426082)
· [Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46176426024).

## Cierre de C.2.6 en VirtualBox

Resultados comunicados por el propietario el 29 de noviembre de 2026.
Entorno HAOS VirtualBox con Core 2026.11.3. SHA validado
`9aead4411229496bea0133e9a6c55da9a4d243d2`, versión `0.1.0-alpha.3`.
Validación visual aprobada. El recorrido integral obtuvo **29/29**.
El incidente de actualización queda cerrado después de **6/6** comprobaciones
en el navegador habitual, sin observaciones.

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| AC-01 | Actualización desde C.2.5 | Aprobada |
| AC-02 | Navegación | Aprobada |
| AC-03 | Protección de borradores | Aprobada |
| AC-04 | Recarga normal | Aprobada |
| AC-05 | Regreso a C.2.5 | Aprobada |
| AC-06 | Segunda actualización | Aprobada |
| N-01 | Inicio y Volver | Aprobada |
| N-02 | Protección de borradores | Aprobada |
| N-03 | Configuración y diagnóstico | Aprobada |
| C-01 | Migración desde B.1 | Aprobada |
| C-02 | Reglas heredadas | Aprobada |
| C-03 | Crear, editar, duplicar y eliminar | Aprobada |
| C-04 | Destinos superpuestos | Aprobada |
| C-05 | Áreas y etiquetas | Aprobada |
| C-06 | Grupos de luces | Aprobada |
| C-07 | Todas las administradas | Aprobada |
| C-08 | Destinos dinámicos | Aprobada |
| C-09 | Condiciones anidadas | Aprobada |
| C-10 | Horarios reales | Aprobada |
| C-11 | Permanencia | Aprobada |
| C-12 | Umbrales y colores | Aprobada |
| C-13 | Histéresis | Aprobada |
| C-14 | Botón y cambio de estado | Aprobada |
| C-15 | Eventos de Home Assistant | Aprobada |
| C-16 | Disparador de dispositivo | Aprobada |
| C-17 | Vencimiento y repetición | Aprobada |
| C-18 | Edición bajo prioridad superior | Aprobada |
| C-19 | Conflictos y permisos | Aprobada |
| C-20 | Reinicio y limpieza definitiva | Aprobada |
| U-01 | Configuración sencilla | Aprobada |
| U-02 | Modos independientes | Aprobada |
| U-03 | Temperatura real | Aprobada |
| U-04 | Aviso desde automatización | Aprobada |
| U-05 | Prioridades combinadas | Aprobada |
| U-06 | Persistencia integral | Aprobada |

### Repetición de C-06, C-08 y C-15

C-06 y C-08 fueron inicialmente parciales. El propietario confirmó que
`light.bed_light` estaba autorizada. La retiró de **Luces administradas**
y comprobó el rechazo del grupo mixto en C-06 y la liberación al incorporar
la luz externa durante una regla activa en C-08.

C-15 falló en el primer intento y su causa exacta queda indeterminada. El
propietario repitió el evento del bus sin condiciones (C-15-A), el mismo
evento con condición de presencia (C-15-B) y el disparador mediante una
entidad `event` (C-15-C). Los tres pasaron. Las cinco comprobaciones de C-06,
C-08 y C-15 pasaron con el mismo código y sin observaciones adicionales.
[Procedimiento actualizado](haos-block-c-walkthrough.md).

Este registro corresponde a VirtualBox. Las repeticiones físicas, en
particular M-06 con dos controladores Zigbee, y las variantes de Alexa/Matter
Hub conservan su estado. Los casos especiales de grupos que sólo se pueden
construir en CI mantienen su evidencia automatizada. Los ajustes de interfaz
posteriores tienen su [propio recorrido corto](haos-c26-final-checks.md).

## Pruebas técnicas de los ajustes finales de C.2.6

SHA de instalación `20912ce42f62552068a4ebf5cd2367c416acabed`. Pasaron
Ruff, 266 pruebas con 85,59 % de cobertura de ramas en cada Core de la
matriz Linux (2026.11.0, 2026.11.2 y 2026.11.3), 15 pruebas frontend,
navegador con Core 2026.11.3, `browser_update`, Hassfest y HACS/Marketplace.
[CI del SHA de instalación](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46243648610)
· [Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46243648554).

El navegador comprobó la apertura directa, la reapertura conservando el ID,
la simulación de condiciones anidadas, el formulario de sólo horario, la
selección por teclado, el guardado y el descarte. Comprobó el rechazo de un
grupo con una luz ajena y el guardado de un evento del bus personalizado.
[Comparación visual en escritorio y móvil](design/c26-final-evidence/README.md).

La prueba `browser_update` incluye el salto desde el SHA que aprobó el
propietario hasta esta revisión. Comprueba que los siete módulos cambian
de ruta juntos y que las definiciones y el modo activo se conservan.
El [recorrido UX-01–UX-06](haos-c26-final-checks.md) se realizó después de
publicar esa revisión.

## Validación de los ajustes finales de C.2.6 en VirtualBox

Resultados comunicados por el propietario el 30 de noviembre de 2026.
Entorno HAOS VirtualBox con Core 2026.11.3. SHA validado
`20912ce42f62552068a4ebf5cd2367c416acabed`, versión `0.1.0-alpha.3`.
Las seis pruebas UX quedaron aprobadas. UX-03 tiene una observación.

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| UX-01 | Acceso directo al editor avanzado | Aprobada. El tipo fijo Regla continua es intencional. |
| UX-02 | Simulación de condiciones anidadas | Aprobada |
| UX-03 | Selectores de estados y valores | Aprobada con observación. Kitchen Window ofrecía sólo el estado Cerrada. |
| UX-04 | Disparadores y eventos personalizados | Aprobada |
| UX-05 | Navegación y borradores | Aprobada |
| UX-06 | Autorización y caché | Aprobada |
| VF-01 | Identidad de Kitchen Window | Confirmada como `cover.kitchen_window` de Demo. |
| VF-02 | Movement Backyard | Aprobada |
| VF-03 | Basement Floor Wet | Aprobada |
| VF-04 | Revisión visual | Aprobada |

El propietario comunicó que no hubo observaciones adicionales. Las
29/29 aprobaciones integrales y las 6/6 comprobaciones de actualización
conservan el SHA de su [registro](#cierre-de-c26-en-virtualbox).

Kitchen Window es una entidad `cover`, con estados base `open` y `closed`.
El selector anterior recurría únicamente al estado actual para este dominio.
La corrección permite elegir Abierta o Cerrada independientemente de la
posición actual. Los estados Abriendo y Cerrando se incluyen al recibirlos
de la entidad o al restaurar un valor guardado. La lista completa y las
sugerencias dependen del contrato de cada dominio. [Implementación de
Demo](https://github.com/home-assistant/core/blob/2026.11.3/homeassistant/components/demo/cover.py)
· [Revisión de dominios y evidencia](design/c26-state-evidence/README.md).

El propietario completó después el
[recorrido de selectores, actualización, guardado y persistencia](haos-c26-state-checks.md).
Las pruebas físicas, M-06 con dos controladores Zigbee y las variantes de
Alexa/Matter Hub conservan su propio estado. La recarga de la integración
finaliza los avisos temporales. El selector nativo de avisos actualiza
su catálogo al recargar su página.

## Pruebas técnicas de cobertura de estados de C.2.6

SHA para instalar `fa0c947fa2cdc7a03214d325edef6c0348f775cf`. Pasaron
Ruff, **266 pruebas** con **85,59 % de cobertura de ramas** por versión de
Core (2026.11.0, 2026.11.2 y 2026.11.3), **18 pruebas frontend**, el
navegador con Home Assistant instalado, `browser_update`, Hassfest y
HACS/Marketplace. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46478239774)
· [Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46478239763).

El navegador verificó el origen Demo de Kitchen Window, Movement Backyard
y Basement Floor Wet en el registro de entidades de Core. Kitchen Window
ofreció ambos estados en cada posición. La regla deshabilitada conservó
el mismo ID al guardar el estado inverso y reabrirla. Los filtros fueron
opcionales y la simulación dejó intactos el estado de la ventana y el de
la luz de prueba.
[Capturas de escritorio y móvil](design/c26-state-evidence/README.md).

La prueba `browser_update` del cierre toma `20912ce` como punto de
partida del salto entre revisiones versionadas. Conserva la comprobación
del fallo original de C.2.5 a C.2.6 y la vuelta a la versión anterior.

## Cierre definitivo de C.2.6 comunicado por el propietario

El propietario aprobó **EF-01, EF-02, EF-03 y EF-04** y la revisión visual,
sin observaciones, en HAOS VirtualBox con Core 2026.11.3 y el SHA
`fa0c947fa2cdc7a03214d325edef6c0348f775cf`. Su cierre informa **88/88
aprobaciones históricas**. Los casos y entornos documentados conservan sus
resultados individuales. [Guía del SHA validado](haos-c26-state-checks.md).

La evidencia técnica de ese SHA se mantiene por separado. La matriz Linux
registró 266 pruebas por versión de Core, 85,59 % de cobertura de ramas
y 18 pruebas frontend. M-06 sigue pendiente con dos controladores Zigbee
reales. M-10, M-15 y M-17 conservan el estado parcial. Las repeticiones
físicas y las variantes de Alexa y Matter Hub mantienen sus registros.

## Recuperación D.1 en HAOS VirtualBox

El propietario cerró la validación funcional y visual el 30 de noviembre de
2026 en **HAOS VirtualBox**, con Core `2026.11.3`, versión
`0.1.0-alpha.3` y SHA instalado `2735c9765c7c2629b8fcabb5f201b087b52b25d8`.
Informó el resultado de cada caso sin observaciones adicionales. La
[guía D.1](haos-d1-checks.md) conserva el recorrido de instalación y reversión.

### Resultados del propietario

| Caso | Comprobación | Resultado en HAOS VirtualBox |
| --- | --- | --- |
| D1-01 | Valores predeterminados | Aprobada |
| D1-02 | Ajustes y borradores | Aprobada |
| D1-03 | Reconexión | Aprobada |
| D1-04 | Ganador vigente | Aprobada |
| D1-05 | Fallo de envío con estado disponible | No reproducible en VirtualBox |
| D1-06 | Presupuesto de reintentos | Aprobada |
| D1-07 | Verificación de estados | Aprobada |
| D1-08 | Transiciones y animaciones | Aprobada |
| D1-09 | Independencia entre luces | Aprobada |
| D1-10 | Persistencia y actualización | Aprobada |

El propietario aprobó **9 de 10 casos principales**. Hubo **1 caso no
reproducible**, **0 fallidos** y **0 pendientes de ejecución ordinaria en
VirtualBox**. Aprobó también la **validación visual** y las dos comprobaciones
complementarias de D1-04 sobre el mismo SHA.

| Comprobación de D1-04 | Resultado |
| --- | --- |
| D1-04-A · Recuperación del último modo | Aprobada |
| D1-04-B · Descartar aviso vencido | Aprobada |

Las dos comprobaciones cuentan dentro de D1-04. Las pruebas mediante estados
simulados de Home Assistant no equivalen a desconexiones físicas Zigbee.

### Comprobaciones físicas pendientes

- **D1-05, trasladada a D.4.** En un entorno con hardware Zigbee y ZHA,
  comprobar un fallo real de envío mientras Home Assistant sigue mostrando
  la luz como encendida o apagada. Registrar el estado de la entidad,
  el fallo, el diagnóstico de reintentos y el resultado en la luz. La
  inyección automatizada ya cubre el fallo. La comprobación física queda
  pendiente.
- **M-06 sigue pendiente** con dos controladores Zigbee reales.
  **M-10, M-15 y M-17 conservan su estado parcial.** Se mantienen los
  pendientes históricos de Zigbee, ZHA, Alexa y Matter Hub.

### Pruebas técnicas de D.1

| Casos | Pruebas que los cubren |
| --- | --- |
| D1-01, D1-02 | Las pruebas de opciones y el navegador verifican la configuración histórica, presets, valores personalizados, validación, restablecimiento, guardado aplicado, conflicto y borradores. |
| D1-03–D1-06 | Las pruebas de controlador y coordinador cubren reconexión con ambas configuraciones, vencimiento y cancelación, fallo de servicio con estado disponible, presupuesto compartido, deduplicación y retención en animaciones. |
| D1-07, D1-08 | pytest comprueba frescura, estado reportado repetido, transiciones, tolerancias, color convertido, rechazo de permiso y restricciones de encendido. La prueba de integración entrega un reporte sin contexto durante el envío sin generar un segundo envío. |
| D1-09 | En Core 2026.11.3, el navegador autorizó dos luces de Demo, cambió la disponibilidad de RGBW mediante la API de estados y comprobó el efecto en RGBW y RGBWW por separado. La repetición M-06 con dos Zigbee reales conserva su estado pendiente. |
| D1-10 | Se comprueba descarga de tareas. Chromium conserva un perfil de navegador durante el fallo histórico, las actualizaciones y la reversión. Verifica módulos, las cinco tarjetas, navegación, confirmación de guardado y persistencia de la configuración. |

Las pruebas técnicas inyectan fallos y reportes para observar estados y
carreras reproducibles. El resultado de hardware se registra aparte. Los
avisos activos siguen finalizando al recargar la entrada.

El SHA de instalación `2735c9765c7c2629b8fcabb5f201b087b52b25d8` superó Ruff
y 277 pruebas en cada versión de Core en Linux (`2026.11.0`, `2026.11.2` y
`2026.11.3`), con 85,81 % de cobertura total con ramas habilitadas.
Pasaron las 18 pruebas frontend, Chromium (`browser`),
`browser_update`, Hassfest y HACS/Marketplace. La prueba de actualización
observó el defecto histórico de caché y comprobó el ciclo C.2.6 → D.1 →
C.2.6 → D.1 en un mismo perfil. La revisión previa `43a19ea` descubrió un
fallo de sincronización de la prueba Chromium. El recorrido final esperó
el botón habilitado después del conflicto y conservó todas las aserciones.
[CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46493689036) ·
[Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46493689143) ·
[Caché y reversión](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46493689036/artifacts/15412714872) ·
[Comparación visual](design/d1-evidence/README.md).

En el HEAD documental previo `64c1bcc5785f4c48f208dbf8283bd23a501fdf1f`,
la primera ejecución de `browser_update` en la rama agotó la espera al
arrancar Chromium. El trabajo pasó en el segundo intento del mismo workflow.
[Primer intento](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46494429691/attempts/1) ·
[Repetición](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46494429691/attempts/2).

## D.2 en HAOS VirtualBox

El propietario cerró la validación funcional y visual el 2 de diciembre
de 2026 en **HAOS VirtualBox**, con Core `2026.11.3`, versión
`0.1.0-alpha.3` y SHA `c0fb1857a7d657bed50eec78931c3848e812bdb0`.

### Resultados del propietario en D.2

| Caso | Comprobación | Resultado en HAOS VirtualBox |
| --- | --- | --- |
| D2-01 | Tiempo real | Aprobada |
| D2-02 | Pausa y reanudación | Aprobada |
| D2-03 | Múltiples interrupciones | Aprobada |
| D2-04 | Caducidad máxima | Aprobada |
| D2-05 | Temporizadores independientes | Aprobada |
| D2-06 | Desconexión y recuperación | Aprobada |
| D2-07 | Repetición, cancelación y eventos | Aprobada |
| D2-08 | Recargas compatibles | Aprobada |
| D2-09 | Cambios funcionales | Aprobada |
| D2-10 | Persistencia y actualización | Aprobada |

El propietario aprobó **10/10 casos principales**, **D2-05-A** como única
comprobación complementaria y la **validación visual**. Hubo **0 fallidos**
y **0 pendientes** en la validación ordinaria de VirtualBox. D2-05-A
resolvió la solicitud inicial de ampliar las instrucciones de D2-05. Con
dos luces Demo y el mismo SHA, Cocina terminó su aviso y permaneció en su
modo base cuando Sala reanudó su tiempo restante. La comprobación cuenta
dentro de D2-05. El cierre quedó sin observaciones funcionales ni visuales
pendientes. [Procedimiento D2-05-A](haos-d2-checks.md#d2-05-a-con-dos-luces-demo).

Las pruebas con Demo, estados inyectados y simulación se registran como
pruebas de laboratorio. D1-05 sigue pendiente de comprobación física en
D.4. M-06 requiere dos controladores Zigbee reales. M-10, M-15 y M-17
conservan su estado parcial. Los pendientes históricos de Zigbee, ZHA,
Alexa y Matter Hub conservan su alcance.

### Evidencia técnica de D.2

| Casos | Comprobación automatizada |
| --- | --- |
| D2-01 a D2-05 | Relojes UTC y monotónico controlables en `tests/test_temporal.py`. Cubren tiempo real fraccionario, interrupción, saldo independiente, vencimiento por luz y caducidad absoluta. |
| D2-06 | La integración de Core comprueba la indisponibilidad inyectada, un fallo de transporte con estado disponible, el saldo lógico y ambas opciones de reconexión D.1. Las pruebas D.1 conservan la cobertura de verificación de reportes. |
| D2-07 | Pruebas de renovación, cancelación y cambios de miembros. Los destinos retirados quedan excluidos y los nuevos reciben como máximo el saldo en tiempo real de la duración original. La regresión de prioridades conserva el desempate. |
| D2-08 | Pruebas de Core para traspaso por preferencia, renombre y selección compatible, fallo de configuración y recarga ordinaria. Se comprueba la exclusión del Store y el cierre de las tareas anteriores. |
| D2-09 | Pruebas de edición funcional, desactivación, eliminación, autorización, esquema compartido y guardado en Options Flow. Chromium comprueba los destinos existentes, la simulación y los borradores. |
| D2-10 | Regresión C y D.1, Core y navegador instalados. La prueba `browser_update` conserva el perfil desde D.1 y repite D.2, D.1 y D.2 con la configuración existente. |

En el SHA instalable `c0fb1857a7d657bed50eec78931c3848e812bdb0`, la
matriz Linux registró 294 pruebas por versión de Core (`2026.11.0`,
`2026.11.2` y `2026.11.3`), 85,97 % de cobertura total con ramas
habilitadas y 21 pruebas frontend. Pasaron Ruff, Chromium,
`browser_update`, Hassfest y HACS/Marketplace. El ciclo D.1 → D.2 → D.1 →
D.2 conservó el mismo perfil de navegador y terminó con cero errores
JavaScript. El subconjunto local de Windows
completó 260 pruebas, con 79,38 % de cobertura al omitir el complemento
de integración que requiere `fcntl`. El umbral del repositorio se
mantuvo en la matriz completa de Linux.

En el candidato `d4a8d1c`, la captura Chromium falló porque la prueba
usó un selector CSS numérico sin comillas. Se corrigió el selector y
se repitió el recorrido con las aserciones completas. Los controles y
las capturas del SHA instalable quedan vinculados aquí.
[CI de D.2](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46600363451) ·
[Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46600363489) ·
[Caché, actualización y reversión](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46600363451/artifacts/15463482355) ·
[Primera ejecución de Chromium](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46599185646/job/142475789509) ·
[Comparación visual](design/d2-evidence/README.md).

## D.3 en HAOS VirtualBox

El propietario concluyó la validación funcional y visual el 3 de diciembre
de 2026 en HAOS VirtualBox con Core `2026.11.3`, versión `0.1.0-alpha.3`
y SHA funcional `657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`.
[Procedimiento](haos-d3-checks.md) · [Referencias aprobadas](design/d3-reference/README.md).

### Resultados del propietario en D.3

| Caso | Resultado |
| --- | --- |
| D3-01 | Aprobada en VirtualBox |
| D3-02 | Aprobada en VirtualBox |
| D3-03 | Aprobada en VirtualBox |
| D3-04 | Aprobada en VirtualBox |
| D3-05 | Aprobada en VirtualBox |
| D3-06 | Aprobada en VirtualBox |
| D3-07 | Aprobada en VirtualBox |
| D3-08 | Aprobada en VirtualBox |
| D3-09 | Aprobada en VirtualBox |
| D3-10 | Pendiente en Matter Hub y Alexa reales. Trasladada a D.4. |
| Validación visual | Aprobada en VirtualBox |

Balance final de D.3: **9/9 casos de laboratorio aprobados**, **0 fallos**,
**1 comprobación externa pendiente** y validación visual aprobada.

El propietario observó: «Al ejecutar los scripts las luces funcionan tal como
se esperaba, todo bien, pero si quiero apagar las tiras como lo hago? tomando
en cuenta que serian comandos de voz». La solicitud de apagado por voz dio
lugar a la ampliación D.3.1. Los resultados aprobados de D.3 se mantienen.

D1-05, M-06, M-10, M-15, M-17 y el resto de comprobaciones físicas Zigbee,
ZHA, Alexa y Matter Hub mantienen su estado histórico.

### Evidencia técnica de D.3

La revisión instalable `657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`
completó 296 pruebas por versión de Core (2026.11.0, 2026.11.2 y 2026.11.3).
Cada matriz obtuvo 86,28 % de cobertura total con ramas. Pasaron Ruff,
las 21 pruebas frontend, Chromium con Core instalado, `browser_update`,
Hassfest y HACS/Marketplace. En el mismo perfil, D.2 → D.3 → D.2 → D.3
conservó las cinco tarjetas, la configuración, Recuperación, la política
temporal y los ajustes del interruptor, con cero errores JavaScript.
La prueba local compatible con Windows completó 260 casos
con 78,80 % de cobertura. El complemento de integración de pytest requiere
`fcntl`, por lo que la matriz completa se ejecutó en Linux con su umbral habitual.
[CI del SHA instalable](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47028366680) ·
[Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47028366698) ·
[Informe de caché](design/d3-evidence/upgrade.json) ·
[Comparación visual de D.3](design/d3-evidence/README.md).

| Casos | Comprobación técnica |
| --- | --- |
| D3-01 a D3-04 | Chromium abrió ambos editores nativos, la guía vacía de creación, el nombre guardado con borrador y la casilla que libera la zona. Core comprobó los IDs al renombrar, los nombres repetidos por zona, los catálogos y la validación cruzada. |
| D3-05 a D3-07 | Un script nativo termina apagado, mantiene la selección y ejecuta su acción externa una vez. Se comprobó el aviso de prioridad superior y la regresión automatizada de disponibilidad D.1 y temporización D.2. |
| D3-08 y D3-09 | Core conservó el nombre y aliases personalizados y el mismo ID de entidad al restablecer el interruptor. La recarga compatible de nombre y alias mantuvo la ejecución del aviso. Chromium comprobó teclado y descarte de borrador. |
| D3-10 | Pendiente de comprobación real con Matter Hub y Alexa en D.4. |

El candidato `a4baa96` detectó un doble de pruebas sin catálogo iterable y
una prueba que mutaba las opciones compartidas antes de solicitar la recarga.
Se corrigieron ambas preparaciones. En `1a3263e` pasaron las tres matrices
Python. Chromium detectó que la interfaz libera la zona mediante la casilla
del campo opcional. Ese candidato también registró un tiempo de espera agotado
al iniciar Chromium en `browser_update`, antes de probar la actualización.
La prueba se ajustó al control nativo y se mejoró el diagnóstico de arranque.
[Candidato inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47027354171) ·
[Segunda ejecución](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47027944146).

## D.3.1 · Modos de apagado

Pruebas técnicas de la revisión inicial
`17e73308eb29b61f9bef5d37e55218c78e9ff976`. El propietario aprobó
posteriormente el SHA corregido
`f49def6ca81fae05d1a665a49a5f3fc57580bb96`.
[Resultados definitivos](#resultados-definitivos-del-propietario-en-d31).
D31-10 requiere Matter Hub y Alexa reales y pasa a D.4 junto con D3-10.
D1-05, M-06, M-10, M-15, M-17 y las variantes físicas anteriores conservan
su estado. [Guía de instalación, reversión y D31-01 a D31-10](haos-d31-checks.md).

| Casos | Evidencia técnica |
| --- | --- |
| D31-01 y D31-02 | Valores heredados y nuevos en Encendida, validación del booleano, formulario nativo y guardado en el panel. Chromium conserva brillo y efecto al alternar y descarta un borrador sin modificar lo guardado. |
| D31-03 y D31-04 | Dos scripts nativos activan Cine y Apagado. La luz Demo reporta `off` y vuelve a ese estado tras vencer el aviso P90 sin repetir el script. Un aviso con permiso de encendido desactivado deja la luz apagada. |
| D31-05 | El motor prueba las prioridades 80 y 100, el empate y el vencimiento real y con pausa. En modo pausa conserva el saldo por luz y respeta la caducidad absoluta. |
| D31-06 | La orden enviada es exclusivamente `light.turn_off` con transición admitida. Se comprueban deduplicación, cancelación de cuadros obsoletos, reporte `off` con atributos de color anteriores y reconexión con ambas opciones de D.1. |
| D31-07 y D31-08 | La prueba Demo conserva intactas otra luz administrada y una luz ajena al catálogo. Siguen vigentes las pruebas de autorización, selección del interruptor aunque la luz esté apagada, alias, IDs y liberación sin orden implícita. |
| D31-09 | Core con Chromium comprueba la recarga, persistencia y regresiones. En HAOS 18.4 con Core 2026.11.3, una VM aislada restauró las instantáneas completas de D.3 y D.3.1 con el mismo perfil de Chromium. La luz Demo pasó de apagada a encendida y volvió a apagada. Se conservaron la ConfigEntry, la selección de cada revisión y las cinco tarjetas, con cero excepciones JavaScript durante la reversión. [Registro de la VM](design/d31-evidence/virtualbox.json). |
| D31-10 | Pendiente externo con Matter Hub y Alexa reales. |

La CI del SHA inicial completó **303 pruebas** en cada Core
`2026.11.0`, `2026.11.2` y `2026.11.3`, con **86,47 % de cobertura
con ramas**, más 21 pruebas frontend, Ruff, Chromium, `browser_update`,
Hassfest y HACS/Marketplace. En Windows pasaron 265 pruebas del subconjunto
local, con 79,02 % de cobertura. El complemento que requiere `fcntl` se
ejecutó en la matriz Linux.
[CI instalable](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47213950666) ·
[Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47213950489) ·
[Capturas y registro de actualización](design/d31-evidence/README.md).

La primera ejecución del push registró un fallo de carga de un módulo del frontend de
Home Assistant durante el regreso histórico de D.2 a D.3, antes de instalar
D.3.1. La ejecución del PR del mismo SHA y la repetición de
`browser_update` del push terminaron el recorrido completo.
[Trabajo inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47213932353/job/144638303668) ·
[Recorrido del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47213950666/job/144638361911) ·
[Repetición del push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47213932353/job/144642984339).

### Incidencias de la validación del propietario en D.3.1

El propietario probó `17e73308eb29b61f9bef5d37e55218c78e9ff976` el
3 de diciembre de 2026 en HAOS VirtualBox con Core 2026.11.3 y luces Demo.
Esta primera revisión quedó pendiente de aprobación funcional.

| Resultado | Casos |
| --- | --- |
| Aprobados | D31-01, D31-02, D31-03 y D31-05 |
| Aprobado con observación | D31-04 |
| Complementario aprobado | D31-05-A |
| Fallidos | D31-06 y D31-08 |
| Pendientes de laboratorio | D31-07 y D31-09 |
| Pendiente externo | D31-10 |
| Validación visual | Pendiente |

Balance del propietario: 5/9 casos de laboratorio aprobados, dos fallidos
y dos pendientes, con una comprobación complementaria aprobada.

> D31-04 tuve que dejarla sin modo, para que funcionara de lo contrario no obedecia a mi entidad boleana.
>
> D31-07 sigue parpadeando no se apaga de indmediato si no hasta que termina.
>
> D31-08 no pude seleccionar los modos a traves de la integracion se congelo, no hace nada.
>
> de aqui en adelante la integracion dejo de funcionar, recargue la integracion sin exito, tuve que reiniciar Haos para que funcionara de nuevo

El segundo comentario también es compatible con el recorrido de animaciones
de D31-06. D31-07 conserva su clasificación pendiente hasta que el
propietario confirme a qué caso correspondía la observación.

#### Diagnóstico técnico de las incidencias

| Incidencia | Resultado |
| --- | --- |
| INC-D31-01 | Comportamiento esperado. En HAOS, la regla P40 aparece activa y enmascarada con Cine P60 o Apagado P60. Al liberar el modo gana si el ayudante sigue encendido. Al apagar el ayudante desaparece la solicitud. Se aclararon las instrucciones para distinguir la selección del ganador efectivo. |
| INC-D31-02 | Confirmados dos caminos de deduplicación con estado obsoleto. Un fotograma cancelado con el envío en curso pudo haber llegado a la luz. También se podía omitir el apagado al comparar un reporte anterior a una orden ya enviada y aún en verificación. La cancelación invalida la firma y la deduplicación por estado comprueba la fecha del reporte. |
| INC-D31-03 | Reproducido con inyección de pausa en el servicio `light`. Al reconectar, el cambio de trabajador propagaba `CancelledError` a la selección WebSocket. Una llamada de luz indefinida también podía retener el bloqueo de mutación que necesita la descarga. Se separa la cancelación del trabajador de la del llamador, se limita la espera del servicio y la descarga detiene el transporte antes de tomar el bloqueo. La prueba de HA comprueba respuesta del WebSocket tras reconexión y recarga. |

El recorrido ordinario del SHA original con Demo no reprodujo el
congelamiento completo del propietario. Se reproduce con un envío en
curso y una interrupción controlada. Sin los registros de la sesión del
propietario, no se puede atribuir a uno de esos caminos concretos su
reinicio de HAOS.

En las regresiones se probaron además la espera de
rate limit, el envío en curso, los reintentos y la cancelación durante
verificación. El SHA original falla seis regresiones dirigidas. Las
pruebas adicionales sobre Core comprueban la respuesta WebSocket
y la selección persistida. La verificación física histórica y los
casos externos siguen pendientes.

#### Repetición en HAOS VirtualBox

Se probó el SHA original y `f49def6ca81fae05d1a665a49a5f3fc57580bb96`
con Core 2026.11.3, dos luces Demo y el mismo perfil de Chromium.
Parpadeo y Pulso P60 se cancelaron al seleccionar Apagado P60. Los
avisos P70 y P90 cedieron ante Apagado P80 o P100, respectivamente.
El aviso P90 siguió activo frente a Apagado P60 y al vencer dejó visible
el apagado. El aviso en pausa conservó su saldo y se reanudó.
El apagado tras reconexión y el interruptor opcional funcionaron.
La segunda zona conservó su modo.

En 18 selecciones y tres recargas por revisión, el SHA original llegó a
separar dos envíos por 34 ms. El mínimo medido con la corrección fue
751 ms con un intervalo configurado de 750 ms. La revisión corregida
conservó la selección tras recargar, terminó sin fotogramas ni órdenes
pendientes y Chromium no registró excepciones durante ese recorrido.
En una comprobación aparte, el panel mostró un error al solicitar un
modo inexistente y recuperó los controles. Después de recargar durante
Parpadeo, se pudo activar Apagado desde ese mismo panel. Una ejecución
intermedia de Chromium registró una excepción `1` sin traza útil. Los
dos recorridos con el controlador final verificado terminaron sin excepciones.
[Registro comparativo de la VM](design/d31-evidence/virtualbox-incidents.json).

El SHA corregido ejecutó **311 pruebas** por versión de Core
`2026.11.0`, `2026.11.2` y `2026.11.3`, con **86,54 % de cobertura
con ramas** y **21 pruebas frontend**. En Windows pasaron 271 pruebas
del subconjunto local con 79,11 % de cobertura. La matriz Linux incluye
las pruebas de integración que necesitan `fcntl`.
[CI del SHA corregido](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47370762198) ·
[Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47370762369).

[Guía de revalidación del propietario](haos-d31-checks.md#revalidar-las-incidencias).

### Resultados definitivos del propietario en D.3.1

El 4 de diciembre de 2026, el propietario aprobó el SHA
`f49def6ca81fae05d1a665a49a5f3fc57580bb96` en HAOS VirtualBox con
Core 2026.11.3 y luces Demo. El cierre registra **9/9 casos principales
de laboratorio** y **13/13 comprobaciones del formulario de
revalidación**. La revisión visual quedó aprobada. Hubo cero fallos,
cero pendientes ordinarios de laboratorio y cero reinicios de HAOS
por bloqueo. El propietario terminó sin observaciones adicionales.

| Comprobación | Resultado definitivo |
| --- | --- |
| D31-01 · Compatibilidad con modos anteriores | Aprobada |
| D31-02 · Creación y edición de modos apagados | Aprobada |
| D31-03 · Encendido y apagado desde scripts | Aprobada |
| D31-04 · Regla booleana, avisos y retorno al apagado | Aprobada |
| D31-05 · Prioridades y temporizadores | Aprobada |
| D31-05-A · Pausa, tiempo real y caducidad | Aprobada mediante las tres comprobaciones finales |
| D31-06-A · Cancelación de Parpadeo y Pulso | Aprobada |
| D31-06-B · Cancelación según prioridades | Aprobada |
| D31-06-C · Indisponibilidad y recuperación | Aprobada |
| D31-07 · Independencia entre zonas | Aprobada |
| D31-08-A · Interruptores, aliases y liberación | Aprobada |
| D31-08-B · Estabilidad del panel y recargas | Aprobada |
| D31-09 · Persistencia y reversión segura | Aprobada |
| D31-10 · Matter Hub y Alexa reales | Pendiente externo en D.4 |
| Validación visual | Aprobada |

Sobre el mismo SHA quedaron aprobadas **D31-05-A.1** (pausa y
reanudación), **D31-05-A.2** (tiempo real) y **D31-05-A.3** (caducidad
máxima). Son tres variantes de D31-05-A, incluidas en D31-05. El plan
de regresión conserva sus tiempos como referencias del procedimiento.
[Procedimiento D31-05-A](haos-d31-checks.md#d31-05-a--pausa-tiempo-real-y-caducidad).

#### Cierre de incidencias

- **INC-D31-01.** El propietario confirmó el arbitraje. Se conserva la
  prioridad de las solicitudes y el procedimiento actualizado de Diagnóstico.
- **INC-D31-02.** El propietario aprobó la corrección de cancelación de
  animaciones, invalidación de firmas y descarte de estados obsoletos.
- **INC-D31-03.** La selección de modos, los interruptores, las acciones
  nativas y las recargas funcionaron durante la revalidación. El bloqueo
  completo no reapareció y la sesión terminó sin reinicios por este motivo.
  La causa exacta del bloqueo original sigue sin atribución inequívoca.

El resultado corresponde a pruebas con Demo. El informe original y las
incidencias técnicas de `17e73308eb29b61f9bef5d37e55218c78e9ff976`
conservan su estado histórico. Para revertir a D.3 se restaura
conjuntamente el componente y la configuración compatible anterior.
[Incidencias originales](#incidencias-de-la-validación-del-propietario-en-d31) ·
[Reversión segura](haos-d31-checks.md#reversión-segura-a-d3).

### Comprobaciones para D.4

Este inventario incorpora el cierre definitivo de D.4.2 aprobado
por el propietario y conserva los resultados de D.4.1. D.4.3 está
aplazada por disponibilidad de hardware. La etapa no se ha iniciado.
Las etapas posteriores conservan sus autorizaciones independientes.

| Caso | Etapa | Comprobación y estado |
| --- | --- | --- |
| M-10 | D.4.1 | Aprobado en práctica por el propietario en laboratorio. La VM verificó el registro de entidades al deshabilitar, rehabilitar y eliminar el modo. [Política de limpieza](d41-audit.md#política-de-entity-registry-y-m-10). |
| M-15 | D.4.1 | Aprobado por el propietario mediante evidencia de laboratorio. Se comprobaron configuración alterada, grupos y restricciones de los flujos nativos, WebSocket y servicios. |
| Almacenamiento corrupto | D.4.1 | Antecedente de corrupción sintáctica de alpha.2 cerrado por evidencia de cuarentena, restauración y escritura interrumpida sobre copias de laboratorio. Se conserva el antecedente M-19. [Política del Store](d41-audit.md#política-de-recuperación-del-store). |
| D1-05 | D.4.2 | Aprobado físicamente con el fallo registrado mientras la entidad aún mostraba disponibilidad. Conserva la aprobación por inyección. [Registro físico](design/d42-evidence/d1-05-owner-log.txt). |
| M-17 | D.4.2 | Acreditado para las variantes físicas individuales ejecutadas. Siguen abiertas las variantes heredadas sin evidencia y la medición de intervalos. |
| C-12, C-13, C-17, C-18 y C-20 | D.4.2 | Repetición individual acreditada en los escenarios reportados. La fuente numérica inválida no se reprodujo. La retirada definitiva de la ConfigEntry conserva la evidencia de laboratorio. [Detalle](#trazabilidad-física-de-d42). |
| Variantes físicas individuales de A, B y B.1 | D.4.2 | Se acreditan las variantes reportadas. Las demás conservan su alcance documentado. [Detalle](#trazabilidad-física-de-d42). |
| M-06 | D.4.3 | Aplazada por falta de un segundo controlador Zigbee físico. Las dos luces Demo conservan su resultado de laboratorio. [Registro de alpha.2](#pendientes-consolidados-de-alpha2). |
| C-04 y C-08 | D.4.3 | Destinos superpuestos y cambios de membresía con las variantes de grupos y varias luces Zigbee. |
| Grupos Zigbee y hardware histórico de A, B, B.1 y C | D.4.3 | Conserva R-06, variantes de varios controladores, redistribución de destinos y el registro pendiente de firmware. [Antecedentes](#pendientes-consolidados-de-alpha2). |
| D3-10 | D.4.4 | Acreditado físicamente con el script de prueba, permanencia de Cine, repetición y retorno tras aviso. Las ejecuciones de los scripts habituales conservan su alcance histórico. [D44-02 a D44-06](haos-d44-owner-results.md#d44-02--script-nativo-y-exposición). |
| D31-10 | D.4.4 | Acreditados apagado por voz, aviso prioritario, vuelta a Apagada y encendido posterior por voz. [D44-07](haos-d44-owner-results.md#d44-07--apagado-inteligente). |
| Estabilidad prolongada | D.4.5 | Pendientes las 72 horas. La ronda de cambios y recargas con Demo pertenece a D.4.1. |
| Atribución de cambios manuales | D.4.2–D.4.5 | Acreditada en las variantes reportadas para el GLEDOPTO de D.4.2. Contextos ambiguos y otros controladores conservan su estado anterior. |
| Cierre de evidencia | D.4.6 | Consolidar los estados y las limitaciones al concluir las etapas autorizadas. |

## Resultados técnicos de D.4.1

El trabajo conserva D.3.1 como base recuperable. El primer candidato
`51256f5d3ad8d696c85be5972f0da5e6f8863486` corresponde a las pruebas
históricas que siguen. El candidato revisado se registra más abajo.
Las entidades de ambas VMs son Demo.

- **D41-01 y D41-02.** Se cotejaron remoto, artefacto y árbol Git de la
  base. Las regresiones comprueban el cierre del runtime después de un
  fallo de arranque, cancelación de trabajadores, respuesta WebSocket,
  caducidad en recargas y entrega independiente por destino.
- **D41-03.** M-10 conservó la identidad y las personalizaciones al
  deshabilitar y rehabilitar. El modo eliminado perdió la fila activa,
  incluso después de reiniciar Core. El modo nuevo con el mismo nombre
  recibió nuevos IDs de definición y de registro. La misma cadena
  legible `entity_id` volvió a estar disponible para HA. El script
  previo utilizaba la acción nativa con `mode_id`. Esa acción rechazó
  el ID eliminado. Una orden directa al `entity_id` del interruptor
  tiene el comportamiento de Home Assistant si se reutiliza el nombre.
- **D41-04.** M-15 pasó las comprobaciones de destino directo, grupos
  anidados, duplicados, ciclos y cambios de membresía. También se
  comprobó la autorización por servicios y WebSocket, el rechazo de
  nuevas luces inexistentes en el flujo nativo y la conservación de
  selecciones dormidas al rechazar un catálogo alterado.
- **D41-05.** El Store ausente, vacío, con texto inválido o truncado
  arrancó sin solicitudes recuperadas. La prueba de Store real en
  Linux verificó que Core conserva los bytes con sintaxis dañada bajo
  `.corrupt.*`. Un JSON con lista incompatible produjo
  `invalid_storage_format` y la acción quedó bloqueada. En la consola
  de HAOS se confirmaron tres archivos en cuarentena. La lista mixta
  conservó únicamente la escena duradera válida que solicitaba apagado,
  sin destinos ajenos. Al restaurar la copia sana volvieron las dos
  selecciones. La prueba automatizada observa únicamente el envío de
  apagado autorizado y verifica recarga y descarga.
- **D41-06.** La VM independiente arrancó con una configuración nueva,
  verificó el ZIP aprobado y permitió combinar modos, ayudante, aviso
  y script nativo. La ConfigEntry reinstalada recibió un ID nuevo y
  su catálogo quedó vacío.
- **D41-07.** La actualización desde D.3.1 conservó luces, zonas, reglas,
  modos seleccionados, IDs, interruptores, aliases, script, recuperación,
  avisos y preferencias del panel. Una segunda VM creó el catálogo en
  alpha.2 `a14d9afb` y pasó al candidato. Se conservaron la ConfigEntry,
  zona, modo, regla, estado seleccionado, interruptor y script. El
  recorrido volvió a alpha.2 y recuperó el candidato al restaurar las
  dos copias completas, cada una con sus datos y componente compatibles.
  [Registro alpha.2](design/d41-evidence/alpha2-migration.json).
- **D41-08.** La ronda Demo registró 24 selecciones, tres recargas
  durante animación y nueve órdenes en la luz observada. El menor
  intervalo registrado fue 751 ms con 750 ms configurados. El recorrido
  comprobó prioridades, pausa y reanudación, caducidad absoluta,
  recuperación activada y desactivada, verificación configurada y dos
  zonas independientes. La prueba de 72 horas conserva su propia etapa.
- **D41-09.** Se compararon las cinco tarjetas y el editor de Apagada
  en escritorio claro y móvil oscuro. Se verificó el foco de teclado
  y la reversión compatible de D.3 con el mismo perfil de Chromium.
  [Comparación visual y actualización](design/d41-evidence/README.md).
- **D41-10.** Se consolidó el inventario por etapa y se documentaron
  los preparativos de la instalación física.
  [Guía de D.4.2](haos-d42-preparation.md).

### CI del candidato

En Linux pasaron 329 pruebas por cada Core `2026.11.0`, `2026.11.2`
y `2026.11.3`, con 86,75 % de cobertura con ramas. Pasaron
21 pruebas frontend, Ruff, Chromium, Hassfest y HACS/Marketplace.
`browser_update` pasó en el push y en la repetición del PR. El primer
intento del PR falló al cargar un módulo de `frontend_latest` de Home
Assistant durante el tramo histórico. Se conserva el fallo y se repitió
el trabajo con el mismo SHA y las mismas comprobaciones.
[CI del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402127286) ·
[Fallo inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402127286/job/145283006217) ·
[Repetición](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402127286/job/145286243837) ·
[CI del push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402115939) ·
[Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402126913).

En Windows pasaron 284 pruebas del subconjunto local y 21 de Node,
con 79,48 % de cobertura local. Los casos de integración que necesitan
`fcntl` y los tres archivos corruptos que Core renombra con dos
puntos en la fecha se ejecutan en Linux.

[Evidencias D.4.1](design/d41-evidence/README.md) ·
[Aceptación D41-01 a D41-10](haos-d41-checks.md).

### Observaciones de revisión D.4.1

El candidato presentado para revisión fue
`ea39287f7a8f508966c4c48f68470ad6b024684e`. Se registran por separado
su instalación limpia y las pruebas de actualización históricas.

| Observación | Resultado técnico |
| --- | --- |
| OBS-D41-01 · Detección manual | Las seis combinaciones de política y momento de descarga fallaron en la base. Las regresiones confirman que una detección sin admitir no toca el motor, la entrega, los vencimientos ni el Store. El sucesor conserva el cambio permanente admitido antes de parar y descarta el temporal al volver a iniciar. Se verificaron detecciones consecutivas. |
| OBS-D41-02 · Eliminación | En Core 2026.11.3, la ruta normal desde Integraciones registró HTTP 200, retiró la ConfigEntry y el panel, y dejó cero entidades activas del componente. Vista general e Integraciones siguieron accesibles. Con el panel abierto y DELETE por API se reprodujo `_panel_custom` en el frontend nativo. |
| OBS-D41-03 · Instalación directa | Configuración nueva con el ZIP final, una sola ConfigEntry, dos Demo explícitas, cinco secciones, zona, modo Encendida, modo Apagada, regla P40 y aviso P90 de 5 segundos. Sala volvió a apagado al vencer el aviso. Tras reiniciar se conservaron la selección y las definiciones. La reinstalación obtuvo un ID nuevo y catálogo vacío. |
| OBS-D41-04 · Escritura interrumpida | Se interrumpió el reemplazo atómico tras escribir el temporal y se comprobó con Store real que el definitivo conservó los bytes válidos previos. La acción nativa devolvió un error, también al repetir la misma selección con el fallo activo. Se verificaron arranque posterior y éxito tras un reintento explícito. |
| OBS-D41-05 · Trazabilidad | La solicitud archivada contiene diez IDs explícitos. La guía preserva esos IDs y añade dos filas de equivalencia para las comprobaciones transversales de esta revisión. Contiene pasos con dos Demo, colores, prioridades, duración, criterios y limpieza. |

Linux aprobó 339 pruebas en cada Core `2026.11.0`, `2026.11.2` y
`2026.11.3`, con 86,90 % de cobertura con ramas. Ruff, 21 pruebas
frontend, Chromium, `browser_update`, Hassfest y HACS/Marketplace
aprobaron. En Windows pasaron 294 pruebas con 80,42 % de cobertura
de su subconjunto. Se conservan las tres exclusiones por el nombre
de archivo de la cuarentena y la matriz Linux ejecuta la integración
completa.
[CI del candidato revisado](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47445579074) ·
[Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47445578948).

[Registro de instalación y eliminación](design/d41-evidence/candidate-clean-install.json) ·
[Guía del propietario](haos-d41-checks.md) ·
[Inventario físico por etapa](#comprobaciones-para-d4).

## Cierre definitivo del propietario en D.4.1

El 6 de diciembre de 2026 el propietario aprobó
`ea39287f7a8f508966c4c48f68470ad6b024684e` en HAOS VirtualBox con
Core **2026.12.0** y luces Demo. El resultado fue **10/10**, con cinco
casos aprobados en práctica y cinco mediante revisión de evidencias.
La validación visual se aprobó. Quedaron cero fallos y cero casos
ordinarios pendientes.

| Caso | Aprobación del propietario |
| --- | --- |
| D41-01 · Integridad y actualización | En práctica |
| D41-02 · Ciclo de vida y concurrencia | En práctica |
| D41-03 · M-10 y entidades residuales | En práctica |
| D41-04 · M-15 y autorización de destinos | Por evidencia |
| D41-05 · Almacenamiento y escritura interrumpida | Por evidencia |
| D41-06 · Instalación limpia y eliminación | Por evidencia |
| D41-07 · Actualización, persistencia y reversión | Por evidencia |
| D41-08 · Estabilidad y prioridades | En práctica |
| D41-09 · CI y validación visual | En práctica |
| D41-10 · Inventario y preparación física | Por evidencia |

Core 2026.12.0 corresponde a la validación práctica del propietario.
Los resultados automatizados del instalable se obtuvieron en
2026.11.0, 2026.11.2 y 2026.11.3. Las pruebas anteriores de Codex
en VirtualBox se hicieron con Core 2026.11.3. M-10 y M-15 quedan
aprobados en laboratorio, y se cierra el antecedente de almacenamiento
corrupto. Se conserva el historial de `_panel_custom` al eliminar por
API con el panel abierto y del intento inicial de `browser_update`.
Las pruebas físicas Zigbee, la atribución física de cambios manuales,
Matter Hub, Alexa y las 72 horas siguen en el inventario de D.4.2–D.4.6.
[Inventario](#comprobaciones-para-d4) ·
[Incidencias de CI](#ci-del-candidato).

### Reinicio de luces Demo en Core 2026.12.0

El propietario observó que algunas luces Demo regresaban encendidas
y con otros colores al reiniciar. En un clon aislado con el mismo
Core se apagaron algunas luces y se cambiaron los colores de otras.
Con la entrada de Smart LED Manager deshabilitada, el siguiente
arranque devolvió las seis luces a los estados iniciales de Demo.
Las cinco que iniciaron encendidas reportaron brillo 180. Oficina
volvió a RGBW `[255, 0, 0, 255]` y Sala a RGBWW
`[255, 0, 0, 255, 0]`, como establece el código de Demo. Se
clasifica la observación como comportamiento nativo de Demo.
[Código de Demo en Core 2026.12.0](https://github.com/home-assistant/core/blob/2026.12.0/homeassistant/components/demo/light.py#L28-L126).

En un reinicio separado, con Smart LED Manager habilitado, Oficina
recuperó el modo persistente Apagada y Sala recuperó el modo azul
`[0, 40, 255]` con brillo 102. Diagnóstico informó los dos
ganadores esperados. Al volver a Sin modo se retiraron ambos
ganadores y las luces conservaron el estado reportado en ese momento.
Apagada solicita apagar mientras gana. Sin modo libera la selección
y deja al motor evaluar las demás solicitudes.
[Registro de los reinicios y del estado de las seis luces](design/d41-evidence/demo-restart-d41.json).

## Validación física individual D.4.2

El propietario autorizó la validación individual con el SHA funcional
`ea39287f7a8f508966c4c48f68470ad6b024684e`. Utilizó el ZIP de
D.4.1 para actualizar directamente desde alpha.2 y ejecutó los doce
casos en Raspberry Pi 5 con Core 2026.12.0, Supervisor 2026.12.0,
HAOS 18.5, ZHA, Sonoff MG24 Plus y un GLEDOPTO GL-C-007P con
una tira física RGB. Once casos se aprobaron físicamente en el
alcance ejecutado y D42-11 se aprobó parcialmente. Cero casos
fallidos y cero defectos nuevos confirmados. El candidato conserva el
árbol `b08444002901c99b6df291627f42675ba8b7fa19`.

En D42-11 se reprodujo y acreditó físicamente D1-05. ZHA conservó
disponibilidad aparente durante el fallo de envío. La tira recuperó
Apagada o Cine tras el retorno de alimentación en las variantes
reportadas. La entidad nunca pasó a `unavailable`; quedan abiertas
la recuperación por transición de disponibilidad, la comparación
con resincronización deshabilitada y la pausa en indisponibilidad real.
La política sin pausa se observó con disponibilidad aparente. La
verificación adicional de estados estaba deshabilitada durante D42-11.

La observación de recarga en D42-07 (INC-D42-01) se cerró como no
reproducida tras D42-07-A. La cancelación anticipada de D42-08 se
acreditó al repetir con el identificador de la solicitud activa.
D42-10 se completó al aclarar la ruta de Control manual y comprobar
la persistencia en D42-12. El propietario aprobó definitivamente
el recorrido y la consolidación de `a5ca9bf`, y confirmó las siete
comprobaciones de restauración de su instalación física.
[Confirmaciones de restauración](haos-d42-owner-results.md#restauración-confirmada-por-el-propietario).

La validación Demo de D.4.1 usó Core 2026.12.0. La matriz técnica de
D.4.1 y del commit de preparación `185932b8191bbaa6125b8f2bc74d017316065574`
cubrió Core 2026.11.0, 2026.11.2 y 2026.11.3. Los resultados físicos
de esta sección corresponden al reporte del propietario, no a esa CI.

[Preparación y reversión](haos-d42-preparation.md) ·
[Recorrido físico](haos-d42-checks.md) ·
[Ficha del propietario](haos-d42-owner-results.md) ·
[Índice de evidencia D.4.2](design/d42-evidence/README.md).

### Trazabilidad física de D.4.2

Esta tabla conserva el estado anterior y registra la evidencia aportada
por el propietario. La ejecución con una tira acredita las variantes
descritas en el resultado.

| Identificador histórico | Caso D42 | Variante concreta | Evidencia requerida | Estado anterior | Resultado D.4.2 | Limitaciones |
| --- | --- | --- | --- | --- | --- | --- |
| F-06 / M-17 | D42-08 | Parpadeo, pulsación, cambio de periodo, salida a fijo/apagado, aviso, cancelación y recarga | Observación física, ganador, fin de la animación y órdenes con hora si se pueden medir | F-06 aprobado en su escenario histórico. M-17 parcial | Acreditadas las variantes físicas individuales de D42-08, incluida cancelación con el ID activo | Medición de intervalos, variantes heredadas sin evidencia y varios destinos siguen abiertos |
| F-08 | D42-05 | Azul/verde/rojo, interpolación, dato inválido y regreso a un valor válido | Lectura de origen, ganador y color visto en la tira | Aprobada con su revisión histórica | Colores e interpolación acreditados. Sensor físico comprobado | Dato inválido y retorno desde ese estado no reproducidos |
| F-10 | D42-10 | Control nativo con política de acción manual explícita y reafirmación | Solicitudes manuales, reportes y estado físico | Aprobada con su revisión histórica | Acreditado el comportamiento local con `service_only` y control explícito | Atribución optativa comprobada para este controlador. Se conservan las variantes históricas no observadas |
| R-01, R-02 y R-02-C | D42-11 | Fallo con disponibilidad aparente, recuperación vigente, aviso vencido o cancelado | Hora de corte y de cada orden, estado ZHA, error y ganador | Aprobadas en escenarios de alpha.1 | Acreditados el fallo con disponibilidad aparente, la recuperación del ganador y el descarte de un aviso vencido | Retorno desde `unavailable` y cancelación durante indisponibilidad conservan la evidencia anterior |
| R-03 y R-04 | D42-08, D42-12 | Reinicio con intención persistente, recarga y animación anterior | Ganadores y tareas antes y después, observación de la tira | Reinicio y recarga físicos en su alcance histórico. Eliminación en laboratorio alpha.2 | Acreditadas recarga, persistencia tras reiniciar Core y cancelación de animaciones en una tira | Eliminación de la ConfigEntry conserva la evidencia de laboratorio |
| A-01 | D42-01 | Conservación de configuración existente al instalar el SHA aprobado | Conjunto de IDs, reglas, modos y diagnóstico antes y después | Migración desde alpha.2 aprobada en VirtualBox | Actualización física directa alpha.2 → alpha.3. Modos, reglas, interruptores y scripts conservados | SHA anterior no informado. La comparación exhaustiva de IDs y la transición concreta a A conservan la evidencia anterior |
| A-02, A-03 y A-04 | D42-01, D42-04 | Dispositivo de zona y selector, identidad al renombrar | Entidades antes y después y ejecución del script guardado | Aprobadas en VirtualBox | Acreditados selector, identidad de zona y script tras renombrar | Asignación de áreas y migración de todos los IDs conservan su evidencia anterior |
| A-05 | D42-04 | Interruptor opcional refleja la selección del modo Apagado | Estado del interruptor y tira apagada | Aprobada en VirtualBox | Acreditado el interruptor local con la selección Apagada | D44-08 acredita la variante con voz en el alcance reportado |
| A-06 | — | Eliminación selectiva de registros y dispositivos | Inventario antes y después en instancia aislada | Aprobada en VirtualBox | Evidencia de laboratorio conservada | Fuera del recorrido físico ordinario |
| A-07 y A-08 | D42-07, D42-12 | Persistencia de una zona, modos y prioridades | Coincidencia antes y después de reiniciar, secuencia física de ganadores | Aprobadas en VirtualBox | Acreditadas prioridades de una luz y persistencia tras recarga y reinicio de Core | Independencia con dos dispositivos en D.4.3 |
| B-02 | D42-06 | Editar una regla de estado activa y aplicar la definición nueva | Mismo ID, revisión confirmada y respuesta física | Aprobada en VirtualBox. Repetición física pendiente | Edición de una regla bajo máscara acreditada en D42-06 | Edición sin máscara y comprobaciones de campos e ID no desglosadas conservan su evidencia anterior |
| B-04 | D42-05 | Crear, editar y quitar puntos, validando duplicados y mínimo de puntos | Borrador y validación visible, configuración y tira tras guardar un cambio válido | Aprobada en VirtualBox. Repetición física pendiente | Validación, edición, rangos y puntos comprobados en D42-05 | Variantes específicas de validación sin detalle conservan su evidencia anterior |
| B-07 y B-08 | D42-06, D42-12 | Regla enmascarada editada o deshabilitada, recarga y retirada de su intención | Ganador, destinatario resuelto, estado habilitado y tira al liberar Cine | Aprobadas en VirtualBox. Repetición física pendiente | Acreditadas edición y deshabilitación bajo máscara y reevaluación tras recarga | Cambio entre dos luces físicas queda para D.4.3 |
| B-09 y B-10 | D42-05, D42-12 | Revaluación de reglas y ausencia de intentos anteriores tras guardar y recargar | Actividad, reglas recuperadas y tira. Una carrera requiere sus propias marcas de tiempo | Aprobadas en VirtualBox | Reevaluación ordinaria tras recarga y ausencia de trabajo obsoleto observable | La carrera de la tarea diferida conserva su prueba de laboratorio |
| B1-05, B1-06 y B1-07 | D42-05 | Simulación, descarte del borrador y guardado confirmado | Comparación de borrador y definición guardada, ausencia de llamadas desde el simulador y respuesta real tras cambiar el ayudante | Aprobadas en VirtualBox, repetición física pendiente | Simulación, descarte y validación del formulario comprobados. Respuesta física observada con ayudante y sensor | El simulador acredita comportamiento de interfaz. No se midieron llamadas |
| B1-10 | D42-05, D42-07, D42-11 | Editar la misma regla en opciones nativas y repetir prioridades y recuperación | ID y puntos conservados, estado físico y diagnóstico posterior | Aprobada en VirtualBox, repetición física pendiente | Acreditadas prioridades y recuperación individual en las variantes ejecutadas | La edición desde opciones nativas y comparación de IDs y puntos, sin detalle, conservan su evidencia anterior |
| C-12 | D42-05 | Cuatro operadores y fronteras exactas con fijo, puntos y rangos | Tabla de valores, estado activo y color visto, unidad de origen | Evidencia de VirtualBox. Repetición Zigbee pendiente | Acreditados cuatro operadores, fronteras, rangos e interpolación reportados | Configuraciones por operador no desglosadas y calibraciones en otras unidades conservan su alcance anterior |
| C-13 | D42-05 | Oscilación en la banda, recuperación de un dato inválido y conservación del umbral | Límites, estado de la fuente, ganador y estado físico | Evidencia de VirtualBox. Repetición Zigbee pendiente | Acreditada histéresis de los cuatro operadores | Fuente inválida no reproducida. `unknown`, `unavailable`, NaN y valores no numéricos conservan evidencia de laboratorio y automatizada |
| C-14 y C-17 | D42-06 | Botón o cambio de estado, renovación por el mismo evento durante enmascaramiento | Solo un ID, caducidad actualizada y ausencia de reaparición física | C-14 cubierto en laboratorio. Repetición física de C-17 pendiente | Acreditados botón, sensor de ventana, renovación por botón y caducidad sin reaparición | Otras combinaciones de disparador, renovación y máscara sin detalle conservan su alcance anterior |
| C-18 | D42-06 | Editar color, prioridad y representación del destino mientras hay enmascaramiento, luego deshabilitar | Revisión guardada, destino único y color actual al liberar la superior | Evidencia de VirtualBox. Repetición Zigbee pendiente | Acreditadas edición y deshabilitación bajo máscara en una tira | Campos y representaciones concretos no desglosados. Reasignación entre luces físicas en D.4.3 |
| C-20 | D42-08, D42-12 | Recarga, reinicio y trabajo anterior detenido; panel, prioridad y recuperación vigentes | Elección del modo, temporizadores, actividad y estado físico | Evidencia de VirtualBox y D.4.1 | Acreditados recarga, reinicio de Core, retorno del modo y ausencia observable de trabajo obsoleto | La eliminación y reinstalación definitivas conservan la evidencia aislada de D.4.1 |
| D1-03, D1-04 y D1-04-A/B | D42-11 | Reconexión con ajuste activo/inactivo, último modo, descarte de aviso vencido | Cambio de disponibilidad, órdenes y luz al recuperar | Aprobadas en VirtualBox | Acreditados el retorno de Apagada y Cine y el descarte del aviso vencido tras fallo y retorno de alimentación | La transición de disponibilidad y la comparación con recuperación deshabilitada no se reprodujeron |
| D1-05 | D42-11 | Fallo real al despachar mientras ZHA aún muestra disponible | Estado `on` o `off` al enviar más error real con hora, ganador, reintentos y respuesta física | Aprobada por inyección automatizada. No reproducible en VirtualBox | Aprobada físicamente. Fallo real registrado a las 14:19:30 con disponibilidad aparente | [Registro del propietario](design/d42-evidence/d1-05-owner-log.txt). Reintentos posteriores y tiempo de estabilización no informados |
| D1-06, D1-07 y D1-08 | D42-03, D42-08, D42-11 | Perfil acotado, reporte comparable, transición y cancelación | Perfil efectivo, llamadas, resultados de verificación y estado visible | Aprobadas en VirtualBox | Acreditados el fin de reintentos y órdenes pendientes, la transición y la cancelación física | Cantidad de reintentos no informada. Verificación adicional deshabilitada durante D42-11 |
| D1-10 y D2-10 | D42-12 | Recuperación del perfil, modos/reglas tras recarga o reinicio y descarte de avisos | Preferencias, diagnósticos y estado físico antes y después | Aprobadas en VirtualBox | Acreditadas persistencia de configuración, recuperación tras recarga o reinicio y ausencia de avisos obsoletos | Ciclos de actualización y reversión históricos conservan su evidencia anterior |
| D2-01–D2-04 y D2-06 | D42-09, D42-11 | Tiempo real, pausa, interrupciones, caducidad y pausa por indisponibilidad | Cronología, saldo lógico, estado ZHA y respuesta física | Aprobadas en VirtualBox | Acreditadas temporización, pausa por prioridad, interrupciones y caducidad. Resultado sin pausa con disponibilidad aparente | La pausa durante `unavailable` no se reprodujo. La variante concurrente de dos luces sigue pendiente |
| D2-07–D2-09 | D42-06, D42-09, D42-12 | Repetición/cancelación de avisos o eventos y recarga compatible | ID, saldo, plazo original y ganador | Aprobadas en VirtualBox | Acreditadas renovación, cancelación y conservación de temporización en recarga compatible | Membresía, concurrencia y ediciones no descritas conservan su alcance anterior |
| D3-01, D3-02, D3-04 y D3-05 | D42-04 | Selección local y script nativo que conserva identidad y modo | Trazas del script, selector y tira | Aprobadas en VirtualBox | Acreditados selector local, script nativo, identidad y script al renombrar la zona | Otras zonas, errores de IDs eliminados y voz conservan sus evidencias propias |
| D3-06 y D3-09 | D42-07, D42-09, D42-11, D42-12 | Retorno del modo, pausa y recarga compatible sin repetir el script | Ganador, temporizadores y trazas cuando se use el script | Aprobadas en VirtualBox | Acreditados retorno del modo, pausa y recarga compatible en las variantes reportadas | Traza del script para cada combinación, aliases, reversión y otras entidades conservan su alcance anterior |
| D31-03–D31-06 y D31-05-A | D42-04, D42-07–D42-09, D42-11 | Apagada, aviso que puede encender, temporización y recuperación vigente | Estado `off`, órdenes, plazos y observación de la tira | Aprobadas en VirtualBox | Acreditados Apagada, aviso que puede encender y retorno de la intención vigente | Permiso explícito denegado y combinaciones no reportadas conservan evidencia anterior |
| D31-08 y D31-09 | D42-04, D42-12 | Selección de Apagada, persistencia y liberación | Estado de luz y selección tras liberar o reiniciar | Aprobadas en VirtualBox. Identidad y residuos cubiertos en laboratorio D.4.1 | Acreditadas selección de Apagada, persistencia tras reiniciar y liberación por Sin modo | Reversión y eliminación conservan la evidencia anterior |
| M-10, M-15 y almacenamiento corrupto | — | Registro de entidades, autorización bajo inyección y Store | [Evidencia D.4.1](design/d41-evidence/README.md) | Aprobados o cerrados por el propietario en su alcance de laboratorio | Evidencia de laboratorio conservada | Fuera de operaciones destructivas en producción |
| M-06, F-02, C-04, C-08 y grupos Zigbee | D.4.3 | Independencia, superposición y cambios de membresía con destinos físicos distintos | Dos controladores, órdenes y observación de ambas tiras | Pendientes físicas en el inventario | Aplazada por disponibilidad de hardware | Una sola tira en D.4.2 |
| D3-10 y D31-10 | D.4.4 | Voz, scripts y exposición por Matter Hub/Alexa | Trazas reportadas y observación física | Pendientes externas para alpha.3 | Acreditadas las variantes ejecutadas en D.4.4 | El reporte conserva el alcance de una sola tira y del puente probado |
| Estabilidad prolongada | D.4.5 | Ejecución física de 72 horas | Registro continuo y eventos físicos | Pendiente | Pendiente en D.4.5 | El recorrido corto de D.4.2 no acredita 72 horas |

### Propuesta para variantes físicas pendientes

La siguiente distribución queda pendiente de aprobación. Completar
las comprobaciones de una sola tira no exige incorporarlas a D.4.3.

| Pendiente | Propuesta de continuidad |
| --- | --- |
| Transición natural a `unavailable`, retorno de disponibilidad, recuperación deshabilitada y comparación de pausa | Repetición breve de D42-11 si aparece una transición natural en una sesión autorizada. El propietario podría incluir una observación pasiva durante D.4.5 si aprueba ese alcance. Conservar los parámetros de ZHA |
| Fuente numérica inválida y reevaluación al recuperar el dato | Complemento individual de D42-05 si una fuente física pierde naturalmente su dato. Mantener la evidencia de laboratorio para las entradas inválidas controladas |
| Medición de intervalos y deduplicación | Medir invocaciones con marcas de tiempo de Home Assistant en un complemento acotado de D42-02/D42-08. La medición del tráfico o tiempos físicos Zigbee exigiría evidencia distinta y aprobación si requiere instrumental |
| Verificación adicional de estados y atribución con reportes ambiguos | Complemento individual con una luz que reporte estados comparables. Registrar por separado verificación de estado, fallo de envío y observación física. Mantener las políticas automáticas como optativas |
| M-06, grupos y demás variantes con varios destinos | D.4.3 tras autorización expresa, con dos controladores Zigbee |
| Estabilización prolongada y consolidación | Recorrido de 72 horas en D.4.5 y consolidación de alpha.3 en D.4.6, cada etapa con su autorización. D.4.4 registra por separado la voz ya comprobada |

### Reanudación de D.4.3

**Aplazada por disponibilidad de hardware. No iniciada.** El
propietario dispone de un único controlador Zigbee. Cuando cuente
con un segundo controlador y autorice la etapa, registra modelo,
firmware, entidad y capacidades de cada luz. Prepara un respaldo y
verifica primero ambos destinos desde Home Assistant y ZHA. Autoriza
solo las dos luces del recorrido, una por zona al comenzar, y registra
los ajustes de recuperación y de intervalo de órdenes.

| Recorrido que debe retomarse | Evidencia que debe quedar |
| --- | --- |
| M-06, zonas y prioridades por luz | Comprobar dos ganadores efectivos, uno por destino, y que cambiar un modo o prioridad en una zona deja intacta la intención de la otra |
| F-02, C-04 y C-08 | Probar destinos superpuestos, grupos y cambios de membresía. Registrar el destinatario resuelto y el comportamiento de cada tira antes y después de cada cambio |
| Avisos simultáneos y recuperación | Registrar la temporización por luz, la convergencia al ganador y la recuperación de un controlador sin órdenes ni cambios inesperados en el otro |
| Animaciones y protección de red | Registrar cancelación y sustitución por destino, los intervalos de órdenes de cada luz y las diferencias entre invocaciones de Home Assistant y comportamiento físico |

El inventario histórico de A, B, B.1 y C, incluidos R-06 y M-06, conserva
su alcance previo. Los resultados con luces Demo permiten preparar
el recorrido y mantienen su clasificación de laboratorio.
[Trazabilidad individual y de varios destinos](#trazabilidad-física-de-d42).

## Preparación de la validación física D.4.4

El propietario autorizó preparar la validación de Matter Hub y Alexa
en su Raspberry Pi con una sola tira RGB y el candidato
`ea39287f7a8f508966c4c48f68470ad6b024684e`. La guía quedó publicada
en `c000e41a0e4eeb391484b42ea573d8e3aefabc0a`.
[Preparación](haos-d44-preparation.md) · [Guía y criterios](haos-d44-checks.md).

## Resultados físicos de D.4.4

El propietario reportó **10 casos físicamente aprobados en el alcance
ejecutado, 69 de 69 comprobaciones correctas y 10 de 10 confirmaciones
de restauración**. Cero casos fallidos y cero defectos nuevos
confirmados. Usó el mismo entorno Zigbee de D.4.2, Core 2026.12.0,
Matter Hub de RiDDiX 2.1.0 como aplicación HAOS y un Echo Show 8 de
segunda generación. Abel aprobó definitivamente D.4.4, la
consolidación de `861a3dc` y el candidato vigente.

| Antecedente | Evidencia acreditada por el propietario |
| --- | --- |
| Alpha.2 con Matter Hub `2.0.60` | D44-08 y D44-09 acreditan en alpha.3 la activación y desactivación por voz de Lectura, sincronización hacia Alexa, selección durante un aviso, identidad y nombre. En 2.1.0 se reconoció el alias `Luz para leer prueba`. Las variantes históricas de otros dispositivos conservan su estado |
| D3-10 | D44-02 a D44-06 acreditan el script de prueba expuesto por etiqueta, activación por voz, retorno del script y de su representación a apagado, permanencia de Cine y retorno tras avisos sin repetir el script. Se conserva el recuento por orden reportado y la diferencia acumulada de D44-05 |
| D31-10 | D44-07 acredita Apagada por voz con el GLEDOPTO alimentado, aviso que enciende y retorna a Apagada, y encendido posterior por voz. D44-08 acredita el interruptor seleccionado del modo Apagada y su estado durante el aviso |
| Ciclo de vida de D.4.2 | D44-10 acredita recarga, reinicio de Core, respuesta desde Alexa, identidad conservada, emparejamiento intacto y restauración habitual. Las variantes físicas de D.4.2 no ejecutadas en su momento conservan su clasificación |

Los scripts habituales «a dormir», «modo pasión» y «luz ambiente»
mantienen su alcance histórico. D.4.4 aporta observación física y
resultados reportados de Alexa, HA, Diagnóstico y trazas. Quedan
fuera de esa evidencia una cronología exhaustiva, medición de tráfico
Zigbee y atribución del reconocimiento de aliases a una opción del
puente. D.4.3 sigue aplazada.

Abel aprobó el diseño de las cuatro mejoras de usabilidad de D.4.4.1
y su plan de 25 casos. Todos están pendientes. D.4.5 espera un
candidato actualizado aprobado y autorización para iniciar las 72 horas.
El seguimiento de `browser_update` conserva por separado las
importaciones nativas fallidas, el tiempo de arranque de Chromium
agotado y las ejecuciones satisfactorias documentadas.
[Inventario y resultados](haos-d44-owner-results.md) ·
[Evidencias y seguimiento de CI](design/d44-evidence/README.md) ·
[Diseño y plan de 25 casos de D.4.4.1](design/d441-usability/README.md).

## Plan aprobado de D.4.4.1

| Alcance | Casos | Estado |
| --- | --- | --- |
| Liberar control manual | D441-01 a D441-05 | Pendientes |
| Brillo y unidades | D441-06 a D441-12 | Pendientes |
| Selectores nativos | D441-13 a D441-16 | Pendientes |
| Eliminar modos | D441-17 a D441-21 | Pendientes |
| Regresión, accesibilidad, ciclo de vida y voz | D441-22 a D441-25 | Pendientes |

La investigación D.4.4.1-A quedó aprobada dentro del alcance ejecutado.
UX-03 registró 28 de 28 actualizaciones con recarga normal en Core
2026.11.0, 2026.11.2 y 2026.11.3 en contenedores oficiales y en Core
2026.12.0 en HAOS VirtualBox. Queda por comprobar el comportamiento de la
instalación del propietario. D441-21 conserva el criterio de foco tras
eliminar un modo. Se mantienen los pendientes físicos históricos.

D.4.4.1-C sigue pendiente, con 0 de 25 casos integrales ejecutados.
Los resultados de las
sondas en proceso, Demo, contenedores, HAOS VirtualBox y maqueta tienen
su propio alcance. D.4.4.1-A no añade comprobaciones físicas.
[Cierre y evidencias de A](design/d441-usability/research/closure.md) ·
[Plan de aceptación](design/d441-usability/acceptance-criteria.md) ·
[Referencia y nota de foco](design/README.md#registro-documental-de-d441).

### Comprobaciones parciales de D.4.4.1-B.1

La autorización posterior cubre únicamente el brillo porcentual y las
unidades del panel. El seguimiento de B.1 registra pruebas automatizadas
y de laboratorio, con el entorno y alcance de cada evidencia. Los 25
casos integrales siguen pendientes y se mantienen los resultados y
pendientes físicos históricos. D441-09 conserva su alcance en B.2.
[Registro parcial de B.1](design/d441-usability/b1-evidence/acceptance-results.md).

El 10 de diciembre de 2026 Abel aprobó B1-01 a B1-10 y la revisión
visual sobre `a19c02e` en HAOS, Core 2026.12.2, Raspberry Pi 5
y una tira real. El propietario corrigió la mención inicial de
VirtualBox. Se contabiliza una única ejecución física, con 10 de
10 aprobadas y cero defectos nuevos reportados. Los 25 casos
integrales conservan su estado. [Registro físico](design/d441-usability/b1-evidence/owner-results.md).

### Comprobaciones parciales de D.4.4.1-B.2

El 11 de diciembre de 2026 Abel aprobó B2-01 a B2-12 en HAOS
VirtualBox y Core 2026.12.2, sobre `a9d9b3e`. Aprobó las dos
comprobaciones que completan B2-10 y la validación visual. Reportó
cero fallos y cero pendientes del recorrido. La prueba física de B.2
queda reservada para C. Se mantienen los 25 casos integrales
pendientes y los pendientes físicos históricos.
[Registro del propietario](design/d441-usability/b2-evidence/owner-results.md) ·
[Regresiones y CI](design/d441-usability/b2-evidence/acceptance-results.md).

### Comprobaciones parciales de D.4.4.1-B.3

Las pruebas de liberación manual y Diagnóstico sobre Core y Demo se
documentan con su alcance técnico. Los resultados de laboratorio se
mantienen separados de D.4.4.1-C y de los pendientes físicos históricos.
[Registro parcial](design/d441-usability/b3-evidence/acceptance-results.md).

El 11 de diciembre de 2026 Abel aprobó los diez casos funcionales,
incluido el reinicio completo, en HAOS VirtualBox Core 2026.12.2
sobre `482bd52`. Aprobó la revisión visual en PC y aceptó
temporalmente OBS-NAV-01 en móvil. C conserva 0 de 25 casos
integrales y se mantienen los pendientes físicos históricos.
[Validación del propietario](design/d441-usability/b3-evidence/owner-results.md).

### Comprobaciones parciales de D.4.4.1-B.4

El 11 de diciembre de 2026 Abel aprobó B4-01 a B4-12 y la revisión visual
en HAOS VirtualBox, Core 2026.12.2, sobre `cd11efd`. B4-07 se clasificó
como comportamiento esperado cuando al vencer el aviso queda la luz sin
otra intención ganadora. Una selección posterior de prioridad 20 cambió
la luz según el propietario. C conserva sus 25 casos integrales pendientes.
D.4.5 y D.4.6 mantienen su autorización independiente.
[Validación del propietario](design/d441-usability/b4-evidence/owner-results.md).

### Comprobaciones parciales de D.4.4.1-B.5

El 11 de diciembre de 2026 Abel aprobó B5-01 a B5-12, la validación
visual, Chrome móvil, Companion App y los selectores con recarga
normal F5 en Core 2026.12.2 sobre `dab1c5e`. B5-07 confirmó que el
borrador en memoria seguía intacto al regresar tras una salida que
el navegador no pudo cancelar. OBS-NAV-01 queda cerrada.

B acumula 56 de 56 resultados aprobados en sus cinco candidatos.
Las comprobaciones integrales de C permanecen en 0 de 25 y se
conservan los pendientes físicos históricos.
[Validación B.5](design/d441-usability/b5-evidence/owner-results.md) ·
[Consolidación de B](design/d441-usability/b-closure.md).

### Inicio autorizado de D.4.4.1-C

El 12 de diciembre de 2026 Abel cerró la intervención independiente
de CI, aceptó sus riesgos residuales y autorizó la validación integral
sobre `dab1c5e`. C parte de 0 de 25 casos. Los resultados de B y
las comprobaciones físicas anteriores conservan su alcance y su SHA.
[Aprobación de CI](design/d441-usability/ci-evidence/owner-approval.md) ·
[Plan original](design/d441-usability/acceptance-criteria.md).

C registra evidencia en los 25 casos, con 4 completamente
acreditados en el alcance exigido y 21 parciales. La suite y el
laboratorio con Demo se registran por separado. Las variantes
físicas quedan pendientes de Abel. Los resultados físicos previos,
D42-11 y el aplazamiento de D.4.3 mantienen su alcance.
[Matriz A/L/F](design/d441-usability/c-evidence/acceptance-matrix.md) ·
[Recorrido físico F1–F4](design/d441-usability/c-evidence/owner-physical-checks.md).

### Consolidación física F1–F4 de D.4.4.1-C

Abel confirmó sobre `dab1c5e` las 32/32 comprobaciones obligatorias,
31 distintas y F4-01 reutilizada, además de 36/36 comprobaciones de
restauración y 12 órdenes de voz. La condición natural F4-06 no se
reprodujo. No hubo medición de paquetes Zigbee. Se registra OBS-D441-C-01
con la conservación física del brillo aprobada. Tras C.1 constan
15/25 casos integrales completos, diez parciales y 12/12 variantes
físicas agrupadas en el alcance aceptado. D42-11 y el aplazamiento de
D.4.3 conservan su clasificación.
[Resultados y conciliaciones](design/d441-usability/c-evidence/owner-physical-results.md) ·
[Matriz A/L/F](design/d441-usability/c-evidence/acceptance-matrix.md).

### Laboratorio C.2 y decisión pendiente para C.3

Se confirmó D441-21/L03 en HAOS VirtualBox. El panel mostró una baja confirmada mientras Core registraba un fallo al escribir la ConfigEntry. C.3 permanece detenido; C mantiene 15/25 casos completos, nueve parciales y uno fallido. Los resultados físicos de C.1 siguen atribuidos a `dab1c5e`.
[Informe independiente de laboratorio](design/d441-usability/c-evidence/laboratory-c2.md).

### Cierre definitivo de D.4.4.1 y preparación de D.4.5

El 15 de diciembre de 2026 Abel aprobó las diez comprobaciones físicas
VF-01 a VF-10 de R.2/C.3 sobre `2a530a0`, Core 2026.12.2, con cero
fallos y cero observaciones nuevas. VF-05 confirmó el cambio de color
con raw 77 antes y después. Abel confirmó la restauración de su entorno
y cerró OBS-D441-C-01, D.4.4.1-C y D.4.4.1. Los 25 casos y las 78
variantes acreditadas conservan sus SHA y entornos. F1–F4 se conservan
sobre `dab1c5e`. D42-11 sigue parcial y F4-06 queda no reproducida.
El alcance de red conserva la limitación de observación sin medición
de paquetes Zigbee. D.4.3 sigue aplazada.
[Aprobación de Abel](design/d441-usability/c-evidence/c3/aprobacion-propietario.md).

D.4.5 está autorizada con el candidato congelado.
[Protocolo de 72 horas](haos-d45-protocolo.md) · [Plantilla](haos-d45-resultados-plantilla.md).

### Observación y corrección focalizada de D.4.5

Inicio confirmado el 15 de diciembre de 2026 a las 14:20 (America/Tijuana).
El 21 de diciembre de 2026 a las 13:33, tras 143 h 13 min, Abel informó
uso activo aparentemente correcto de la integración y una limitación de
usabilidad: bajo la política `respect`, un cambio manual detectado
con prioridad 60 seguía imponiéndose tras solicitar un modo de menor
prioridad por Alexa. La duración comunicada no acredita el conjunto de
criterios de D.4.5. El candidato de ese recorrido sigue siendo
`2a530a0814b6e6efb33f54078d75a0d322bd133c`.

D.4.5-R.1 implementó una preferencia voluntaria para liberar el
control manual detectado de las luces del modo solicitado. Abel confirmó
las cuatro comprobaciones físicas (4/4) sobre `ff5408c`, el funcionamiento
habitual, inventario sin cambios, conservación de configuración y
restauración. D.4.5 y D.4.5-R.1 quedan cerradas. Las 143 h 13 min pertenecen
al candidato original, y los hitos no documentados conservan esa condición.
D.4.3 permanece aplazada, D42-11 parcial y F4-06 no reproducida.
[Guía y matriz MR](haos-d45-mr-checks.md).
[Consolidación D.4.6](haos-d46-consolidacion.md).
