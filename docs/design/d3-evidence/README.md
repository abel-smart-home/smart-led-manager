# D.3 en Home Assistant Core · Comparación visual

Capturas de la integración instalada en Core 2026.11.3 con Chromium,
a 1280×900 en claro y 390×844 en oscuro. Revisión del componente
`657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`.
[Referencias originales v1.3.1](../d3-reference/README.md) ·
[Capturas originales de la ejecución](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47028366680/artifacts/15682278914) ·
[Registro de actualización y reversión](upgrade.json).

| Vista | Escritorio claro | Móvil oscuro | Comparación con v1.3.1 |
| --- | --- | --- | --- |
| Control desde Home Assistant | [Guía cerrada](desktop-d3-guide-closed.png) · [Guía abierta](desktop-d3-guide-open.png) | [Guía cerrada](mobile-d3-guide-closed.png) · [Guía abierta](mobile-d3-guide-open.png) | Después de la vista previa de iluminación y antes de Opciones avanzadas. La guía se abre a petición y muestra el modo guardado «Cine — Oficina», de la instalación de prueba. En la referencia se muestra «Cine — Sala». Se usan tipografía, colores y navegación de Home Assistant. |
| Ejemplo del script | [Ejemplo abierto](desktop-d3-guide-example.png) | [Ejemplo abierto](mobile-d3-guide-example.png) | Se abre dentro de la guía con el nombre guardado. Resume las acciones nativas y explica que el modo queda seleccionado al terminar el script. |
| Interruptor opcional | [Nombre y aliases](desktop-d3-switch-aliases.png) | [Nombre y aliases](mobile-d3-switch-aliases.png) | El orden de los controles sigue la referencia. La ficha del alias tiene una acción de quitar y foco visible. El modo existente conserva **Eliminar modo**, parte del editor aprobado anterior. |
| Acción de script | [Script nativo](desktop-d3-native-script.png) | [Script nativo](mobile-d3-native-script.png) | La acción usa el editor nativo. Home Assistant muestra un panel lateral en escritorio y una hoja inferior en móvil. La maqueta representa una secuencia ilustrativa con más acciones. |
| Acción de automatización | [Automatización nativa](desktop-d3-native-automation.png) | [Automatización nativa](mobile-d3-native-automation.png) | El mismo catálogo aparece en **Entonces hacer**. Está disponible con y sin interruptor. |
| Liberar modo por zona | — | [Acción por zona](mobile-d3-native-release.png) | El editor nativo omite el modo al desmarcar la casilla. Envía el ID de zona y recalcula la iluminación vigente. [Comprobación de Chromium](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47028366680/job/143986821022). |

El panel conserva los selectores reales, el flujo de guardado, las pantallas
previas y la vista previa de la tira. Options Flow presenta los campos del
interruptor con controles nativos y un campo de texto múltiple para los
aliases. Sus datos pasan por la misma validación que el panel.

## Archivos de implementación

| Área | Archivos |
| --- | --- |
| Catálogo, ciclo de vida y ajustes | `services.py`, `__init__.py`, `modules/modes.py`, `config_flow.py`, `switch.py` y `visual_editor.py` |
| Vista del modo y textos | `frontend/admin-views.mjs`, `frontend/visual-editor-panel.mjs` y `translations/{en,es,es-419}.json` |
| Pruebas | `tests/test_ha_integration.py`, `tests/test_runtime_surfaces.py`, `tests/frontend/ha-browser.mjs`, `tests/frontend/ha-browser-session.mjs`, `tests/frontend/ha-upgrade.mjs` y `.github/workflows/ci.yml` |
| Documentación | `CHANGELOG.md`, `docs/{actions,configuration,roadmap,haos-d3-checks,haos-test-plan}.md`, `docs/design/{README,backend-mapping}.md`, referencias y capturas de D.3 |

Las capturas reflejan un laboratorio Core y forman parte de la revisión
técnica. El propietario aprobó la validación visual de esta revisión en
HAOS VirtualBox con Core 2026.11.3 el 3 de diciembre de 2026.
[Registro del propietario](../../haos-test-plan.md#resultados-del-propietario-en-d3).
