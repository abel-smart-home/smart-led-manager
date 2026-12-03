# Instalar y probar D.3.1 en HAOS VirtualBox

D.3.1 mantiene la versión oficial `0.1.0-alpha.3`. Antes de instalar,
guarda una copia compatible de D.3, cuyo SHA funcional aprobado es
`657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`.

- SHA instalable D.3.1 `17e73308eb29b61f9bef5d37e55218c78e9ff976`.
- Archivo `Smart_LED_Manager_0.1.0-alpha.3_D.3.1_17e7330.zip`.
- SHA-256 `49038db0e2b1d02f502b8d11022619a1787e9bebd1b13a8818bbe49740d141cb`.
- Los 47 archivos del ZIP coinciden con los del componente en Git.
  [Revisión instalable](https://github.com/abel-smart-home/smart-led-manager/commit/17e73308eb29b61f9bef5d37e55218c78e9ff976).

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
| D31-04 | Selecciona Apagado P60 mientras una regla P40 pide luz. Lanza un aviso P90 que pueda encender. La tira regresa a `off` cuando vence el aviso y en la traza hay una sola ejecución del script. Repite con un aviso que tenga deshabilitado el permiso de encendido. La luz queda apagada. |
| D31-05 | Prueba Apagado P80 y P100 frente a solicitudes inferiores. Prueba un empate según el desempate activo. Prueba un aviso en tiempo real y otro con pausa, enmascáralos y comprueba que la pausa conserva el saldo y respeta la caducidad absoluta. |
| D31-06 | Inicia un modo animado y activa Apagado. Comprueba que el diagnóstico deja de listar animaciones para esa luz. Inyecta indisponibilidad en el laboratorio, selecciona Apagado y vuelve a publicar disponibilidad. Repite con Recuperar al reconectar activado y desactivado. Con verificación habilitada comprueba el reporte `off`. |
| D31-07 | Activa modos en dos zonas. Apaga solo Sala mediante su script. La otra zona y la luz fuera del catálogo conservan su estado. Intenta añadir una luz ajena a la zona y comprueba el rechazo. |
| D31-08 | Habilita el interruptor opcional de Apagado y selecciona el modo. El interruptor aparece encendido aunque la tira esté apagada. Comprueba aliases e identificadores. Desactiva o libera el modo. Si hay una solicitud inferior vigente, aparece. Si no la hay, liberar no emite una orden de apagado. Comprueba el rechazo de un ID de un modo eliminado. |
| D31-09 | Guarda un cambio compatible mientras hay un aviso en ejecución. Verifica su traspaso y la selección de Apagado después de reiniciar. Repite el ciclo de reversión segura de abajo con el mismo perfil. Comprueba el editor en escritorio claro y móvil oscuro. |
| D31-10 | En un entorno real con Matter Hub y Alexa, ejecuta los scripts de apagar y encender. Prueba un aviso prioritario y su retorno al apagado. Verifica que cada orden de voz produce una sola ejecución y que no aparecen duplicados. Pendiente externo para D.4. |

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
