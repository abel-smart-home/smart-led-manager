# Smart LED Manager — C.2-R.2

Candidato funcional publicado `e18bdc14735d52d5b8c6e1c6687395e2400c071c`, árbol del componente `7921a73f24dad8ee8c368c8529464283af7fa0a6`, versión `0.1.0-alpha.3`. Pruebas del 14 de diciembre de 2026 en HAOS 18.4, Core 2026.12.2, VirtualBox y luz Demo. El [diff completo](C2-R2.diff) toma como base el SHA documental `6267dcf23ce470c4111fc787497ef56f5edd7fde`.

## Corrección

La eliminación desde la lista y el editor conserva el mismo diálogo y el mismo envío. El aviso «Modo retirado de la configuración actual» requiere un recibo del modo y la revisión aplicada con el ID ausente del catálogo. La segunda línea indica «Guardado permanente sin confirmar por Home Assistant». Al confirmarse la aplicación, el diálogo cierra y el foco avanza como antes. Las confirmaciones genéricas del editor usan «Cambios aplicados» con la misma aclaración. Si se editó el borrador durante el envío, se conserva la indicación de que quedan cambios posteriores.

Si el panel solo observa que el modo falta, sin el recibo que vincule la baja con ese intento, el resultado sigue incierto y se conserva el borrador. El panel reutiliza `_pendingMutation`, `_canWrite()` y la consulta de estado existente. Mientras el intento sigue pendiente, **Comprobar estado** vuelve a leer estado y catálogo con el mismo identificador. Puede consultarse cuando termina la lectura en curso y existe conexión. Internamente los conflictos de revisión y selección conservan sus rechazos. Otro borrado exige confirmación deliberada.

La confirmación de persistencia de ConfigEntry sigue fuera de las APIs disponibles. El panel no fuerza escrituras, modifica el almacenamiento, administra el fallo de Core ni exige reiniciar en un borrado ordinario. El Store de solicitudes, los servicios y Options Flow conservan su comportamiento.

## Inventario del diff

| Archivo | Justificación |
| --- | --- |
| `frontend/visual-editor-panel.mjs` | Usa texto de aplicación y aviso de persistencia. Mantiene el borrador ante un catálogo sin recibo y comunica incertidumbre al terminar una comprobación sin resultado. |
| `frontend/admin-views.mjs` | Textos ES/EN de retirada del modo. **Comprobar estado** queda deshabilitado mientras hay una lectura en curso o el panel está sin conexión. |
| `tests/frontend/visual-editor-model.test.mjs` | Verifica avisos ES/EN, ausencia de falso éxito, ID consultado, guardia de escrituras y borrador con modo presente y ausente. |
| `tests/frontend/ha-mode-deletion.mjs` | Actualiza las aserciones del aviso en Home Assistant y conserva las de cancelación, foco, conflicto, catálogo, avisos y dependencias. |
| `CHANGELOG.md` | Registra el cambio visible. |
| `docs/architecture.md` | Distingue opciones vigentes, revisión aplicada y persistencia. |
| `docs/roadmap.md` | Registra candidatura a auditoría y conserva los pendientes de C. |

## D441-21/L03 y regresión

| Comprobación | Resultado sobre el candidato |
| --- | --- |
| Lista, editor y cancelación | Aprobada en HAOS. Cancelar y Escape conservan el modo y el borrador. La eliminación de un modo inactivo recupera el foco en el siguiente control lógico. |
| Eliminación normal | Aprobada en HAOS. Un envío. La baja se observó en disco y el modo seguía ausente después de reiniciar Core. El aviso mantuvo la aclaración de persistencia. |
| Fallo real de ConfigEntry | Aprobada en HAOS para el criterio sin falso éxito. Core registró `Errno 21`. La revisión se aplicó en memoria, el panel advirtió guardado permanente sin confirmar y el modo reapareció luego del reinicio. Un envío. La consulta posterior observó el modo con recibo anterior ausente. |
| Desconexión antes del envío | Aprobada en HAOS. Cero tramas de eliminación, resultado incierto y borrador conservado. |
| Desconexión después del envío | Aprobada en HAOS. Una trama de eliminación y consultas por el ID original. Revisión aplicada, modo ausente, sin repetición automática. |
| Comprobar estado y guardia de escrituras | Aprobada en Node y corroborada por las lecturas de recibo en Chromium con HAOS. No aparece éxito si falta el recibo, con el modo presente o ausente. Un segundo intento mientras la mutación sigue pendiente queda bloqueado. |
| Conflictos | Aprobada en HAOS. Se rechazó una revisión obsoleta. Una nueva confirmación deliberada eliminó el modo y retiró su interruptor del registro. La regresión también rechazó un cambio de selección concurrente. |
| Activo, Apagada, avisos y dependencias | Aprobada en HAOS. Avisos guardados y ad hoc mantuvieron identidad y vencimiento. Scripts y automatizaciones de prueba quedaron intactos. |
| Confirmación genérica | Aprobada en HAOS al renombrar una zona y leer la revisión. La ruta compartida se comprobó también para reglas en Node, con textos ES/EN. El guardado nativo de Options Flow queda fuera del delta. |

