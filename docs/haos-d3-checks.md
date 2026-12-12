# Instalar y probar D.3 en HAOS VirtualBox

Versión oficial `0.1.0-alpha.3`. Base aprobada de D.2
`c0fb1857a7d657bed50eec78931c3848e812bdb0`. D.3 quedó cerrado funcional y
visualmente en HAOS VirtualBox con Core 2026.11.3 el 3 de diciembre de 2026.
D3-10 se comprobará con Matter Hub y Alexa reales en D.4.
Los identificadores de los modos, los
interruptores y las zonas se conservan al actualizar.

- SHA de D.3 `657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`.
- Archivo `Smart_LED_Manager_0.1.0-alpha.3_D.3_657dc73.zip`.
- SHA-256 `b606fa3479aae855ae298d1473a82f40f2c0d4a891f9428cc4a3ccc22e3f2d64`.
- El ZIP contiene los 47 archivos del componente comprobados byte por byte
  contra ese commit. [Revisión instalable](https://github.com/abel-smart-home/smart-led-manager/commit/657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44).

## Respaldo e instalación

1. En **Configuración → Sistema → Copias de seguridad**, crea una copia completa
   de Home Assistant y descárgala al equipo anfitrión. Conserva el kit de
   recuperación si la copia está cifrada. Guarda también una copia de la carpeta
   `/config/custom_components/smart_led_manager` de D.2.
2. Comprueba que el SHA del paquete y la huella SHA-256 coincidan con los
   de la entrega. Extrae el ZIP y reemplaza la carpeta completa
   `/config/custom_components/smart_led_manager`, incluidas las subcarpetas
   de frontend y traducciones. El ZIP ya contiene la ruta `custom_components`.
3. Reinicia **Home Assistant Core**. En el mismo perfil de navegador,
   abre Smart LED Manager y confirma que aparecen las cinco tarjetas y
   que conservas tus luces, zonas, reglas, avisos y ajustes de Recuperación.
   Abre también un modo guardado desde **Modos de iluminación**.

## Pruebas del propietario

Puedes usar Demo en VirtualBox. Prepara dos luces administradas, una
por zona, y una luz Demo convencional fuera de las luces administradas.
Para las pruebas de aviso usa dos colores fáciles de distinguir. Anota
fecha, versión de Core, resultado y pasos de cualquier incidencia.

| Caso | Qué hacer y qué observar |
| --- | --- |
| D3-01 | Crea «Cine» en Sala sin marcar **Crear interruptor del modo**. Abre la guía antes de guardar y comprueba que te pide guardar primero. Guarda. En **Configuración → Automatizaciones y escenas** abre un script y una automatización. Añade la acción **Activar modo de iluminación** de Smart LED Manager. Busca «Cine — Sala». Recarga la página del editor recién guardado si falta. Abre otra vez el modo, cambia el nombre sin guardar y confirma que la guía sigue mostrando el nombre confirmado. |
| D3-02 | Con **Seleccionar modo de una zona**, elige Sala y «Cine — Sala». Desmarca la casilla **Modo de iluminación** y vuelve a ejecutar la acción con Sala para liberar la selección. Intenta combinar Sala con un modo de Oficina y comprueba que aparece un error. Usa **Desactivar modo de iluminación** sobre un modo que ya fue sustituido y verifica que el nuevo queda seleccionado. |
| D3-03 | Crea otro «Cine» en Oficina. El catálogo distingue ambas etiquetas. Crea un script con una acción por zona y ejecútalo. Cada luz conserva su modo de forma independiente. |
| D3-04 | Guarda un script que use «Cine — Sala». Renombra ese modo y su zona. Tras recargar la página del editor de HA, confirma que cambió la etiqueta. Ejecuta el script guardado y comprueba que sigue usando el mismo modo. Para comprobar eliminación, usa un modo de prueba prescindible. |
| D3-05 | Ejecuta el script desde Home Assistant. El script termina y vuelve a apagado, mientras el modo sigue seleccionado. Repite y observa que queda una sola selección en esa zona. Si creaste el interruptor opcional, comprueba que sigue encendido hasta desactivar o sustituir el modo. |
| D3-06 | Activa un modo de prioridad 60 y dispara un aviso de prioridad 90. Al terminar el aviso reaparece el modo vigente. Repite con pausa y reanudación de D.2. Usa una transición de disponibilidad de laboratorio y prueba **Recuperar al reconectar** activado y desactivado. En las trazas del script debe aparecer una sola ejecución por cada vez que lo iniciaste. |
| D3-07 | Añade al script una acción nativa de HA para apagar la luz Demo convencional y una acción de SLM para activar el modo. Enciende la luz convencional después de ejecutar el script. Dispara un aviso en las tiras administradas. La luz convencional encendida debe quedar intacta tras el aviso y la recuperación del modo. |
| D3-08 | Activa el interruptor opcional. Marca la sugerencia con zona y añade un nombre natural y un alias. Prueba el mismo alias con mayúsculas o espacios adicionales. Guarda. En el registro de entidades de HA personaliza el nombre y añade un alias propio. Deshabilita y vuelve a habilitar el interruptor desde el modo. Comprueba que conserva el ID y las personalizaciones en HA. |
| D3-09 | Cambia solo el nombre o alias del interruptor mientras transcurre un aviso compatible y comprueba su traspaso. Prueba **Cancelar** y **Volver** con un borrador. Reinicia Core y confirma que sobreviven las definiciones, el modo seleccionado y las preferencias. Para probar actualización y reversión, sigue el ciclo de la sección siguiente con el mismo perfil del navegador. |
| D3-10 | En la instalación con Matter Hub y Alexa, expón únicamente un script de ambiente. Dile a Alexa que lo encienda. Observa la secuencia, el regreso del script a apagado y el modo que permanece seleccionado. Activa un aviso de mayor prioridad y verifica que vuelve al modo sin otra ejecución. Repite la orden. Si están disponibles, prueba «a dormir», «modo pasion» y «luz ambiente». Registra esta comprobación como física y externa. |

## Reversión y recuperación

1. Guarda otra copia de seguridad si necesitas conservar los cambios
   hechos en D.3. Sustituye la carpeta completa del componente por la del
   respaldo de D.2 o la del archivo `Smart_LED_Manager_0.1.0-alpha.3_D.2_c0fb185.zip`.
   Su SHA-256 es `6ff5597bfc694dde41a0eab3529beaf60e1a8fd7a8b17049713958047e1089eb`.
2. Reinicia Core y abre el panel con el mismo navegador. Comprueba el modo,
   el aviso de D.2 y los ajustes de Recuperación. Durante el ciclo de
   reversión deja los modos sin editar en D.2. El formulario de esa versión
   desconoce los campos nuevos del interruptor.
3. Reinstala D.3 y reinicia Core nuevamente. Comprueba configuraciones,
   nombre, aliases y catálogo. Si falla la reversión o necesitas recuperar
   exactamente el estado anterior, restaura la copia completa.

## Si algo falla

En **Configuración → Sistema → Registros**, busca `smart_led_manager`. Anota la
hora y el mensaje. En la traza del script o automatización revisa la acción
que falló y su modo o zona. En el panel, abre **Configuración → Diagnóstico**
y revisa el ganador, la disponibilidad y el aviso por luz. Para un panel
vacío conserva el error de consola de Chromium antes de recargar.

La CI comprueba los scripts nativos, el registro de entidades, los
selectores, las recargas y la caché sobre un Core de laboratorio. Demo,
los estados inyectados y las capturas son evidencia técnica de laboratorio.
La comprobación con hardware y el resultado práctico del propietario se
registran en el [plan de pruebas](haos-test-plan.md).
