# Reproducción instalada de DEF-D441-C-01

Entorno desechable `SLM-D441R1-Lab`, HAOS VirtualBox 18.4, Core 2026.12.2 y Chrome con un perfil de pruebas. El único componente instalado provino de `git archive` del SHA `dab1c5e47c059128683573c060bcf80fa783e8ba`, árbol `1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. Se verificó la huella SHA-256 del módulo servido contra Git. Un CD virtual de solo lectura transportó los archivos; el acceso se limitó al puerto reenviado de loopback. Los modos, luces y cuentas eran fixtures.

La preparación esperó a que terminara la instalación inicial del Supervisor. El Core vacío había generado una plantilla de autenticación antes de tener propietario. Se apartó únicamente esa plantilla en la VM desechable, tras comprobar el estado de onboarding, antes de desplegar el fixture. Al cierre se verificaron el apagado, el puerto cerrado y las cinco VM preexistentes aún registradas. [Ciclo de vida](evidence/lifecycle.json).

## Procedimiento

1. Crear los modos de ejemplo y confirmar que el ID que se va a eliminar figura en el archivo real `core.config_entries`. Registrar SHA-256 y el indicador de presencia del ID. El instrumento no publica el contenido de ese archivo.
2. Probar una eliminación normal como control. Comparar el catálogo vigente, la revisión aceptada y otra lectura de disco que demuestre que desapareció el ID. Confirmar tras la parada ordenada y el arranque del mismo Core.
3. Para cada recorrido de fallo, renombrar el archivo válido dentro de la VM antes de colocar un directorio en su ruta. Enviar una eliminación desde el diálogo, registrar el recibo, lo que muestra el panel, el ID que falta en memoria y el error real de reemplazo en el registro de Core. Comprobar el borrador antes y después.
4. Mantener bloqueada esa ruta hasta que Core se detenga. En el recorrido ordenado se usa el comando de Supervisor. Para la parada inesperada se usa SIGKILL solo en el contenedor de Core, con watchdog de la VM de investigación deshabilitado. Comprobar que el proceso está detenido y medir la huella del original intacto en ese intervalo. Retirar el directorio y devolver el mismo archivo válido, comparando su SHA-256 antes de permitir un arranque. Así se evita un guardado tardío entre retirar el fallo y apagar Core. El nuevo Core jamás intenta cargar un directorio como si fuera una configuración.
5. Volver al panel con la misma cuenta temporal, leer el catálogo del nuevo proceso y consultar el ID del recibo original mediante `editor/status`. Registrar presencia, revisión y tramas de mutación. Una consulta deliberada no reenvía la operación.
6. En un recorrido independiente, cerrar la conexión WebSocket justo antes del envío y justo después de enviarlo. Observar las tramas salientes de Chromium en todos los sockets de esa pestaña. Solo se registran el tipo de operación analizada, sus identificadores sintéticos y el conteo. La desconexión del navegador no modifica el archivo de configuración.

[Fixture de consola](probes/lab.sh) · [Instrumento de Chromium](probes/installed.mjs) · [Resultado original de C.2](../evidence/c2/faults.json).

## Evidencia y límites

| Ensayo | Catálogo en memoria antes de parar Core | Último archivo válido | Resultado después de arrancar Core |
| --- | --- | --- | --- |
| Borrado normal | Recibo con el ID, revisión aplicada y modo ausente. | El archivo cambió y dejó de contener el ID antes de parar. Durante la parada ordenada mantuvo esa huella. | Consulta autenticada en el proceso nuevo con el modo ausente. La sonda perdió una lectura adicional de disco en la consola al terminar el arranque. Se conservan la comprobación de disco antes de arrancar y la lectura del catálogo después de arrancar. |
| Fallo y parada ordenada | «Modo eliminado correctamente», recibo, revisión aplicada, modo ausente y borrador descartado por el panel. Core registró el rechazo de escritura. | El directorio seguía bloqueando la ruta cuando Core se detuvo con código 0. El archivo original conservó el ID y la misma huella al devolverlo a la ruta. | **El modo reapareció.** `ready`, recibo anterior ausente y mismo ID visible. La consulta no volvió a eliminarlo. |
| Fallo y parada inesperada | Mismo falso éxito y error real al reemplazar el archivo. | Contenedor detenido por SIGKILL con código 137. La ruta aún estaba bloqueada y el original conservaba el ID. Se devolvió el archivo válido antes de arrancar. | **El modo reapareció.** Recibo anterior ausente y consulta de solo lectura con el ID presente. |

En ambos ensayos negativos, antes del borrado Cancelar conservó «Borrador local R1» y el foco inicial quedó en Cancelar. Después del falso éxito desapareció el borrador. Se observó una trama de borrado por cada intento deliberado. La consulta independiente posterior usó el servicio del Core recién arrancado. Las capturas muestran el catálogo desplazado tras la baja. El texto de éxito se verificó en el DOM y se conserva visible en la [captura original de C.2](../evidence/c2/delete-false-success.png). [Resultados y huellas](evidence/installed-restarts.json) · [Catálogo tras baja y parada ordenada](evidence/false-success-ordenado.png) · [Catálogo tras baja y parada inesperada](evidence/false-success-abrupto.png).

## Red

Al cortar el socket tras pasar el mensaje al WebSocket, Chromium registró una trama de borrado, un cierre y una consulta correlacionada con el recibo. Core devolvió el recibo y el catálogo aplicado con el modo ausente. La consulta deliberada posterior no incrementó el número de tramas de borrado. Al cortar antes de transmitir, se registraron cero tramas de borrado y un cierre. El panel mostró el resultado incierto, el modo siguió presente y «Borrador de red R1» se conservó. El instrumento cuenta las tramas enviadas y la consulta del recibo. No determina si el primer mensaje de respuesta llegó al navegador antes del cierre. [Resultados de red](evidence/installed-network.json).

## D441-09/L03 · HTTP 400

Se ejercitó el Options Flow de modo sobre Core 2026.12.2 con un modo seleccionado cuyo raw era 127. Una petición de control con `brightness_intent: "set"` y `brightness_pct: 125` devolvió HTTP 400 con `errors.brightness_pct` y conservó raw 127. En el mismo formulario, 75 % devolvió HTTP 200, `create_entry` y raw 191 en el catálogo aplicado. El fallo de validación provocado es identificable por campo y se distingue de un fallo de persistencia. El 400 anterior de C.2 carece del cuerpo de error. El mismo porcentaje válido no reprodujo ese fallo y la evidencia sigue siendo insuficiente para atribuir su causa original al instrumento o al producto. D441-09/L03 permanece abierta para formularios gráficos, reglas y scripts históricos. [Resultado del formulario instalado](evidence/installed-restarts.json).

## Ejecuciones parciales e interpretación

Los primeros intentos conservaron la evidencia de red y del borrado sano en disco. Una espera expresada en términos de la portada de Chromium falló tras reiniciar y se reemplazó por una consulta autenticada independiente. Un intento reutilizó nombres de archivos de evidencia y un cotejo de huellas lo rechazó; se apartaron sus datos del fixture. La prueba concluyente usó etiquetas exclusivas por ejecución. Las lecturas auxiliares que la consola absorbió durante el arranque se excluyeron de las aserciones obligatorias del instrumento publicado. La lectura positiva posterior a reinicio está sustentada por el catálogo del nuevo proceso.

El fallo inyectado mide el rechazo de reemplazar un archivo. SIGKILL es una parada inesperada del proceso de Core. La prueba no abarca una caída de alimentación, un disco que pierde escrituras ya aceptadas ni una instalación física. Ninguna de estas pruebas cambia la clasificación original de D441-21/L03.
