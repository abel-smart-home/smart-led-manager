# Alcance, comprobaciones futuras y revalidación

## Alcance exacto propuesto para C.2-R.2

Requiere autorización de implementación. El cambio funcional propuesto se limita a Eliminar modo del editor administrativo. Se utiliza la misma ruta de mutación, la revisión esperada, el bloqueo de selección y la deduplicación. El recibo solo añade `config_persistence: "unverified"` para `mode/delete`. Comprobar estado usa las dos rutas de lectura vigentes. La consulta queda separada de la carga normal del catálogo y de los borradores.

| Archivo | Cambio propuesto |
| --- | --- |
| `custom_components/smart_led_manager/visual_editor.py` | Señalar la falta de confirmación de persistencia en el recibo del borrado de modo. Mantener el registro por ID, revisión y huella de la solicitud. |
| `frontend/visual-editor-panel.mjs` | Conservar identidad y resultado del último intento en sesión. Separar envío, comprobación y cierre. Reutilizar el catálogo vigente para confirmar la siguiente acción, y preservar borrador, teclado y foco. |
| `frontend/admin-views.mjs` | Frases ES/EN y controles del diálogo existente y de consulta en la pantalla Modos. |
| `tests/test_visual_editor.py`, `tests/frontend/ha-mode-deletion.mjs` y pruebas Node enfocadas al flujo | Añadir aserciones sobre recibos y estados, lectura sin reenvío, borradores, foco y ausencia de falso éxito. Los casos de laboratorio y HA se especifican abajo. |

El alcance excluye otros textos de guardado, Options Flow, Store, servicios, coordinador, workflows, versión e instalador vigente. DEC-D441-09 conserva el traspaso acotado y DEC-D441-10 conserva el foco inicial en Cancelar y el siguiente control lógico tras el borrado. [Matriz completa](matriz-operaciones.md) · [Diff sin aplicar](propuesta.diff).

## Pruebas de la futura corrección

| Área | Aserciones mínimas |
| --- | --- |
| Aceptada y aplicada | Mismo ID de mutación, modo y revisión. Esperar runtime y catálogo consistentes. Mostrar guardado sin confirmar con disco sano. Continuar sin reiniciar y cerrar incluso con respuesta en curso o agotada. Prohibir falso éxito. Verificar recurso retirado por otra sesión y catálogo coherente sin recibo. |
| Fallos de almacenamiento | Inducir error real en el archivo de ConfigEntry sin bloquear el Store de solicitudes. Con Core parado, verificar la configuración previa exacta y cuidar la restauración antes del arranque. Repetir con apagado ordenado y interrupción inesperada. Cubrir el caso del Store de solicitudes por separado. |
| Red y consulta | Cortar el socket antes y después del envío. Contar las tramas en todos los sockets. Verificar recibo y revisión por lecturas explícitas. Cero reenvíos en reconexión, recarga o consulta. Contrastar caducidad del recibo y reinicio de proceso. |
| Catálogo concurrente | Otra pestaña cambia opciones, cambia selección o retira el modo. La consulta usa la revisión actual sin sobrescribir cambios ajenos. Nuevo borrado solo tras confirmar la selección y la revisión vigente. |
| Borrador y foco | Cancelar y Escape devuelven foco. Con incertidumbre o rechazo, el editor conserva el texto y sus diferencias. Probar Cerrar sin borrador, conservar con borrador y descartar solo mediante decisión expresa tras confirmar aplicación. Escape conserva el borrador incluso durante la consulta. Tras retirar el modo, enfocar el siguiente control lógico. Probar avisos accesibles con lector dedicado, español e inglés, responsive y ambas paletas. |
| Modo e interruptores | Inactivo, activo con alternativa, Apagada y enmascarado. Eliminar retira solo su intención; el interruptor opcional desaparece únicamente conforme al catálogo aplicado. Verificar ciclo tras reinicio y scripts y automatizaciones conservados, con error comprensible para referencia realmente ausente. |
| Prioridad y avisos | Aviso guardado y ad hoc compatible conservan identidad, destino, prioridad y reloj independiente durante recarga. La expiración sigue vigente. Consultar jamás envía órdenes ni restaura una instantánea. Conservar garantías de límites de comunicación. |
| Plataforma | Ejecutar las pruebas del candidato autorizado y comparar API, Opciones, interfaz y arranque en Core 2026.11.0/2/3, 2026.12.0/2 según su alcance. Capturar la UI real al tamaño de las referencias. Registrar fallos y limitaciones por versión. |