Las comprobaciones de D441-21/L03 sobre este SHA quedan acreditadas en laboratorio. **D441-21/L03 conserva su clasificación histórica fallida sobre `dab1c5e`**. Las nueve variantes parciales, OBS-D441-C-01 y el cierre integral de C siguen abiertos. [Ensayo instalado](haos-d441-21.json) · [Fallo real y mensaje](haos-fallo-de-escritura.png) · [Conflicto e interruptor](haos-conflicto-e-interruptor.json) · [Regresión final](haos-regresion-final.json) · [Traspaso de avisos](haos-traspaso-avisos.json).

El primer intento de regresión instalada falló en `:focus`. El diagnóstico encontró **Cancelar** como elemento activo de su Shadow DOM mientras Chromium reportaba que el documento no tenía foco. Se habilitó el foco de página en DevTools. Una copia temporal de la sonda también leyó una expresión española con la codificación de Windows. La ejecución final usó UTF-8 y el archivo de prueba con todas sus aserciones, que aprobaron. Se conservan el [primer fallo](haos-d441-21.json), el [diagnóstico de foco](haos-conflicto-e-interruptor.json) y la [repetición satisfactoria](haos-regresion-final.json). Al reiniciar Core durante el ensayo de persistencia, una orden de lectura de consola llegó incompleta y se repitió solo esa lectura, antes de enviar el borrado inyectado.

## Comparación visual

| Evidencia | Antes | Después |
| --- | --- | --- |
| Home Assistant, escritorio claro | [SHA histórico](haos-before-desktop.png) | [Candidato](haos-after-desktop.png) |
| Componente en Chromium, escritorio claro | [WebSocket simulado](before-desktop.png) | [WebSocket simulado](after-desktop.png) |
| Componente en Chromium, móvil oscuro | [WebSocket simulado](before-mobile.png) | [WebSocket simulado](after-mobile.png) |

La comparación instalada usa la misma VM y perfil de navegador. Entre ambas capturas se borraron dos modos de prueba distintos. Las capturas simuladas usan el mismo catálogo para aislar el texto. La regresión comprobó el diálogo instalado en ambas dimensiones y temas. [Diálogo móvil oscuro instalado](haos-ref-10-mobile-dark.png) · [Diálogo de escritorio claro instalado](haos-ref-10-desktop-light.png) · [Foco después de la baja](haos-focus-after-inactive-deletion.png) · [Conflicto de selección](haos-selection-conflict.png).

Al preparar esta publicación, la sonda visual reprodujo las cuatro capturas con la misma huella SHA-256. Se conservaron los archivos originales. [Sondas](probes/README.md).

## Pruebas, Git y alcance físico

- Ruff, 46 pruebas Node y regresión DOM en Chromium aprobados. Pytest con ramas sobre Linux y Core 2026.12.2 dio **390 aprobadas, 1 omitida, 87,68 %**. En Windows la suite completa se detuvo al cargar `fcntl`. [Salida de pytest en la VM](pytest-linux.png) · [Identificación de la prueba omitida](prueba-python-omitida.md).
- El [PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3) sigue abierto en borrador. El candidato se publicó como avance directo de `6267dcf` en la rama existente. `main` conserva `a04e925b9fea426464742644943fd79bb4ed9550`. [Resultados de CI por evento](ci.md).
- Los 48 archivos del ZIP coinciden byte por byte con Git. Los dos módulos cambiados también coinciden con los servidos en HAOS. La copia de laboratorio de `controllers/rgb.py`, ajeno al cambio, usó CRLF. Su contenido coincide con Git al normalizar los saltos. Los 20 ZIP que existían en el directorio raíz conservaron sus huellas. [Integridad del instalador](integridad-instalador.json).
- Las pruebas físicas F1–F4 conservan el SHA en que se ejecutaron. El delta está limitado al frontend y a la interpretación de la confirmación. Los resultados Demo y de recarga no amplían la evidencia física sobre Zigbee, Matter Hub o Alexa. Para una revisión del propietario, el delta visible se concentra en F2, D441-17 a D441-21 y las confirmaciones de edición.
- Candidato para revisión independiente. La instalación del propietario y las etapas posteriores siguen sujetas a su autorización. [Instalación y reversión](Instalacion-y-reversion.md).

La VM desechable se apagó y se retiró. Se verificaron los dos puertos de loopback cerrados y el registro de las VM previas. [Ciclo de vida del laboratorio](ciclo-laboratorio.json).
