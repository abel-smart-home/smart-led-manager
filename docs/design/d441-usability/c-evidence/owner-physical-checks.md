# D.4.4.1-C · Comprobaciones físicas de Abel

Estos cuatro grupos se realizan en tu instalación, con **una sola tira
autorizada**. Usa el formulario del final al ejecutar cada variante. Antes
de comprobar una orden, distingue el modo seleccionado, la solicitud
ganadora, el estado que reporta Home Assistant y lo que ves en la tira.
[Formulario de resultados](owner-report-template.json).

## Antes de instalar

1. En **Ajustes → Sistema → Reparaciones → Información del sistema** o en
   las fichas correspondientes, anota Core, HAOS y Supervisor. Confirma
   el SHA instalado o el ZIP del que lo instalaste. Registra controlador,
   firmware, entidad, zona, selección, brillo, color, política manual,
   intervalo mínimo y perfil de recuperación actuales. El inventario
   anterior usó Raspberry Pi 5, HAOS 18.5, Core 2026.12.2, Supervisor
   2026.12.0, ZHA, Sonoff Dongle MG24 Plus, GLEDOPTO GL-C-007P con firmware
   `0x25013001`, `light.gledopto_gl_c_007p`, Recámara, Base,
   `service_only`, 0,75 s y Equilibrado. Confirma cada dato disponible.
2. Anota el estado habitual de Matter Hub y Alexa. La última referencia es
   RiDDiX 2.1.0, puente **Climate & Covers**, Echo Show 8 de segunda
   generación y español de México. Guarda la lista de entidades del
   puente, los filtros y la etiqueta `Control por alexa` si sigue en uso.
   Registra el destino real de cada orden que vayas a probar.