R.1 revisa estas pruebas a nivel de diseño. El criterio original de D441-21 exige cancelar sin cambios, gestionar conflictos con actualización y confirmación, ausencia de falso éxito y de repetición automática, y recuperar el foco. D441-21/L03 sigue fallida. R.2 debe demostrar el criterio completo con el fallo de escritura inyectado. Las pruebas previas y sus aserciones se conservan. [Criterio original](../../acceptance-criteria.md).

## Evidencias físicas y validación focalizada

- F1–F4 siguen acreditadas en su alcance exclusivamente sobre `dab1c5e`. El nuevo resultado es de laboratorio y no reemplaza la revisión física ni la aprobación integral. F4-06 continúa no reproducida sin medición de tráfico Zigbee. [Registro del propietario](../owner-physical-results.md).
- Cuando se autorice y exista un candidato, usar una copia temporal de un modo inactivo, una luz autorizada y un respaldo. Cancelar, verificar borrador, eliminar, leer el mensaje y consultar. Tras un reinicio ordenado, comprobar el catálogo, otro modo y un script ya identificado. Si la corrección cambia la lógica efectiva de borrado, revisar también modo activo, aviso superpuesto, interruptor y referencias creadas para la prueba. Una solución de catálogo nuevo tendría una validación distinta y más amplia.
- La inyección de fallos, los recuentos WebSocket, la concurrencia y las pruebas de restauración de ConfigEntry corresponden al laboratorio. La revisión visual y física sigue pendiente del propietario para cualquier candidato futuro.

## Nueve variantes que siguen abiertas

| Variante | Retomar solo lo pendiente |
| --- | --- |
| D441-05/L03 | Reutilizar fallo, reparación y reconexión ya observados en el Store de solicitudes. Completar contador de todas las conexiones y descarga de diagnóstico técnico en ese mismo recorrido. |
| D441-07/L02 | Verificar la activación de la regla simple con identificación por ID de solicitud, cubrir las ramas numéricas, continua avanzada, horario y casos temporales restantes del inventario. |
| D441-08/L02 | Completar pausa y reanudación en ejecución por luz, expiración y regreso. Conservar plantillas y controles ya comprobados. |
| D441-09/L03 | Cerrar primero la atribución del HTTP 400. Completar controles nativos gráficos de modo y reglas, y la regresión de scripts YAML y acciones históricas con valores raw. |
| D441-10/L03 | Pasar por edición nativa gráfica y verificar reinicio tras cambios no relacionados con los seis raw ya ejercitados por Options Flow. |
| D441-12/L02 | Verificar validación y persistencia de extremos y decimales de tiempo, prioridad y magnitudes. Reutilizar la planilla de seis unidades. |
| D441-15/L04 | Repetir alta, renombre y baja con selector nativo abierto y borrador o referencia previa, conservando IDs. |
| D441-16/L04 | Ejercitar borrador nativo modificado en Core 2026.11.0 y 2026.11.2. Mantener la recarga normal ya acreditada y la evidencia del borrador en 2026.12.0. |
| D441-23/L05 | Completar cinco secciones, Volver e Inicio, estado de guardado, borrador, foco y anuncio de rechazo con lector dedicado. Reutilizar únicamente el anuncio registrado. |

## Decisiones y trabajo pendientes

1. Autorizar la implementación focalizada y el plan de revalidación de R.2. La elección conceptual de B ya quedó aceptada.
2. Someter el nuevo candidato a revisión independiente y del propietario, conservando D441-21/L03 fallida en el candidato original. Registrar cada resultado futuro con su SHA y evidencia.
3. Decidir separadamente si se amplía el tratamiento a otras confirmaciones del panel o se conserva el recibo fuera de sesión. C.3 y la observación visual de brillo siguen detenidas.
