# D.4.4.1-C.2 · Informe de laboratorio sobre el candidato congelado

La rama de desarrollo partió de `193f6acaf826cfe69047863096b2af4f2f3811bb` y `main` de `a04e925b9fea426464742644943fd79bb4ed9550`. El PR #3 estaba abierto en borrador. C.1 registró F1–F4 en `398fd3956658122e97225104576ea4013a4dd92a`. Todas las pruebas instaladas de este informe usaron `dab1c5e47c059128683573c060bcf80fa783e8ba`, árbol del componente `1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. Se verificó el módulo principal servido por Core contra Git. Las luces y sensores de laboratorio eran fixtures.

El ZIP `dab1c5e` conserva 548 036 bytes, 48 archivos y SHA-256 `035051620111b44c2819bd24a3772dc5d5793d4d5c6560639f9c106ba1ffa1f1`. Verifiqué el CRC y comparé los 48 archivos byte por byte con Git. Los seis instaladores históricos anteriores conservan sus huellas, tamaños y CRC válidos. [Inventario de instaladores](candidate-integrity.md).

## Resultados por variante

| Variante | Resultado | Evidencia y límite |
| --- | --- | --- |
| D441-05/L03 | Parcial | Store de solicitudes de la integración con escritura fallida, mensaje pendiente, reparación deliberada confirmada sin retirar otro manual, desconexión real e incertidumbre, diagnóstico consultable. El contador de mensajes cubrió el socket original. Falta acreditar ausencia de reenvío sobre todos los sockets y descargar el diagnóstico técnico en ese recorrido. |
| D441-07/L02 | Parcial | Guardado gráfico de regla sencilla con conversión 75 % → raw 191 comprobado en el catálogo. La sonda consultó la fuente del diagnóstico mediante una etiqueta que no identifica de forma inequívoca la solicitud. La activación completa y las demás rutas del inventario quedan abiertas. |
| D441-08/L02 | Parcial | Plantilla de temperatura °C y 75 % → 191 en borrador. Aviso gráfico con 30 % → 77, 10,5 s, pulso, pausa configurada, simulación sin cambiar el estado Demo y ejecución confirmada. Falta comprobar toda la pausa y reanudación en ejecución. |
| D441-09/L03 | Parcial | El esquema de Options Flow instalado publicó las tres decisiones del modo. La prueba de envío devolvió HTTP 400 sin detalle de campo capturado en esa ejecución. Quedan abiertos la comparación con el formulario gráfico, la ruta de reglas y la regresión nueva de scripts YAML. |
| D441-10/L03 | Parcial | Dos guardados por raw mediante el Options Flow instalado, reabriendo cada formulario y comprobando los 12 valores de catálogo. Falta repetir el reinicio específico después de las ediciones por Options Flow y recorrer todos los formularios gráficos. |
| D441-12/L02 | Parcial | Seis magnitudes representadas desde estados de HA con decimales y unidades °C, °F, W, kW, % y kWh. El porcentaje de luz, prioridad 0–100 y transición en segundos se presentaron por separado. Falta comprobar límites y guardados en todos los controles del plan. |
| D441-15/L04 | Parcial | Alta, renombre con protección del borrador y baja con confirmación desde el panel. Se conservaron los IDs de la zona renombrada, el modo y su referencia en el script. Falta el guion completo con referencia nativa abierta durante cada mutación. |
| D441-16/L04 | Parcial | Comparación por Core y recarga normal. La tabla de selectores indica el estado de cada entorno y del borrador nativo. |
| D441-21/L03 | Fallida | El panel confirmó la eliminación aun cuando Core falló al persistir la ConfigEntry. Evidencia y reproducción en la sección siguiente. |
| D441-23/L05 | Parcial | NVDA anunció «Modos de iluminación» en Chrome sobre Core 2026.12.0. Queda por acreditar el recorrido completo, el borrador y el aviso de error con el lector. |

La base documental antes de C.2 acreditaba 15/25 casos y 68/78 variantes. Los ensayos parciales de C.2 tienen su propio registro y no elevan el nivel de acreditación de los recorridos incompletos. [Matriz de aceptación](acceptance-matrix.md) · [Resultados por ejecución](evidence/c2/catalog.json).

## Reproducción del laboratorio

