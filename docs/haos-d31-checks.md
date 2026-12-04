# Instalar y probar D.3.1 en HAOS VirtualBox

D.3.1 mantiene la versión oficial `0.1.0-alpha.3`. Antes de instalar,
guarda una copia compatible de D.3, cuyo SHA funcional aprobado es
`657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`.

- SHA instalable aprobado `f49def6ca81fae05d1a665a49a5f3fc57580bb96`.
- Archivo `Smart_LED_Manager_0.1.0-alpha.3_D.3.1_f49def6.zip`.
- SHA-256 `702468e1b2e9d07b3c1781114ab6876bcd686731886de9f7d65c8b5e94faea11`.
- Los 47 archivos del ZIP coinciden con los del componente en Git.
  [Revisión instalable](https://github.com/abel-smart-home/smart-led-manager/commit/f49def6ca81fae05d1a665a49a5f3fc57580bb96).

Si ya instalaste la primera revisión de D.3.1, respalda también la
configuración actual con los modos Apagada. Puedes instalar la corrección
sobre esa configuración siguiendo los mismos pasos.

El propietario aprobó la revisión funcional y visual el 4 de diciembre de
2026 con Core 2026.11.3 y luces Demo en HAOS VirtualBox. La guía conserva
el procedimiento para futuras regresiones.
[Resultados definitivos](haos-test-plan.md#resultados-definitivos-del-propietario-en-d31).

## Respaldo e instalación

1. Haz la prueba en una VM aislada, con luces Demo para la primera ronda.
   En **Configuración → Sistema → Copias de seguridad**, crea y descarga
   una copia completa de D.3. Guarda el kit de recuperación si está cifrada.
   Si usas instantáneas de VirtualBox, apaga la VM antes de guardar la
   instantánea de D.3. Etiqueta cada copia con su revisión.
2. Comprueba la huella del ZIP instalable indicada en la entrega. Extrae
   la carpeta completa `custom_components/smart_led_manager` y reemplaza
   esa carpeta en `/config`. Mantén la configuración y las demás integraciones.
3. Reinicia Core. Abre el panel con el mismo navegador. Confirma que cargan
   las cinco tarjetas, la configuración y los modos existentes, que deben
   seguir apareciendo como **Encendida**.
   [Copias y restauración de Home Assistant](https://www.home-assistant.io/common-tasks/general/backups/).

## Apagar las tiras con un script

En **Modos de iluminación**, crea **Apagado** en la zona Sala. Selecciona
**Estado de la iluminación → Apagada**, elige las tiras autorizadas y guarda.
En **Configuración → Automatizaciones y escenas → Scripts**, añade **Activar
modo de iluminación** de Smart LED Manager y elige **Apagado — Sala**.
Guarda el script como **Apagar tiras de sala**. Otro script puede activar
**Cine — Sala** para sustituir el apagado. Usa una acción por cada zona que
quieras controlar.

Si usas Matter Hub, expón solo el script del ambiente. Un interruptor de
modo con el mismo nombre puede generar duplicados. Según el puente, la frase
«Alexa, apaga las tiras de sala» puede requerir una rutina que ejecute el
script. La tira necesita seguir alimentada para mostrar avisos. El apagado
de mayor prioridad puede enmascarar avisos de prioridad inferior.

## Plan práctico del propietario

Prepara dos luces Demo administradas, una por zona, y una luz Demo fuera
del catálogo. Anota la versión de Core, el SHA, la fecha y el resultado.

| Caso | Pasos y resultado esperado |
| --- | --- |
| D31-01 | Instala D.3.1 sobre D.3. Abre un modo previo y otro nuevo. Ambos muestran Encendida. Comprueba que el script y los interruptores de D.3 siguen referenciando las mismas entidades y modos. |
| D31-02 | En el modo nuevo, ajusta color, brillo y un efecto. Cambia a Apagada. Confirma que esos controles desaparecen, la vista previa queda sin halo y se conservan prioridad, transición y luces. Vuelve a Encendida y comprueba los ajustes. Prueba Cancelar con un borrador y confirma el descarte. Crea y guarda «Apagado — Sala» con P60 y sin interruptor. Comprueba el catálogo nativo y el ajuste «Iluminación encendida» del formulario de opciones de la integración. |
| D31-03 | Ejecuta los scripts de Cine y de Apagado. Ambos vuelven a apagado al terminar. Confirma el estado `off` de la luz Demo de Sala y una sola selección en esa zona. Repite el script de apagado y vuelve a seleccionar Cine. |
| D31-04 | Activa **Cine P60** y enciende el ayudante que activa la regla P40. En **Configuración → Diagnóstico**, comprueba que la regla aparece enmascarada y Cine gana. Apaga el ayudante y verifica que la regla deja de estar activa. Enciéndelo de nuevo y libera Cine para que gane la regla. Activa **Apagado P60** y comprueba que vuelve a enmascarar la regla. Lanza un aviso P90 que pueda encender. La tira vuelve a `off` al vencer y hay una sola ejecución del script. Repite con un aviso con permiso de encendido deshabilitado. La luz queda apagada. |
| D31-05 | Prueba Apagado P80 y P100 frente a solicitudes inferiores y un empate según el desempate activo. Ejecuta las tres variantes de [D31-05-A](#d31-05-a--pausa-tiempo-real-y-caducidad) para verificar el saldo, el vencimiento en tiempo real y la caducidad absoluta. |
| D31-06 | Inicia un modo animado y activa Apagado. Comprueba que el diagnóstico deja de listar animaciones para esa luz. Inyecta indisponibilidad en el laboratorio, selecciona Apagado y vuelve a publicar disponibilidad. Repite con Recuperar al reconectar activado y desactivado. Con verificación habilitada comprueba el reporte `off`. |
| D31-07 | Activa modos en dos zonas. Apaga solo Sala mediante su script. La otra zona y la luz fuera del catálogo conservan su estado. Intenta añadir una luz ajena a la zona y comprueba el rechazo. |
| D31-08 | Habilita el interruptor opcional de Apagado y selecciona el modo. El interruptor aparece encendido aunque la tira esté apagada. Comprueba aliases e identificadores. Desactiva o libera el modo. Si hay una solicitud inferior vigente, aparece. Si no la hay, liberar no emite una orden de apagado. Comprueba el rechazo de un ID de un modo eliminado. |
| D31-09 | Guarda un cambio compatible mientras hay un aviso en ejecución. Verifica su traspaso y la selección de Apagado después de reiniciar. Repite el ciclo de reversión segura de abajo con el mismo perfil. Comprueba el editor en escritorio claro y móvil oscuro. |
| D31-10 | En un entorno real con Matter Hub y Alexa, ejecuta los scripts de apagar y encender. Prueba un aviso prioritario y su retorno al apagado. Verifica que cada orden de voz produce una sola ejecución y que no aparecen duplicados. Pendiente externo para D.4. |

## D31-05-A · Pausa, tiempo real y caducidad

En la misma zona prepara **Cine P60**, **Apagado P60** y **No molestar
P80**. Guarda un **aviso verde P70** de 30 segundos, con transición cero
y permiso de encendido. Para las variantes con pausa, configura una
espera adicional máxima de 60 segundos. La caducidad absoluta se sitúa
a los 90 segundos desde la activación del aviso.

Para cada variante, empieza con una ejecución nueva. Selecciona Cine y
lanza el aviso. Unos cinco segundos después, selecciona No molestar para
interrumpirlo. Usa Apagado para sustituir No molestar al terminar la
interrupción y comprueba qué solicitud gana.

| Comprobación | Interrupción y resultado esperado |
| --- | --- |
| D31-05-A.1 · Pausa y reanudación | Mantén No molestar durante unos 35 segundos. Al sustituirlo por Apagado, el aviso reaparece durante unos 25 segundos y después la luz vuelve a apagarse. |
| D31-05-A.2 · Tiempo real | Repite la interrupción de unos 35 segundos con vencimiento en tiempo real. Al activar Apagado, el aviso ya venció y la luz queda apagada. |
| D31-05-A.3 · Caducidad máxima | Activa la pausa y mantén No molestar hasta superar los 90 segundos desde la activación original. Al activar Apagado, el aviso ha caducado y la luz queda apagada. |

El propietario aprobó las tres variantes. Los tiempos son referencias
para repetir el procedimiento. La aprobación registra el resultado de
cada variante.

## Revalidar las incidencias

Usa una VM aislada, dos luces Demo autorizadas en zonas distintas y un
ayudante **Interruptor** de Home Assistant. Guarda la configuración
compatible antes de empezar. Empieza por D31-04, D31-06 y D31-08. Comprueba
la independencia entre zonas en D31-07 por separado.

1. **Regla P40.** Sigue D31-04 y actualiza Diagnóstico en cada paso.
   Comprueba «Ganadora en» y «Enmascarada en». La regla puede estar activa
   mientras Cine o Apagado sigue ganando. Al liberar el modo, la regla
   gana si el ayudante sigue encendido.
2. **Modos animados.** Crea Parpadeo y Pulso en Sala con prioridad 60.
   Activa cada uno y sustitúyelo por Apagado P60 desde el panel. Comprueba
   que se apaga dentro del intervalo de comunicación y la transición
   configurada, sin esperar a que acabe la animación. Actualiza Diagnóstico
   y comprueba que ya no hay animación activa para esa luz.
3. **Avisos intermitentes.** Prueba Aviso P70 con Apagado P80 y Aviso P90
   con Apagado P100. El apagado gana. Con Aviso P90 y Apagado P60 sigue
   ganando el aviso, aunque Apagado figure seleccionado. Al vencer, vuelve
   a apagarse. Repite P70 con pausa D.2, pausa con Apagado P80, libera el
   modo y verifica que el aviso agota el tiempo que conservó.
4. **Disponibilidad e interruptores.** Durante la animación, usa
   Herramientas para desarrolladores → Estados para publicar
   `unavailable` en la luz Demo de Sala. Selecciona Apagado y publica
   el estado disponible con sus atributos anteriores. Con Recuperar al
   reconectar activo, comprueba que recibe el apagado. La luz de la otra
   zona mantiene su modo. Habilita el interruptor opcional del modo y
   comprueba que indica selección aunque la luz esté apagada.
5. **Panel y recarga.** Alterna Parpadeo, Pulso y Apagado varias veces.
   Recarga la integración durante una animación y repite la selección
   desde el panel y desde las acciones nativas. Comprueba que los controles
   vuelven a responder, que solo queda el ganador previsto y que no hace
   falta reiniciar HAOS. Termina con D31-07 y D31-09 y revisa escritorio y móvil.

Si vuelve a fallar, anota la hora, la acción, el ganador efectivo y la
selección visible. Copia el diagnóstico y los Registros de Home Assistant
antes de reiniciar. En el menú de la integración puedes habilitar el
registro de depuración de Smart LED Manager para un intento y deshabilitarlo
después. La cancelación de una invocación en curso aparece en
`custom_components.smart_led_manager.controllers.rgb`. En Diagnóstico
revisa Animaciones activas, Órdenes pendientes y el estado de entrega.

## Reversión segura a D.3

**No instales D.3 sobre datos que contengan modos Apagada.** D.3 desconoce
`turn_on: false` en la definición y puede reconstruir un modo apagado
como una orden de encendido.

1. Antes de revertir, detén las pruebas y guarda otra copia completa,
   identificada como D.3.1. Así podrás recuperar los nuevos modos.
2. En la VM aislada, restaura la instantánea completa de D.3 tomada antes
   de actualizar. También puedes restaurar la copia completa de Home
   Assistant de D.3, verificando que restaura la configuración y el
   componente D.3 juntos antes de arrancar con ellos. Conserva el ZIP
   `Smart_LED_Manager_0.1.0-alpha.3_D.3_657dc73.zip` como referencia del
   componente. Su SHA-256 es `b606fa3479aae855ae298d1473a82f40f2c0d4a891f9428cc4a3ccc22e3f2d64`.
3. Abre el panel con el mismo perfil del navegador. Comprueba que los datos
   corresponden a D.3 y que no existe el modo apagado de prueba de D.3.1.
4. Para volver a D.3.1, restaura su copia completa o su instantánea.
   Comprueba que reaparecen la definición Apagada, su selección y los
   ajustes de Recuperación. Evita cruzar los datos de las dos copias.

La comprobación técnica de las dos instantáneas se hizo en una VM aislada
con HAOS 18.4, Core 2026.11.3 y una luz Demo.
[Registro de la reversión en VirtualBox](design/d31-evidence/virtualbox.json).

Para incidencias, consulta **Configuración → Sistema → Registros**, las
trazas del script y **Smart LED Manager → Configuración → Diagnóstico**.
Registra por separado la salida de CI, los resultados de Demo, los de
HAOS VirtualBox y los del equipo físico. [Plan de pruebas](haos-test-plan.md).
