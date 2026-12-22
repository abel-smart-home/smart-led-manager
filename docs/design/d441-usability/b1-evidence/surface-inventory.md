# Inventario de superficies de B.1

Auditoría de la base `09ceded3`. El catálogo y la validación de Home
Assistant conservan el entero de 1 a 255. El formulario de modos admite
además brillo sin configurar. Los porcentajes son una propiedad del panel.

| Superficie y entrada | Control y valor original | Borrador y cambio de B.1 | Comprobación |
| --- | --- | --- | --- |
| Listado por zona, `modeGroups` | Etiqueta calculada con redondeo local, admite luz apagada y null | Lectura compartida y etiqueta independiente para conservar brillo y Apagada | Modos con raw 127, ausencia y apagado |
| Modos, `_editAdmin` → `modeForm` | Deslizador 1–100, nuevo 128, null u omisión conservan brillo. Desmarcar Conservar brillo escribía 255 | Preservar raw original al volver al porcentaje inicial. Reservar raw del borrador al marcar. Si no hay reserva, desmarcar sigue el default 255. `turn_on` conserva su valor independiente | Extremos, null, reapertura, ida y vuelta, guardados repetidos, Apagada y foco |
| Regla sencilla por estado, `_create` → `_renderEditor` | Número 1–255, nuevo 255. El normalizador histórico aplica 255 si se omite | Control común y etiqueta %. El nombre, el color, el estado y las esperas se editan sin cambiar brillo | Mutación del editor y comparación del raw en el catálogo |
| Numérica fija, interpolada y por rangos, `_renderOrigin` y `_renderNumeric` | Número 1–255 en el editor completo, nuevo 255. Puntos en unidad de la fuente | Mismo control en las tres rutas. No convertir umbrales, histéresis ni mínimo de cambios | Cambios de modo numérico y puntos; unidades de fuentes |
| Eventos de entidad, bus y dispositivo, `_renderTrigger` | El valor de brillo 1–255 pertenece a la acción común, nuevo 255. Evento nuevo de 5 s | Un control compartido. Mantener disparadores y políticas temporales D.2 | Evento y transición de entidad; recorrido común y regresión de disparadores |
| Continua avanzada, `_renderEditor` | Número 1–255, nuevo 255. Vista previa de condiciones | Porcentaje sin cambios en árbol, destinos ni arbitraje | Condiciones, simulación y guardado. REF-D441-07 |
| Horarios y continua simple, `renderPlan` | Deslizador 1–100, nuevo 255. Edición avanzada reutiliza el mismo borrador | Misma conversión y referencia al original al pasar al editor completo | Cambio de vista con raw 254 y regreso a 100 % |
| Temperatura, humedad, potencia, energía, presencia y seguridad, `_renderTemplate` | Deslizador 1–100, nuevo 255. Umbrales y unidad nativa conservados | Conversión única, mismo borrador al abrir Edición avanzada | Seis entradas y sus unidades. REF-D441-14 |
| Avisos guardados, `renderPlan` | Deslizador 1–100, nuevo 204, duración 5 s. Brillo positivo | Preservar 204 y la intención del borrador; simulación D.2 con el valor presentado | Catálogo, simulación sin órdenes, recarga. REF-D441-08 |
| Vistas previas de modos, reglas y avisos | Intensidad CSS derivada del borrador. Los sensores dinámicos eligen su color con la lógica existente | Usar intensidad coherente con el control. En modo Conservar, mostrar una intensidad ilustrativa identificada. Apagada conserva su muestra propia | Guardado independiente, foco, simulación y control por teclado. REF-D441-04/05/06 |
| Diagnóstico y datos técnicos | Diagnóstico carece de control gráfico de brillo. Datos técnicos exponen raw | Se conservan lectura y descarga | Inspección de `diagnosticsForm` y diff |
| Ajustes nativos y acciones YAML | `config_flow.py`, `services.py`, `services.yaml` conservan el contrato histórico | DEC-D441-05 y 06 siguen en B.2 | Regresión y diff |

El intervalo entre órdenes ya está etiquetado en segundos. Renovamos
las etiquetas de transición, duración del ciclo y prioridad donde el
formulario aún no declara la unidad o el intervalo. Los controles de
duración, retardos, unidad del sensor y protección de red mantienen sus
rangos, pasos, valores y validación.