Se usó una VM desechable independiente con HAOS 18.4 y Core 2026.12.2. El candidato se transfirió mediante CD de solo lectura a partir de `git archive` de `dab1c5e`. Los Core de la matriz se arrancaron de uno en uno en contenedores oficiales, con datos y perfiles de Chromium nuevos. Se usaron los puertos reenviados de loopback 18126 y 18127. El script de preparación requiere un entorno sin una cuenta existente. El instrumento comprueba el nombre de VM antes de operar y verifica la huella del módulo servido contra Git. Las pruebas de fallos solo son aplicables a la VM desechable.

- [Preparación de la VM y los contenedores](probes/haos-c2-fixture.sh)
- [Sonda Chromium y registro por variante](probes/haos-c2.mjs)
- [Retirada y huellas](evidence/c2/lifecycle.json) · [Manifiesto](SHA256SUMS.txt)

### Selectores nativos por Core

| Core | Perfil nuevo y navegación | Vista del selector antes y después de F5 |
| --- | --- | --- |
| 2026.11.0 | Comprobados | «Base C2 — Zona C2» siguió visible con el formulario abierto. F5 mostró «Base C2 — Nombre publicado C2». Conservó el ID y el script en disco. [Registro](evidence/c2/matrix-11-0.json) · [Captura](evidence/c2/native-2026.11.0.png). |
| 2026.11.2 | Comprobados | Mismo resultado de refresco y del ID, con artefacto de la versión exacta. [Registro](evidence/c2/matrix-11-2.json) · [Captura](evidence/c2/native-2026.11.2.png). |
| 2026.12.0 | Comprobados tras repetir el arranque con el contenedor solo | El selector abierto conservó el nombre anterior y el borrador nativo modificado en la otra pestaña. Se volvió deliberadamente al ID original antes de F5. La recarga normal mostró el nombre actualizado y se conservó el script persistido. [Registro](evidence/c2/matrix-12-0.json) · [Captura](evidence/c2/native-2026.12.0.png). |

El primer arranque de Core 2026.12.0 registró bloqueos de CPU del huésped, errores de inicialización de Demo y otras integraciones, HTTP 400 y pérdida de conexión. El entorno quedó operativo al detener el Core anfitrión de la VM y reconstruir el directorio desechable del contenedor. El ensayo de borrador realmente modificado se completó en 2026.12.0. Las dos versiones 2026.11 conservan la comprobación de script guardado, con la variante de borrador modificado aún abierta. [Matriz previa de compatibilidad](selector-compatibility.md).

### Lector de pantalla

