# Impacto, evidencia reutilizable y pendientes

## Cotejo del alcance

El diff de producción entre `6267dcf` y `e18bdc1` toca dos módulos de frontend. Los dos controles **Eliminar**, desde la lista y desde el editor, llegan al diálogo existente y a la misma mutación. `_pendingMutation`, `_canWrite()`, los recibos, los identificadores y la correlación de revisiones conservan su implementación. El cambio usa el estado en curso para decidir si se puede consultar y añade una función de texto para explicar la persistencia. El cotejo de Git confirma que el endpoint, `storage.py`, el esquema de ConfigEntry, el coordinador y los workflows conservan sus blobs. [Diff de producción y pruebas](C2-R2.diff).

La retirada se comunica con recibo, revisión aplicada y modo ausente. Sin recibo correlacionable se informa incertidumbre y se conserva el borrador, incluso si el catálogo ya muestra el modo ausente. **Comprobar estado** conserva el ID del intento disponible y lectura del estado y catálogo. La prueba de desconexión antes del envío registró cero tramas y conservó el borrador. Después del envío registró una trama, dos consultas de recibo y cero reenvíos. [Resultados instalados](haos-d441-21.json).

La prueba instalada recorrió los dos botones y el aviso de confirmación de borrado. El ensayo genérico renombró una zona, comprobó el aviso y verificó el valor aplicado. Las pruebas de editor cubren la rama compartida de reglas y el texto en español e inglés, incluido el guardado con cambios posteriores aún en borrador. Los formularios nativos de Home Assistant quedan fuera del cambio. [Regresión instalada](haos-regresion-final.json) · [Renombre y conflicto de revisión](haos-conflicto-e-interruptor.json) · [Pruebas de editor](https://github.com/abel-smart-home/smart-led-manager/blob/e18bdc14735d52d5b8c6e1c6687395e2400c071c/tests/frontend/visual-editor-model.test.mjs).

## Evidencia reutilizada y límites

| Fuente | Qué sustenta y en qué alcance |
| --- | --- |
| Investigación R.1 y pruebas históricas de escritura | Explican el alcance de la revisión aplicada, la pérdida del recibo tras reiniciar y el falso éxito de `dab1c5e`. R.2 repitió el reinicio normal y el fallo de escritura con parada ordenada sobre su propio SHA. SIGKILL sigue siendo evidencia de R.1 sobre el SHA histórico. |
| F1–F4 del propietario | Mantienen la aprobación física en el SHA original. El backend de brillo, entrega, priorización, dispositivos, Store y servicios conserva su identidad. La revisión del nuevo aviso y su interacción pertenece a R.2. |
| B.4 y DEC-D441-09/10 | La regresión instalada repitió cancelación, foco inicial y posterior, conflicto de selección, dependencias y traspaso acotado de avisos. Los historiales anteriores permanecen disponibles con su SHA y entorno. |
| Pruebas de C.1 y C.2 | Acreditan las funciones recorridas entonces y permiten contextualizar el resultado de Python. El cambio acotado se comprueba con la CI ordinaria del nuevo SHA y el ensayo instalado de R.2. |

Home Assistant sigue sin confirmar de forma durable la escritura de cada revisión. Si Core falla al escribir, un modo puede reaparecer al reiniciar. La lectura de un catálogo sin recibo no atribuye el resultado a una operación concreta. Las pruebas de este candidato usaron Demo, y la validación física nueva y el cierre integral de C quedan sujetos a revisión del propietario. [R.1](../r1/README.md) · [C.2 histórica](../laboratory-c2.md) · [Resultados físicos F1–F4](../owner-physical-results.md) · [Informe R.2](Informe-auditoria.md).

## Variantes parciales abiertas

| Variante | Evidencia aún necesaria |
| --- | --- |
| D441-05/L03 | Contar las tramas en todos los sockets y descargar el diagnóstico técnico durante la reparación del Store de solicitudes. El ensayo de R.2 trata de ConfigEntry. |
| D441-07/L02 | Confirmar la activación y el inventario de rutas de la regla con identidad inequívoca de la solicitud. |
| D441-08/L02 | Completar la pausa y reanudación del aviso en ejecución. |
| D441-09/L03 | Completar formulario gráfico, reglas y regresión de scripts YAML. El HTTP 400 de C.2 conserva su evidencia. |
| D441-10/L03 | Verificar el reinicio después de las ediciones raw de Options Flow y todos los formularios gráficos. |
| D441-12/L02 | Comprobar límites y guardados en todos los controles del plan. |
| D441-15/L04 | Completar el guion con referencia nativa abierta durante cada mutación. |
| D441-16/L04 | Completar el recorrido del borrador nativo y recarga normal por versión. |
| D441-23/L05 | Terminar con lector de pantalla el recorrido, el borrador y el aviso de error. |

D441-21/L03 conserva la clasificación histórica **fallida** en `dab1c5e` y el resultado de laboratorio **acreditado** en `e18bdc1`. C.3, OBS-D441-C-01, R.3 y las 72 horas de estabilidad quedan fuera de esta publicación.
