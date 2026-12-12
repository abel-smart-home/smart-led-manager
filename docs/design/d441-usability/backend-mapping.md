# Correspondencia técnica — referencia, no implementación

Base: HEAD 861a3dcc, componente `custom_components/smart_led_manager/`. Los símbolos son puntos de inspección, no prescripción de arquitectura nueva.

| Superficie | Código revisado | Contrato |
|---|---|---|
| Diagnóstico | `frontend/settings-views.mjs` (`diagnosticsForm`, `requestName`), `frontend/visual-editor-panel.mjs`, `visual_editor.py` (`websocket_admin_diagnostics`, require_admin) | Snapshot redacted; `runtime.requests`, `request_decisions`, `winners`, `mode_catalog`, `delivery`, `history`; render por tipo/origen y destino; no inferir control por color. |
| Liberación | `services.py`, `coordinator.py:async_set_manual_override` | `enabled:false`, targets de una sola luz; cancela `manual:<target>` y `manual:detected:<target>` mediante operación existente. Reevaluar y volver a consultar snapshot. |
| Brillo modo | `frontend/admin-views.mjs`, `visual-editor-panel.mjs` | Ya muestra 1–100; controlar raw y estado null, no reconstruir raw si intacto. |
| Plantillas | `frontend/plan-views.mjs`, `visual-editor-panel.mjs` | Ya existen porcentajes; inventariar todas las rutas y preview. |
| Reglas/avisos avanzados | `frontend/visual-editor-panel.mjs` | Campo numérico 1–255; conservar el modelo interno. |
| Formularios nativos | `config_flow.py` | Modos y reglas estado/numérica/evento usan selectores 1–255. Revisar defaults, formularios, cancelación y conservación exacta del valor. |
| Acciones | `services.yaml`, `services.py` | Campos brightness 1–255 en activate/notify/set_scene/set_manual_override; comprobar nombres y todos los consumidores contra HEAD. No alterar rango/semántica. Posible brightness_pct requiere revisión. |
| Metadatos | `services.py:async_update_mode_schemas`, `async_update_notice_schema` (confirmar nombre exacto), `async_set_service_schema` | Etiquetas y valores ID; validar hooks de catálogo, lifecycle y servidor vs navegador. |
| Tarjeta | `frontend/admin-views.mjs:modeGroups`, `visual-editor-panel.mjs` | Añadir acción por ID explícito; handler actual depende de contexto de edición. No copiar sin corregir contexto. |
| Eliminación | `visual_editor.py:smart_led_manager/admin/mutate`, operación delete, revisión y require_admin; config flow equivalente | Mutación autorizada, persistencia, reconciliación catálogo/coordinador, identidad y entidad opcional; no borrar dependencias externas. |

## Garantías a comprobar antes de proponer implementación
- Revisar autorización de escritura del servicio manual en contexto panel admin: no confiar solo en ocultación UI. Si hace falta nueva ruta admin, presentarla para aprobación, reutilizar la operación interna. No ampliar permisos.
- `async_set_manual_override` cancela dos IDs en secuencia; estudiar fallo parcial, persistencia y relectura. No prometer atomicidad no existente. Diferenciar fallo, resultado incierto y confirmado; si se elimina solo una solicitud, informar estado real y ofrecer reintento consciente. No llamar al controlador ni a `light.turn_on/off` directamente.
- Identidad estable y revisión de catálogo en diálogos; tras conflicto revalidar y solicitar nueva confirmación; no autorizar por nombre.
- Conversión raw/porcentaje en capa de presentación/entrada, no en motor; no truncar datos al guardar campos ajenos, ni cambiar YAML heredado.
- Mantener registro diagnóstico descargable con redacción, datos de envío distintos de intención, estados actuales y actividad histórica.
- Base CI: 339 pruebas Python por Core 2026.11.0/.2/.3, cobertura ramas 86,90%, 21 frontend, Ruff, Chromium, browser_update, Hassfest, HACS/Marketplace. Core 2026.12.0 es entorno físico y variante de investigación adicional, no afirmar que ya integra matriz oficial.

Fuera del alcance documental: ejecutar pruebas funcionales nuevas, modificar servicios, frontend, workflows, dependencias, manifest, almacenamiento o código. No presentar este mapeo como implementación realizada.