Se inició Narrador en Windows y se abrió el panel instalado en un Chrome desechable. La captura de audio devolvió «Computer audio recording requires a model that supports audio input». Se preparó, además, NVDA portátil 2026.3.2, verificado contra la huella de su publicación. [NV Access](https://www.nvaccess.org/post/nvda-2026-3-2/).

Al abrir Modos desde el centro de administración, el registro de habla de NVDA confirmó «Modos de iluminación» en español de México. Se conserva únicamente ese fragmento del panel de pruebas. El recorrido completo con navegación, borrador y anuncio de error queda pendiente. [Fragmento de habla](evidence/c2/reader.json).

## Defecto bloqueante en D441-21/L03

En HAOS VirtualBox 18.4, Core 2026.12.2 y Chromium, una definición ficticia persistida seguía presente al cancelar la eliminación. Cancelar conservó el borrador. Cambiar la selección mientras el diálogo estaba abierto rechazó el intento y conservó el borrador `Borrador C2`. En un segundo intento deliberado se bloqueó únicamente la escritura de `core.config_entries` en el laboratorio. Core registró un error real al intentar reemplazar su archivo de almacenamiento. En esa misma operación, Smart LED Manager mostró «Modo eliminado correctamente», retiró el ID del catálogo en memoria y reportó la integración como lista.

El error observable es una confirmación de eliminación durable cuando Core solo aplicó la modificación en memoria. Si la escritura permanece fallida, un reinicio puede recuperar una configuración anterior. La operación normal de aceptar una revisión en memoria y el guardado posterior de Core suceden en momentos distintos. El flujo administrativo crea el recibo tras `async_update_entry` y el panel coteja el estado aplicado. Su comprobación `persistence_pending` corresponde al Store de solicitudes del coordinador y no detecta el rechazo posterior de escritura de `core.config_entries`. [Sonda](probes/haos-c2.mjs) · [Evidencia instalada](evidence/c2/faults.json) · [Captura de la confirmación](evidence/c2/delete-false-success.png).

La corrección requeriría decidir con el propietario qué garantía de persistencia puede ofrecerse mediante APIs compatibles de Home Assistant. Hasta poder conocer el resultado durable, la alternativa es mostrar una confirmación limitada a la revisión aplicada y un estado de guardado no confirmado, con consulta deliberada. Debe probarse el fallo real, el reinicio con el archivo previo, la preservación del borrador y la ausencia de repetición automática antes de aprobar una solución.

## OBS-D441-C-01 y alcance de C.3

C.3 se detuvo por el defecto de D441-21/L03. La vista en modo Conservar usa un deslizador deshabilitado construido a partir del raw del borrador, de la reserva temporal o del valor alternativo 255, lo que puede dar a entender que representa el brillo físico. La solución autorizada ocultaría ese porcentaje mientras esté seleccionado «Conservar brillo de la luz», mantendría `brightness: null`, la reserva exacta y el valor configurable de 100 % al desmarcar después de reabrir. La observación sigue abierta. Los binarios, el código del componente y el alcance de las aprobaciones físicas de `dab1c5e` permanecen ligados al árbol original.

Para una revalidación focalizada tras autorizar la reanudación, el propietario podrá usar una copia de un modo que admite brillo fijo. Puede comprobar 1 %, 50 %, 75 % y 100 %, marcar y desmarcar en el mismo borrador, guardar Conservar y reabrir, comprobar que 100 % se identifica como un valor configurable al desmarcar, alternar Apagada y 1 %, mantener y descartar un borrador, revisar la presentación móvil y verificar la persistencia después de recargar. La comprobación física se limita al cambio de color con conservación del brillo y a una activación habitual, salvo que otra modificación cambie el alcance. Las pruebas automatizadas deberán verificar por separado los seis raw históricos, los nombres accesibles, el foco, la ausencia de órdenes durante edición y simulación y las regresiones de avisos y reglas.

## CI de la consolidación documental

En C.1 se verificaron 391 pruebas Python por cada Core 2026.11.0, 2026.11.2 y 2026.11.3 con 87.68 % de cobertura de ramas. Frontend, Ruff y los validadores Hassfest y HACS/Marketplace terminaron satisfactoriamente. El evento `push` pasó también Chromium y browser_update. En el evento del PR fallaron esos dos trabajos de navegador. Chromium perdió el contexto durante una navegación del entorno de B.5 y browser_update registró una importación dinámica nativa de Home Assistant fallida junto al error del paquete antiguo que la prueba esperaba reproducir. La repetición de trabajos fallidos mediante el conector devolvió HTTP 403. Se mantienen esos resultados en el historial de CI.

[CI push de C.1](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49075827527) · [Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49075829195) · [CI del PR de C.1](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49075829188).

En local pasaron Ruff, las 44 pruebas Node y las comprobaciones de formato de Git. Los resultados Python con cobertura proceden de GitHub Actions en Linux. El historial de CI-01, CI-02 y CI-03 conserva la clasificación aceptada. El fallo de persistencia de la ConfigEntry se registró como defecto de producto independiente de esos antecedentes.

## Decisión pendiente

Abel debe decidir si autoriza abrir una corrección de la confirmación de borrado o si desea otro alcance antes de C.3. La aprobación física previa y la restauración tienen como referencia exclusiva `dab1c5e`. Los resultados de C.2 del laboratorio no implican una nueva aprobación física ni una aprobación integral de D.4.4.1-C. [Consolidación del propietario](owner-physical-results.md).

El diff de C.1 y C.2 abarca documentación, registros y capturas del laboratorio, la sonda y el aprovisionamiento reproducible bajo `docs/`. El componente, workflows, versión y ZIP instalable conservan los bytes del candidato original. [Diff del cierre](https://github.com/abel-smart-home/smart-led-manager/compare/193f6acaf826cfe69047863096b2af4f2f3811bb...feat/v0.1.0-alpha.3-c2).
