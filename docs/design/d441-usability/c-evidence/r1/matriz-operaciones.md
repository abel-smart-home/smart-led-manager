# Alcance de la causa compartida

Inspección estática del candidato congelado `dab1c5e47c059128683573c060bcf80fa783e8ba`. La ruta de mutaciones del panel registra un recibo después de `async_update_entry`. El panel comprueba que el coordinador aplicó la revisión y que el catálogo coincide. Las mutaciones genéricas notifican «Configuración guardada.» / “Configuration saved.” mediante `_confirmMutation`, sin confirmación durable. Si quedan cambios nuevos en el borrador, el mensaje particular de esa rama habla de **aplicación** del envío anterior. En la eliminación de modos, el mensaje específico era «Modo eliminado correctamente.» y la reproducción acreditó que podía reaparecer tras reiniciar. [Confirmación del panel](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/frontend/visual-editor-panel.mjs#L633) · [Ruta y recibo](https://github.com/abel-smart-home/smart-led-manager/blob/dab1c5e47c059128683573c060bcf80fa783e8ba/custom_components/smart_led_manager/visual_editor.py#L1029) · [Evidencia instalada](reproduccion.md).

| Operación | Ruta | Confirmación de aplicación | Garantía engañosa y evidencia |
| --- | --- | --- | --- |
| Crear modo | `admin/mutate`, `mode/create` | Recibo y revisión, genérica | Texto de guardado verificado en código. Mecanismo compartido. |
| Editar modo | `admin/mutate`, `mode/update` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Eliminar modo | `admin/mutate`, `mode/delete` | Recibo, revisión y modo ausente, específica | **Defecto reproducido** con fallo de escritura y reaparición tras parada ordenada y SIGKILL. |
| Crear zona | `admin/mutate`, `zone/create` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Renombrar o editar zona | `admin/mutate`, `zone/update` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Eliminar zona | `admin/mutate`, `zone/delete` | Confirmación previa del navegador. Luego recibo y revisión, genérica. | Texto posterior verificado. Mecanismo compartido. |
| Crear regla | `smart_rules/mutate`, `create` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Editar regla | `smart_rules/mutate`, `update` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Eliminar regla | `smart_rules/mutate`, `delete` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Crear aviso guardado | `smart_rules/mutate`, `create` con tipo `notice` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Editar aviso guardado | `smart_rules/mutate`, `update` con tipo `notice` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Eliminar aviso guardado | `smart_rules/mutate`, `delete` por ID del aviso | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Duplicar o alternar una regla o aviso | `smart_rules/mutate`, `duplicate/toggle` para las operaciones expuestas por cada lista | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Guardar preferencias | `admin/mutate`, `save` para `priorities`, `recovery`, `general`, `lights` | Recibo y revisión, genérica | Texto verificado. Mecanismo compartido. |
| Options Flow, incluida eliminación nativa | Flujo de Core, `OptionsFlowManager.async_finish_flow` y `async_update_entry` | Finalización del flujo nativo. Sin recibo del panel. | Comparte el mecanismo de escritura. Una confirmación engañosa en el formulario nativo es una hipótesis pendiente de verificar. |
| Editor numérico de compatibilidad | WS `rules/save`, llamada directa a `async_update_entry` | Respuesta de la ruta antigua. El panel actual guarda vía `smart_rules/mutate`. | Comparte el mecanismo de escritura. Consumidores externos y sus textos sin determinar. |
| Activar/desactivar modo, liberar manual, reparar Store de solicitudes | `admin/mode`, `admin/release_manual` y acciones | Coordinador y, según operación, Store de solicitudes | Fuera de este defecto de confirmación de ConfigEntry. |
| Ejecutar un aviso o previsualizar | `notices/run`, `notify` y rutas `preview` | Ejecución temporal o simulación | Fuera de este defecto de guardado de opciones. |
| Consultar diagnóstico, estado o catálogo | `admin/diagnostics`, `editor/status`, `admin/get`, `smart_rules/get` | Lectura del estado disponible | Fuera de este defecto como acción de escritura. La lectura puede reflejar memoria. |

Solo se reprodujo el fallo en la eliminación de modos. La inspección identifica confirmaciones de guardado engañosas y conocidas en las rutas genéricas indicadas. Todas siguen fuera de la corrección focalizada propuesta para R.2. El historial de C.2 mantiene su clasificación y la decisión sobre otras operaciones requiere autorización independiente. [Alcance de R.2](alcance-pruebas.md).