3. Crea un respaldo completo en **Ajustes → Sistema → Copias de seguridad**.
   Descarga una copia privada fuera de la Raspberry Pi y conserva su kit
   de emergencia si está cifrada. Confirma que la copia terminó, que
   puedes localizarla y que incluye configuración y persistencia. Si
   el puente se respalda por separado, conserva también su configuración.
   Si no puedes comprobar el respaldo, conserva tu instalación como está
   y deja el recorrido pendiente. [Respaldos de Home Assistant](https://www.home-assistant.io/common-tasks/general/backups/).
4. Conserva el ZIP del origen real. Si tienes ya el SHA de prueba,
   comprueba su procedencia y continúa por el inventario. En caso de
   actualización, usa exclusivamente
   `Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.5_dab1c5e.zip`.
   El archivo tiene 48 archivos, 548 036 bytes y SHA-256
   `035051620111b44c2819bd24a3772dc5d5793d4d5c6560639f9c106ba1ffa1f1`.
   SHA funcional `dab1c5e47c059128683573c060bcf80fa783e8ba`.
   Mantén tu origen físico registrado. La reversión histórica desde
   `ea39287` se practica en laboratorio.
5. Para instalar, detén **Core** por tu procedimiento habitual. Descomprime
   el ZIP y sustituye la carpeta completa
   `/config/custom_components/smart_led_manager`. Arranca Core. Abre el
   panel y Diagnóstico, confirma versión `0.1.0-alpha.3`, catálogo,
   nombres, selección, reglas, avisos y preferencias. Si el panel no
   abre o faltan datos, conserva la evidencia y aplica la reversión al
   final de esta guía. [Instalación del candidato](../b5-evidence/install.md).

## Configuración temporal común

En **Luces administradas**, verifica que la prueba se dirija exclusivamente
a la tira confirmada. Usa Recámara si es su zona actual y la prueba no
afectará otros destinos. Registra el modo original. Si Base está disponible,
úsalo tal como está y anota su prioridad. Si necesitas una referencia P20
distinta, crea **C Base 20** temporal, azul `#1555D6`, 30 %, fija. Crea lo
siguiente en la misma zona y siempre con esa sola tira:

| Elemento temporal | Ajustes |
| --- | --- |
| **C Cine 50** | Encendida, morado `#8000FF`, 35 %, fija, prioridad 50, sin interruptor |
| **C Apagada 50** | Estado de la iluminación Apagada, prioridad 50 |
| **C Rojo 90** | Aviso guardado fijo, rojo `#FF0000`, 50 %, 12 s, prioridad 90, continuar contando, permitir encender si procede |
| **C Pulso 70** | Aviso guardado animado, verde `#00A050`, 45 %, 12 s, periodo 2 s, prioridad 70, pausar y continuar después, 1 min de espera adicional |
| **C Aviso 92** | Aviso ad hoc opcional. Usa un ID exclusivo y permite encender cuando la variante lo requiera |
| **C Lectura interruptor** | Encendida, verde `#008854`, 25 %, fija, prioridad 50, interruptor opcional |

En **Configuración → Diagnóstico → Actualizar**, registra antes y después
las solicitudes relevantes, su ID y prioridad, selección, ganador,
estado reportado y órdenes que muestre el diagnóstico. Si necesitas el
detalle, guarda el diagnóstico localmente y comparte solamente las
filas pertinentes. Mantén separado el recuento de servicios, el de
ejecuciones de scripts y cualquier medición Zigbee efectivamente tomada.

## F1 · Manuales y brillo

1. **D441-01, manual solicitado.** Activa Base o C Base 20. En
   **Herramientas para desarrolladores → Acciones**, busca
   `smart_led_manager.set_manual_override`. Elige la única tira,
   Habilitada, prioridad 60, color `#A000CC` y 55 %. Confirma «Control
   manual solicitado» en Diagnóstico y el color de la tira. Pulsa
   **Liberar control manual** y espera su confirmación. Actualiza y
   anota la desaparición de la solicitud, la recuperación del modo
   que sigue vigente y la política manual sin cambios.
2. **D441-02, detección si es reproducible.** En **Configuración →
   Prioridades**, confirma el ajuste anterior y selecciona temporalmente
   **Respetar cambios manuales detectados**. Con la tira en un estado
   estable, cambia su brillo una vez desde su control nativo de HA y
   busca «Control manual detectado». Libéralo. Después crea un manual
   solicitado y repite un cambio externo identificable; busca ambos
   orígenes antes de liberar. Comprueba que desaparecen los dos de esa
   luz y que una orden interna ordinaria no crea otra detección. Si
   la variante no aparece, anota «no reproducida» y el paso exacto.
   Restablece la política registrada al comenzar.
3. **D441-03, manual oculto por aviso.** Con Base vigente, crea el manual
   P60 y ejecuta C Rojo 90 desde **Notificaciones → Probar en las
   luces**. Actualiza Diagnóstico y libera mientras el rojo controla.
   Anota el ID y vencimiento antes y después de liberar, observa rojo
   hasta el vencimiento y confirma que retoma el ganador vigente. El
   manual anterior debe desaparecer aunque ya estuviera desplazado.
4. **D441-06, porcentajes.** En C Cine 50 edita de manera explícita
   1, 50, 75 y 100 %, una vez por valor. Guarda, reabre y activa el
   modo. Registra porcentaje y, si el diagnóstico muestra el comando,
   raw esperado 3, 128, 191 y 255. La tira debe responder
   cualitativamente. Un porcentaje configurado no mide luz emitida.
5. **D441-11, conservar brillo y Apagada.** Establece un brillo visible
   conocido y activa C Cine 50 con **Conservar brillo de la luz**.
   Anota brillo antes y después al cambiar color. Activa C Apagada 50
   y observa oscuridad con el controlador aún alimentado. Lanza C Rojo
   90 y espera el regreso a Apagada. Compara con Cine al 1 %,
   que sigue siendo encendido. Los valores inválidos o el raw null
   se documentan en laboratorio cuando la UI impide introducirlos.

## F2 · Avisos, eliminación y dependencias

1. **D441-08, avisos fijos y animados.** Conserva C Cine o Base como
   referencia. Ejecuta C Rojo 90 y observa color, brillo y regreso.
   Ejecuta C Pulso 70, espera unos segundos y enmascáralo con C Rojo
   90. En **Ejecuciones temporales por luz** registra tiempo restante,
   pausa, reanudación y caducidad absoluta. Observa que el aviso
   animado continúa y luego vuelve el ganador vigente. Conserva la
   misma definición y anota cualquier efecto que el controlador no
   permita apreciar.
2. **D441-17, eliminación inactiva.** Crea un modo temporal con los
   ajustes de C Cine y un nombre exclusivo, por ejemplo **C Borrar
   inactivo**. Con Base seleccionado,
   pulsa **Eliminar** solo en la copia. Lee nombre y zona antes de
   confirmar. Comprueba que la selección, el ganador y la tira
   conservan Base. Anota el ID eliminado y la confirmación.
3. **D441-18, eliminación activa.** Activa una copia **C Borrar activo**.
   Ensaya primero con otra intención vigente permitida para la misma
   luz. Elimina la copia y comprueba que manda esa intención. Repite
   con una copia Apagada y sin alternativa vigente. El motor puede
   liberar la luz y conservar su último estado. Registra si quedó
   apagada o encendida y qué dice Diagnóstico. Una nueva intención
   válida debe poder controlar la tira.
4. **D441-19, eliminación bajo aviso.** Selecciona una copia de Cine,
   ejecuta C Rojo 90 y elimínala mientras el aviso está activo.
   Actualiza y registra ID, prioridad, activación y vencimiento.
   Repite con otra copia y un aviso ad hoc como el de abajo. Cada aviso
   mantiene su ejecución hasta el vencimiento. El modo eliminado
   no reaparece. Si ya no queda otra intención, la tira puede
   conservar el último color. Comprueba la ausencia del aviso vencido
   y que una intención P20 posterior consigue gobernar la luz, como en
   B4-07.

   En el editor YAML de **Herramientas para desarrolladores → Acciones**
   cambia `light.gledopto_gl_c_007p` si el inventario dio otro ID.

   ```yaml
   action: smart_led_manager.notify
   data:
     request_id: d441c_aviso_temporal_92
     name: C Aviso 92
     targets:
       - light.gledopto_gl_c_007p
     priority: 92
     rgb_color: [255, 24, 24]
     brightness_pct: 50
     duration: 25
   ```

5. **D441-20, interruptor y referencias.** Crea una copia con nombre
   **C Dependencia borrar**, interruptor opcional, un script y una
   automatización temporal que la referencien mediante **Activar
   modo de iluminación**. En la automatización usa un disparador
   manual de prueba o un evento con nombre exclusivo que no se
   emitirá por rutina. Guarda ambos y anota el ID del modo, las dos
   referencias y la entidad del interruptor. Elimina exclusivamente
   el modo desde Smart LED Manager. Confirma que su interruptor
   desaparece de las entidades propias y que script y automatización
   conservan sus configuraciones. Invoca cada referencia y revisa
   su traza de error. Evita exponer esta copia a Alexa. Quita sus
   dependencias temporales al concluir.

## F3 · Matter Hub y Alexa

**D441-25, variante de voz.** Realiza cada orden por separado.
Usa tres nombres sin coincidencias en tu instalación: por ejemplo
**Cine tira C**, **Reposo tira C** y **Lectura tira C**. Conserva
los nombres efectivos que aparezcan en Alexa.

1. Crea dos scripts con el editor nativo. El primero ejecuta **Activar
   modo de iluminación → C Cine 50**, el segundo activa **C Apagada
   50**. En cada script añade al final **Contador → Incrementar** para
   un contador temporal distinto, inicial 0 y paso 1. Guarda cada
   script, revisa su traza local y anota sus contadores. Un incremento
   registra que la ejecución llegó al último paso. Consulta también
   las trazas si una orden falla antes del incremento. [Contador de HA](https://www.home-assistant.io/integrations/counter/) ·
   [Scripts de HA](https://www.home-assistant.io/integrations/script/).
2. Expón una sola entidad temporal por vez en el puente que ya está
   emparejado. Usa el filtro por ID exacto cuando tu edición lo ofrezca
   o una etiqueta temporal que controle únicamente esa entidad.
   Si solo tienes un filtro documentado por la etiqueta habitual,
   anota exactamente la asignación temporal y conserva las demás.
   Comprueba el nombre y tipo que reconoce Alexa antes de hablar.
   Si el cambio requiere volver a emparejar el puente o alterar el
   conjunto habitual, deja pendiente esa variante. [Procedimiento D.4.4](../../../haos-d44-preparation.md#exponer-una-sola-entidad-de-prueba).
3. Activa Cine por voz una vez. Anota la respuesta de Alexa, la traza
   nueva, contador anterior y posterior, incremento, ID de solicitud,
   `activated_at`, selección, ganador, estado HA y tira. Al acabar el
   script, confirma que el modo continúa seleccionado. Repite dos
   órdenes por separado. Se espera un salto de uno por orden recibida,
   el mismo ID de modo y la misma antigüedad mientras siga seleccionado.
   Conserva las lecturas de cada orden para evitar la ambigüedad D44-05.
4. Ejecuta un P90 sobre la selección de voz. Apunta contador y traza
   antes y después del vencimiento. Cine vuelve si continúa vigente
   y los scripts conservan su contador. Retira esa exposición temporal
   y expón el script de Reposo. Activa Cine desde el panel, luego di
   «Alexa, enciende [Reposo]». Apagada debe quedar seleccionada. Aplica
   el P90, observa el rojo y su retorno a Apagada. Cambia después a
   Cine desde una orden independiente y verifica el resultado.
5. Retira la exposición de scripts. Expón solo el interruptor de
   **C Lectura interruptor**. Prueba encender, apagar, volver a encender
   y cambiar de modo desde el panel. Registra la entidad, selección,
   estado persistente, ganador e identidad. Con una selección
   conservada, un aviso no debe apagar el interruptor y el final del
   aviso no ejecuta nuevamente un script. Deja registrada la acción
   que repetirás después del reinicio.
6. En cada orden anota hora, nombre pronunciado, objetivo, respuesta,
   contador antes/después, incremento, ID, activación, selección,
   ganador y resultado físico. Si Matter Hub no muestra trazas por
   orden, registra esa limitación. La ausencia de un destello por sí
   sola no permite contar transmisiones Zigbee.

## F4 · Ciclo de vida, regresión y restauración

1. **D441-24.** Registra el origen real, el respaldo verificado y el
   inventario. Compara estado del candidato antes/después de actualizar.
   Abre un editor y comprueba sus datos, selecciona un modo temporal
   y espera a que se confirme. Recarga la integración desde su ficha,
   luego abre el panel y comprueba catálogo, IDs, raw disponible,
   preferencias, selección y Diagnóstico. Agrupa un reinicio de Core
   con la siguiente variante. Anota qué se reinició. Después abre el
   navegador de nuevo, verifica la selección, ejecuta el script y
   prueba el interruptor temporal. Comprueba Matter Hub y Alexa con la
   orden de referencia. Registra cualquier orden espontánea observada.
2. **D441-25, restantes.** Comprueba la prioridad de un aviso sobre un
   modo y el desempate según el ajuste registrado, usando dos solicitudes
   temporales de la misma prioridad. Repite activación y comprueba
   solicitudes y contadores. Conserva el límite por luz comparando
   diagnósticos disponibles, sin inferir paquetes de radio. Si una
   indisponibilidad natural ocurre, registra hora, estado y recuperación.
   No manipules cableado ni cortes alimentación para forzar el caso.
   Conserva la clasificación histórica de D42-11 cuando la condición
   no se reproduzca. D.4.3 requiere dos controladores y está aplazada.
3. **Restauración obligatoria.** Retira las inclusiones exactas o etiquetas
   temporales, conserva el puente emparejado y comprueba su lista y Alexa.
   Cancela exclusivamente tus solicitudes de prueba. Para el ad hoc usa
   `smart_led_manager.cancel` con ID `d441c_aviso_temporal_92` si aún
   existe. Deja finalizar avisos que no puedas identificar de forma
   inequívoca. Elimina solo modos, avisos, scripts, automatizaciones,
   interruptores propios y contadores cuyos IDs anotaste. Restituye
   la política manual, preferencias, zona y selección reales del inicio.
   Prueba el uso habitual de la única tira, el panel, el puente y
   los dispositivos habituales de Alexa. Confirma cada fila de
   restauración en el formulario.
4. **Reversión si aparece una pérdida o un fallo bloqueante.** Guarda el
   resultado y el diagnóstico redactado. Si decides revertir, detén
   Core y reinstala íntegra la carpeta del ZIP compatible con el
   origen real. Si perdiste elementos o se modificó persistencia,
   restaura el respaldo previo verificado. Reinstalar código anterior
   por sí solo deja los datos eliminados sin recuperar. Para B.1 o
   `ea39287` recupera también las versiones compatibles de scripts
   que ahora usen `brightness_pct`. Arranca Core y verifica catálogo,
   selección, preferencias, panel, ZHA, puente y Alexa. Conserva los
   respaldos y sus claves en privado.
