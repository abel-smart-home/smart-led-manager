# C.3 · Corrección visual de «Conservar brillo»

OBS-D441-C-01 quedó registrada en F1-05-A sobre `dab1c5e`. La tira conservó el brillo al cambiar de color. El editor mostraba un deslizador deshabilitado con un valor derivado del borrador o del valor alternativo de 100 %, cuando el modo carecía de brillo configurado. [Resultado del propietario](../owner-physical-results.md) · [Hallazgo de C.2](../laboratory-c2.md#obs-d441-c-01-y-alcance-de-c3).

Con **Conservar brillo de la luz** marcado, la sección muestra **Brillo**, **Sin modificar** y la ayuda «Cada luz mantiene su brillo al activar este modo». El deslizador y la escala salen del formulario y del recorrido de teclado. La vista previa se identifica como ilustrativa y sin brillo configurado. Con la casilla desmarcada reaparecen el porcentaje y el deslizador de 1 a 100 %, con una ayuda que explica qué valor aplicará el modo.

El editor reutiliza la reserva exacta del mismo borrador y recupera el foco en la casilla al alternarla. Si se reabre un modo guardado con brillo nulo, al desmarcar se ofrece 100 % (raw 255), como antes. El modo conserva `brightness: null` mientras la casilla siga marcada. La vista ilustrativa se genera a partir del borrador y su intensidad no depende del estado de una luz.

El candidato funcional es `2a530a0814b6e6efb33f54078d75a0d322bd133c`, con árbol del componente `74b60b7a69a178c9c33e124276467a7ad965206f`. El ZIP contiene 48 archivos cotejados byte por byte con Git. [Diff completo respecto a R.3](https://github.com/abel-smart-home/smart-led-manager/compare/a0de69ebdff2d4efce1ad9c7faba45662802123e...2a530a0814b6e6efb33f54078d75a0d322bd133c) · [Integridad del instalador](integridad-instalador.json).

## Archivos del componente y pruebas

| Archivo | Cambio |
| --- | --- |
| `frontend/admin-views.mjs` | Textos en español e inglés y vista previa del modo sin usar el valor reservado del borrador. |
| `frontend/rule-controls.mjs` | Resumen sin control de rango en el modo que conserva brillo. Ayuda con asociación accesible al rango cuando sí aplica un valor. |
| `frontend/visual-editor-panel.mjs` | Retira el valor reservado de la interfaz de renderizado. El alternado sigue usando `_configuredModeBrightness`. |
| `tests/frontend/brightness.test.mjs` | Verifica presentación en español e inglés, rango y diferencia entre mínimo, conservar y apagada. |
| `tests/frontend/ha-panel-brightness.mjs` | Verifica foco, guardado, reapertura, descarte, precisión de los seis raw, cambio de color con brillo nulo y simulación sin órdenes. Conserva la regresión de reglas y avisos. |

## Impacto

| Evidencia | Vigencia |
| --- | --- |
| R.2 | La consulta del recibo, la revisión aplicada y los avisos de persistencia conservan su código. La regresión instalada usa la prueba de eliminación existente. |
| R.3 | El cambio se limita a la presentación de brillo en el editor de modos. Las nueve variantes de laboratorio conservan su evidencia y sus SHA. La prueba focalizada vuelve a recorrer las superficies afectadas. |
| F1–F4 | Conservan su resultado y alcance sobre `dab1c5e`. La campaña complementaria R.2/C.3 aprobó 10/10 comprobaciones sobre `2a530a0`, incluida la conservación exacta del brillo al cambiar de color. [Aprobación de Abel](aprobacion-propietario.md). |

La conversión de porcentajes, el formato de almacenamiento, ConfigEntry, el motor, los formularios nativos, los servicios y la exposición a voz conservan sus contratos. La superficie compartida de reglas y avisos conserva el mismo control porcentual.

[Comparación visual antes y después](comparacion-visual.md) · [Pruebas y CI](pruebas.md) · [Matriz histórica de aceptación](../acceptance-matrix.md) · [Instalación, reversión y recorrido del propietario](instalacion-y-validacion.md).
