# Validación física Matter Hub y Alexa D44-01 a D44-10

El propietario completó este recorrido con una sola tira autorizada.
Esta guía conserva el procedimiento preparado como referencia.
Anota lo que sucede en cada eslabón: Alexa
envía la orden por Matter Hub, Home Assistant ejecuta el script o cambia
el interruptor, Smart LED Manager resuelve el ganador y ZHA comunica con
el GLEDOPTO. Un script finalizado, un modo seleccionado, un ganador por
luz y el color visible son observaciones distintas.
[Preparación y exposición](haos-d44-preparation.md) ·
[Resultados del propietario por caso](haos-d44-owner-results.md#fichas-por-caso).

## D44-01 · Inventario y preparación

1. Completa el [inventario](haos-d44-owner-results.md#inventario-del-propietario).
   Confirma que el candidato ya instalado corresponde a `ea39287`.
   Comprueba el respaldo y registra filtros, etiquetas, lista de
   dispositivos y nombre efectivo en Alexa antes de cualquier cambio.
2. En **Smart LED Manager → Luces administradas**, confirma la luz
   autorizada. En **Zonas**, identifica su zona y selección actual.
   Usa esa zona como zona de prueba si ya contiene solo la tira
   confirmada. Si hace falta una zona nueva y la prueba puede hacerse
   sin afectar la habitual, usa **Crear zona** y denomínala «Prueba
   física D44». Si se requiere mover la luz o tocar destinos existentes,
   revisa el cambio y su reversión con el propietario antes de hacerlo.
3. Verifica el controlador desde **Herramientas para desarrolladores →
   Estados** con la entidad real y observa la tira. Comprueba el puente
   y Alexa mediante la [línea base](haos-d44-preparation.md#respaldo-y-línea-base).
   Abre **Smart LED Manager → Configuración → Diagnóstico** y pulsa
   **Actualizar**. Anota ganador, selección, política manual habitual e
   intervalo mínimo. Preserva `service_only` y el ajuste de 0,75 s si
   siguen vigentes.

**Aprueba** el inventario cuando se confirme un único destino, exista
una reversión viable y se registre el estado del puente previo a los
cambios. Si la comprobación activa habitual implicaría equipos ajenos,
registra esa limitación y deja la prueba activa para D44-03.

## D44-02 · Script nativo y exposición

1. En **Smart LED Manager → Modos de iluminación → Crear modo**,
   crea **Cine D44**. Selecciona la zona comprobada. En **Iluminación**
   elige **Encendida**, morado `#8000FF`, brillo 35 % y efecto **Fija**.
   En **Opciones avanzadas**, selecciona únicamente la tira, usa P60
   y transición 0 s si está disponible. En **Control desde Home Assistant**
   deja desmarcado **Crear interruptor del modo**. Pulsa **Guardar** y
   espera la confirmación.
2. En **Ajustes → Automatizaciones y escenas → Scripts**, crea un
   script nuevo. Dale un nombre de voz distinto, por ejemplo **Cine
   tira prueba** si la app y las rutinas no lo usan. En **Secuencia →
   Añadir acción**, busca **Smart LED Manager → Activar modo de
   iluminación**. En el selector **Modo de iluminación**, elige
   **Cine D44 — nombre de tu zona**. Añade la acción una sola vez.
   Si Cine D44 no aparece después de guardarlo, recarga la página
   del editor y vuelve a abrir el selector. La acción guarda el ID
   del modo con `smart_led_manager.activate_mode`.
3. Si quieres un recuento además de las trazas, en **Ajustes →
   Dispositivos y servicios → Ayudantes → Crear ayudante**, crea un
   **Contador** para Cine D44 con valor inicial 0 y paso 1. En el
   script, después de la acción de SLM, añade una única acción de
   incremento del contador (`counter.increment`). Así el contador
   corroborará la traza cuya acción de activación terminó y llegó al
   incremento. Guarda el script sin añadir retardos, repeticiones,
   acciones sobre otros equipos ni automatizaciones. No expongas el
   contador. [Editor de scripts de Home Assistant](https://www.home-assistant.io/docs/script/) ·
   [Ayudante Contador](https://www.home-assistant.io/integrations/counter/).
4. Antes de exponerlo, usa **Ejecutar script** desde el menú del editor.
   Abre **Trazas** desde el script o la lista y anota la ejecución local.
   Confirma que aparece una sola acción SLM, que la tira queda morada
   y que Cine D44 figura seleccionado. Anota el contador si lo usas.
   Desactiva Cine D44 desde el panel y restablece el modo inicial
   antes de comenzar D44-03. Registra esa traza como referencia local.
5. Expón solo la entidad de este script entre los dispositivos de
   prueba, siguiendo la [guía de exposición](haos-d44-preparation.md#exponer-una-sola-entidad-de-prueba).
   Anota el `script.*` real y el nombre y tipo que muestra **Dispositivos**
   en Alexa. El modo Cine D44 debe seguir sin interruptor opcional.

**Aprueba** si el script local ejecuta la acción prevista, el
selector por nombre y zona funciona y el puente presenta un único
dispositivo de prueba correspondiente al script. La aprobación de
voz corresponde a D44-03.

## D44-03 · Activación mediante voz

1. Confirma que no hay otro aviso de prueba en ejecución y que Cine D44
   aún no está seleccionado. Deja abiertas las **Trazas** del script,
   **Diagnóstico** y la ficha o estado de la luz en Home Assistant.
   Anota la hora y el contador inicial.
2. Frente al dispositivo Alexa inventariado, pronuncia una vez la orden
   con el nombre efectivo, por ejemplo «Alexa, enciende Cine tira
   prueba». Apunta la frase exacta y la respuesta. Comprueba que Alexa
   refiere el dispositivo previsto. Si Matter Hub muestra actividad de
   ese dispositivo, guarda la hora o captura pertinente.
3. Revisa la nueva traza y el **modo seleccionado**. En **Configuración →
   Diagnóstico → Actualizar**, comprueba Cine D44 P60 como ganadora para
   la luz de prueba. Anota lo que reporta ZHA y observa físicamente el
   morado, con brillo moderado. Comprueba el recuento si añadiste el
   ayudante. Una respuesta hablada de Alexa solo acredita que Alexa
   respondió.

**Aprueba** si una orden real produce una ejecución, usa el modo
esperado y cambia la tira a Cine. Conserva los límites del registro
del puente si no muestra eventos por orden.
[Aislamiento de incidencias](design/d44-evidence/README.md#aislar-una-incidencia).

Para completar el antecedente D3-10, registra por separado qué ocurre
con «a dormir», «modo pasión» y «luz ambiente» si ya existen y el
propietario confirma que el script que probará actúa solo sobre el
destino previsto. Si incluye luces u otros equipos ajenos a D.4.4,
deja esa comprobación como antecedente o pendiente, sin editar el
script habitual para hacerla encajar en la prueba.

## D44-04 · Fin del script y permanencia del modo

1. Sin una orden nueva, espera a que la traza indique que terminó.
   En **Estados**, comprueba que `script.*` regresó a `off`.
   Registra por separado el estado al que vuelve su representación
   en Alexa cuando la app lo muestra. Anota si hubo retardo o si el
   estado mostrado carece de confirmación.
2. Revisa el selector de zona y actualiza Diagnóstico. Cine D44 debe
   seguir seleccionado y ganar si no hay una solicitud superior.
   Comprueba la tira morada y anota el estado ZHA. Conserva una
   observación al terminar el script y otra después de estabilizar.

**Aprueba** la permanencia si termina el script y Cine conserva su
selección y la iluminación esperada. Clasifica por separado el
retorno a apagado que efectivamente se vea en el puente o Alexa.

## D44-05 · Repetición e idempotencia

1. Con Cine D44 seleccionado, en **Configuración → Diagnóstico**
   pulsa **Descargar diagnóstico**. Abre el archivo local y busca
   «Cine D44» entre las solicitudes `requests` de la sección
   `runtime`, que puede aparecer dentro de `data`. Anota su
   `request_id` y `activated_at`.
   Anota la última traza del script y el contador, si lo usas.
2. Repite dos veces, por separado, la orden real de D44-03. Espera a
   que el script termine entre órdenes. Tras cada orden aceptada anota
   una traza nueva y, cuando proceda, un incremento. Registra por
   separado cualquier frase que Alexa no haya reconocido ni enviado
   al dispositivo.
3. Actualiza Diagnóstico y descarga otra copia. Para la misma
   selección, sin editar la definición ni cambiar de modo, espera la
   misma solicitud y el mismo `activated_at`. Comprueba que no haya
   solicitudes duplicadas y que la tira siga como Cine.

**Aprueba** si hay una ejecución por orden recibida y una sola
solicitud de modo que conserva su antigüedad. La observación física
puede detectar destellos. El número de transmisiones Zigbee requiere
medición aparte.

## D44-06 · Avisos prioritarios

1. Activa Cine D44 por voz y anota la traza y el contador. En
   **Smart LED Manager → Iluminación inteligente → Notificaciones →
   Crear aviso**, guarda **Rojo D44** con la única luz de prueba,
   rojo `#FF0000`, brillo 50 %, efecto **Fija**, duración 10 s y
   **Continuar contando el tiempo**. En **Opciones avanzadas** usa
   prioridad 90 y permite encender la luz apagada. Confirma el guardado.
2. Ejecuta el aviso mediante **Probar en las luces**. Comprueba el
   rojo físico y la solicitud P90 ganadora, mientras Cine sigue
   seleccionado y enmascarado. Al vencer debe volver el morado. Revisa
   que el contador y las trazas de Cine sigan iguales. Si el script
   tiene el incremento opcional, ese paso tampoco debe repetirse.
3. Como variante complementaria, crea un aviso bajo P70, de 10 s,
   con **Pausar y continuar después**, un minuto de espera adicional y
   pausa por indisponibilidad desmarcada. Lánzalo con Cine activo,
   interrúmpelo con Rojo D44 y observa su saldo en **Ejecuciones
   temporales por luz**. Tras el P90 debe continuar el aviso P70 y
   luego volver Cine. Comprueba de nuevo el contador y las trazas.

**Aprueba** si el aviso controla temporalmente la tira y se recupera
la intención vigente sin otra ejecución del script. La variante de
pausa requiere observar saldo y reanudación propios.

## D44-07 · Apagado inteligente mediante voz

1. En **Modos de iluminación → Crear modo**, crea **Apagada D44** en
   la misma zona con **Estado de la iluminación → Apagada**, la única
   tira como destino y P60. Guarda sin crear inicialmente un
   interruptor. Crea un script nativo nuevo con nombre de voz único,
   por ejemplo **Reposo tira prueba**, con una sola acción
   **Activar modo de iluminación → Apagada D44 — nombre de tu zona**.
   Si usas contador, el de este script debe ser distinto al de Cine.
2. Prueba su acción localmente y marca esa traza como referencia.
   Para la prueba de voz retira la exposición temporal de Cine D44
   y expón solo el nuevo script, conservando los dispositivos
   habituales. Activa Cine localmente para comenzar con luz visible.
   Di «Alexa, enciende Reposo tira prueba», usando el nombre registrado.
   El **encendido** del dispositivo que representa el script ejecuta
   su acción Apagada. La orden de apagar ese dispositivo de Alexa
   tiene la semántica externa de ese dispositivo.
3. Verifica una traza finalizada, Apagada seleccionado y ganador, tira
   oscura, estado ZHA reportado y GLEDOPTO todavía alimentado. Ejecuta
   **Rojo D44** P90 localmente. Debe encender temporalmente en rojo y
   volver a Apagada al vencer. Comprueba que ningún script se repitió.
4. Quita la exposición temporal del script de Apagada y vuelve a
   exponer solo Cine. Tras verificar su dispositivo de Alexa, envía
   la orden de encendido de Cine. Confirma una ejecución, Cine
   seleccionado y la tira morada. Si una frase natural concreta
   requiere una rutina, registra la diferencia como configuración
   externa y conserva la prueba con la orden directa cuando funcione.

**Aprueba** si la voz activa Apagada, un P90 puede encender la tira y
el motor recupera Apagada sin repetir scripts, seguido de un encendido
correcto por voz. Mantén separadas las variantes de frase o rutina.

## D44-08 · Interruptor persistente

1. Crea un tercer modo **Lectura D44** con la misma zona, solo la tira,
   **Encendida**, verde `#00FF00`, 25 %, **Fija** y P60. Marca
   **Crear interruptor del modo** en **Control desde Home Assistant**.
   Guarda. Identifica el `switch.*` real de Smart LED Manager y su
   nombre efectivo en HA. Retira los scripts temporales de la
   exposición y expón solo este interruptor entre los recursos D44.
   Registra el nombre que reconoce Alexa, distinto del de los scripts.
2. Di «Alexa, enciende [nombre efectivo]». Debe quedar Lectura
   seleccionado, interruptor encendido y tira verde si gana. Envía
   «Alexa, apaga [nombre efectivo]» y verifica el interruptor apagado
   y la liberación de Lectura. Observa qué iluminación resulta del
   recálculo. Si no hay otra intención, **Sin modo** libera el control
   y la tira puede conservar su último estado.
3. Activa Lectura desde **Modos de iluminación**. Comprueba en HA y
   luego en **Dispositivos** de Alexa que el interruptor muestra el
   cambio. Lanza Rojo D44 P90 y observa el aviso rojo. Durante el
   aviso, el interruptor debe seguir indicando Lectura seleccionado.
   Al vencer el aviso comprueba el regreso a la luz de Lectura.
4. Activa Cine desde el panel. Revisa el interruptor de Lectura apagado.
   Desde **Herramientas para desarrolladores → Acciones**, ejecuta
   **Smart LED Manager → Desactivar modo de iluminación** para
   **Lectura D44 — nombre de tu zona**, que ya no está seleccionado.
   Cine debe seguir seleccionado y, cuando corresponda, ganador.
   Comprueba la tira y la ausencia de una traza nueva de los scripts.
5. Si la exposición temporal se puede cambiar con seguridad, retira
   Lectura del puente, habilita el interruptor de **Apagada D44** y
   dale un nombre distinto del script de Apagada. Expón solo ese
   interruptor temporal. Al **encenderlo** desde Alexa, espera
   `switch.*` en `on`, Apagada seleccionado y tira físicamente apagada.
   Durante Rojo D44, el interruptor sigue seleccionado aunque el
   aviso prevalezca. Después retira esa exposición temporal.

**Aprueba** las variantes que muestren cambio en ambos sentidos,
selección estable bajo aviso y liberación del modo correcto. Si la
variante Apagada o la sincronización de la app no se puede observar,
registra el alcance parcial.

## D44-09 · Nombres, aliases e identidad

1. Identifica el modo y el `entity_id` del interruptor temporal de
   Lectura. Anota el **Nombre sugerido** y, si se muestra, el **Nombre
   actual en Home Assistant**. Guarda un script temporal local, sin
   exponerlo, que use el selector **Lectura D44 — nombre de tu zona**.
2. En el editor de Lectura puedes comprobar primero **Incluir zona
   en el nombre sugerido** dejando vacío **Nombre para el interruptor**.
   Después escribe un nombre personalizado distintivo en **Nombre
   para el interruptor** y espera la confirmación de **Guardar**.
   Registra el nombre efectivo, conservando cualquier personalización
   previa en HA. Si hay un alias libre, agrégalo en **Otros nombres
   (aliases)** y guarda. Evita cambiar manualmente el ID de entidad.
   Comprueba que se conserva el mismo ID y una sola entidad.
3. Mantén solo Lectura como exposición temporal y confirma que el filtro
   sigue seleccionando ese mismo ID. Anota el nombre en Alexa antes y
   después. Si Alexa conserva el nombre antiguo o necesita un nombre
   manual local al dispositivo, registra el comportamiento. Pronuncia el
   alias solo si es distintivo y comprueba a qué dispositivo, si alguno,
   llegó la orden. Una lista de aliases en HA acredita su configuración
   en HA.
4. Ejecuta el script local guardado sin volver a elegir el modo.
   Su traza debe mostrar la activación de Lectura. Comprueba la
   selección, el mismo interruptor de HA, la tira y la lista de
   dispositivos en Alexa. Si observas duplicados, no amplíes la
   exposición para forzar el nombre. Revierte el cambio temporal.

**Aprueba** la identidad si el modo, la acción guardada y la entidad
de HA se conservan sin duplicados. Clasifica como variante propia qué
nombres o aliases reconoce Alexa. Un alias sin propagación puede
quedar no aplicable según el puente confirmado.
[Contrato de nombres e identidad](design/d3-reference/Smart_LED_Manager_D3_diseno_aprobado.md).

## D44-10 · Persistencia, regresiones y restauración

1. Mientras una sola entidad D44 esté expuesta, anota modo, luz, ID del
   dispositivo, estado de su interruptor, trazas y contador. Con las
   ejecuciones temporales finalizadas, recarga desde **Ajustes →
   Dispositivos y servicios → Smart LED Manager → menú de la entrada →
   Recargar**. Espera la carga del panel y comprueba que la selección
   y el estado de la tira se recuperan. Registra si hubo una traza
   espontánea o una solicitud obsoleta.
2. Desde Alexa confirma el mismo dispositivo de prueba y ejecuta
   una orden real. Comprueba que la entidad sigue funcionando y que
   la acción esperada ocurre una sola vez. Si ambos recorridos
   funcionaron antes de recargar, repite el otro tipo de entidad por
   separado (script e interruptor), retirando la exposición temporal
   anterior antes de exponer la siguiente. Anota las entidades
   verificadas, el funcionamiento del panel y Diagnóstico y que
   sigue habiendo una sola entrada.
3. Si se justifica reiniciar Core, cuéntalo como variante separada y hazlo
   solo con el propietario en una ventana autorizada. Después verifica
   la misma entrada, dispositivo, selección, ZHA y respuesta física,
   sin volver a emparejar el puente. Anota la ausencia o presencia de
   ejecuciones espontáneas antes de la siguiente orden de voz.
4. Aplica la [restauración](haos-d44-preparation.md#restaurar-la-instalación-habitual).
   Anota qué se retiró y qué filtros, etiquetas, modo y automatizaciones
   regresaron. Verifica la lista habitual del puente y Alexa, la
   respuesta de la tira y el acceso al panel y Diagnóstico.

**Aprueba** el recorrido ordinario si la recarga conserva la función,
no se observan ejecuciones espontáneas ni duplicados y se recupera el
entorno habitual. El reinicio de Core se registra con su resultado
propio si se hizo; la variante queda pendiente si no se ejecutó.
