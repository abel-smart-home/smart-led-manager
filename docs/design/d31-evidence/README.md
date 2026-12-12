# D.3.1 · Evidencia de Core y comparación visual

Las capturas corresponden a Core 2026.11.3 con el componente del SHA
`17e73308eb29b61f9bef5d37e55218c78e9ff976`. Chromium usó 1280×900 en tema
claro y 390×844 en oscuro. [Referencias v1.3.2](../d31-reference/README.md) ·
[Artefacto verificado de CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47213950666/artifacts/15778397054).

| Vista | Escritorio claro | Móvil oscuro | Comparación con v1.3.2 |
| --- | --- | --- | --- |
| Editor del modo apagado | [Captura](desktop-d31-mode-off.png) | [Captura](mobile-d31-mode-off.png) | Dentro de Iluminación se muestra el selector Encendida o Apagada, la explicación de prioridad y la tira sin halo. Las opciones reales de zona incluyen el nombre «Sala Demo». Se usa el tema de Home Assistant. |
| Selector de script nativo | [Captura](desktop-d31-native-off.png) | [Captura](mobile-d31-native-off.png) | La acción nativa muestra «Apagado de prueba — Sala Demo» y conserva el ID. Home Assistant usa un panel lateral en escritorio y una hoja inferior en móvil. En la maqueta la secuencia y los controles de simulación sirven de ejemplo. |
| Aviso superior durante Apagada | [Captura](desktop-d31-notice-wins.png) | [Captura](mobile-d31-notice-wins.png) | El panel real conserva Activo y muestra Enmascarado mientras Core enciende la luz Demo por el aviso. Al vencer, la luz regresa a `off`. El HTML representa ese intervalo mediante una tira roja en el ejemplo ilustrativo. |

La vista de Opciones de Home Assistant usa un selector booleano nativo
«Iluminación encendida». El panel presenta las dos alternativas con texto.
Ambos guardan el mismo campo y conservan los ajustes válidos del efecto
al editar un modo apagado. El botón Guardar conserva el flujo de D.3
y la confirmación llega después de aplicar la revisión real.

El trabajo `browser_update` restauró copias de configuración separadas para
D.3 y D.3.1 sobre Core 2026.11.3. El mismo perfil de Chromium conservó los datos
y volvió a mostrar la definición y selección de Apagada al restaurar D.3.1.
[Registro de actualización y reversión](upgrade.json).

El laboratorio independiente de VirtualBox usó HAOS 18.4, Core 2026.11.3
y una luz Demo. Cada instantánea completa reunió la configuración con su
componente compatible. [Registro del laboratorio](virtualbox.json).

El seguimiento del 4 de diciembre compara el SHA de las incidencias con
la corrección instalable. Incluye el arbitraje de la regla booleana, cinco
cambios de ganador con animaciones y avisos, la recuperación de las dos
zonas Demo, el intervalo entre órdenes después de recargas y una recarga
durante Parpadeo. [Registro comparativo](virtualbox-incidents.json) ·
[Diagnóstico y resultados](../../haos-test-plan.md#diagnóstico-técnico-de-las-incidencias).

## Archivos modificados

| Área | Archivos |
| --- | --- |
| Modelo y formulario nativo | `modules/modes.py`, `config_flow.py` y `translations/{en,es,es-419}.json` del componente |
| Panel | `frontend/admin-views.mjs` y `frontend/visual-editor-panel.mjs` |
| Automatización de pruebas | `tests/test_{controller,ha_integration,modes,temporal}.py`, `tests/frontend/ha-{browser,upgrade}.mjs` y `.github/workflows/ci.yml` |
| Documentación | `CHANGELOG.md`, `docs/actions.md`, `docs/architecture.md`, `docs/roadmap.md`, `docs/haos-d31-checks.md`, `docs/haos-test-plan.md`, `docs/design/README.md`, `docs/design/d31-reference/` y `docs/design/d31-evidence/` |

## Aprobación del propietario

El 4 de diciembre de 2026, el propietario aprobó la revisión funcional y
visual de `f49def6ca81fae05d1a665a49a5f3fc57580bb96` en HAOS VirtualBox
con Core 2026.11.3 y luces Demo, sin observaciones adicionales. Las
capturas de esta carpeta conservan el SHA histórico indicado al inicio.
El registro comparativo describe la verificación técnica de la corrección.
D31-10 sigue pendiente con Matter Hub y Alexa reales.
[Resultados definitivos del propietario](../../haos-test-plan.md#resultados-definitivos-del-propietario-en-d31).
