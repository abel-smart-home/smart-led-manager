# Auditoría de estabilización D.4.1

El alcance aprobado el 4 de diciembre de 2026 cubre preparación, auditoría
y correcciones reproducibles en laboratorio. El punto de partida es
`f49def6ca81fae05d1a665a49a5f3fc57580bb96`, con HEAD documental
`74560069cf7b698a7036b0760952290c3d3c0728` y árbol del componente
`0b28990c08e9b7e6c0103a09f6fad19ca6c456f4`. La huella del ZIP
aprobado coincide con
`702468e1b2e9d07b3c1781114ab6876bcd686731886de9f7d65c8b5e94faea11`.
El candidato D.4.1 conserva la versión `0.1.0-alpha.3`.
[Aceptación D41-01 a D41-10](haos-d41-checks.md).

## Hallazgos reproducidos

| ID y ubicación | Comportamiento y riesgo | Reproducción y evidencia | Corrección, regresión y estado |
| --- | --- | --- | --- |
| D41-F01 · Alta · `models.py`, `Request.from_dict`, `LightCommand.from_dict`, `AnimationSpec.from_dict`; `coordinator.py`, `async_initialize` | Los tipos incorrectos se convertían implícitamente. Un `turn_on` textual con valor «false» se interpretaba como encendido. Un registro transitorio copiado en el Store podía entrar en la restauración. | Inyectar tipos incorrectos en las solicitudes y mezclar un registro inválido de prioridad alta con un apagado persistente válido. `test_stored_request_rejects_ambiguous_json_scalar_types` falló con la base. | Validar los tipos serializados y descartar solicitudes transitorias durante la restauración duradera. Se conservan los valores opcionales de los formatos históricos y los vecinos válidos. Regresiones en `test_models.py` y `test_startup_restores_safe_neighbours_of_corrupt_storage`. Corregido en el candidato. |
| D41-F02 · Alta · `storage.py`, `SmartLEDStorage.async_load`; `__init__.py`, `async_setup_entry` | Un envoltorio inválido se propagaba como excepción genérica. Un contenido semánticamente incompatible se interpretaba como vacío y podía sobrescribirse en una descarga posterior. | Cargar JSON válido con una estructura incompatible, sin versión o con una versión posterior. El caso de estructura incompatible y el del envoltorio fallaron con la base. | Core muestra un error controlado de ConfigEntry y conserva los bytes del archivo incompatible. Core se encarga de guardar una copia de los archivos con sintaxis dañada. Las escrituras de Smart LED Manager solicitan el modo atómico de Store. Regresiones de Store real en `test_storage.py`. Corregido en el candidato. |
| D41-F03 · Alta · `__init__.py`, `async_setup_entry`; `coordinator.py`, `async_shutdown` | Tras inicializar el coordinador, un fallo de registro del panel podía dejarlo publicado y con recursos activos en un arranque normal. | Inyectar un fallo al registrar el panel después de reenviar las plataformas. `test_failed_panel_registration_stops_coordinator_without_saving` falló con la base. | Retirar el runtime, cerrar su transporte, vencimientos y listeners, y descargar las plataformas iniciadas. El cierre de un arranque fallido evita escribir el Store. Regresión de ciclo de vida y regresión de traspaso de D.2. Corregido en el candidato. |
| D41-F04 · Media · `config_flow.py`, alta y opciones; `modules/admin_configuration.py`, `validate_managed_lights`; `visual_editor.py`, mutación de luces | El alta y las opciones nativas podían registrar una luz inexistente. Una entidad futura con ese ID quedaría en la lista sin selección posterior. | Presentar una luz inexistente al Config Flow y a Options Flow sin depender del selector. El caso del Config Flow falló con la base. | Usar la misma validación de presencia y dominio en alta, opciones y WebSocket. La lista conserva luces ya autorizadas que estén temporalmente ausentes. Regresiones de ambos formularios y comprobación de autorización en la VM. Corregido en el candidato. |
| D41-F05 · Alta · `coordinator.py`, `async_initialize`, `_async_save`; `modules/modes.py`, reconciliación | Un catálogo de modos rechazado se cargaba vacío y el coordinador depuraba selecciones como si sus definiciones se hubieran eliminado. | Restaurar una selección válida con una definición que apunta a una zona ausente. `test_catalog_rejection_does_not_delete_saved_mode_selection` falló con la base. | Conservar dormidas las selecciones válidas de un catálogo rechazado. Un catálogo reparado vuelve a validarlas y reconstruye la intención desde sus definiciones. El runtime parcial nunca ejecuta esos modos mientras el catálogo siga rechazado. Corregido en el candidato. |
| D41-F06 · Baja · componente nativo `ha-panel-custom` de Home Assistant | En una eliminación por API mientras seguía abierta la ruta del panel, Chromium registró un acceso a `_panel_custom` sobre un valor nulo, desde `frontend_latest`. La ConfigEntry se eliminó y la reinstalación quedó limpia. | Ejecutar la eliminación asíncrona desde el panel abierto de la VM. El diagnóstico conserva la excepción de Chromium y el estado final de reinstalación. | Registrar el riesgo de la navegación simultánea y repetir la operación normal desde Integraciones. Se conserva el diseño y el código del panel de HA. [Evidencia VirtualBox](design/d41-evidence/virtualbox.json). |

Los fallos de la base se ejecutaron antes de los cambios correspondientes.
El resultado operativo de D.3.1 y la investigación de su bloqueo original
conservan su alcance. [Historial de D.3.1](haos-test-plan.md#incidencias-de-la-validación-del-propietario-en-d31).

## Rutas examinadas

- El motor conserva un ganador por destino y accede a sus datos bajo su
  propio bloqueo. Sitúa la vigencia y el límite de avisos antes que la
  proyección física. Se conservan prioridades, empates y semántica de los
  modos Encendida, Apagada y Sin modo.
- Las mutaciones administrativas toman `_DATA_LOCK` al validar la revisión
  y `_mutation_lock` al seleccionar un modo. El motor no llama al editor
  desde su bloqueo. La descarga de D.3.1 detiene el transporte antes de
  esperar mutaciones. Una reconexión puede cancelar el trabajador
  compartido sin cancelar el solicitante WebSocket. Vencimientos,
  animaciones, recuperación y disponibilidad tienen cancelación y
  comprobaciones específicas en la matriz.
- El controlador conserva el límite por destino y el global durante una
  recarga, revalida la autorización antes de cada envío y deja que otra
  luz use su trabajador. Una mutación todavía puede esperar la respuesta
  acotada de su propio destino. La atribución de cambios manuales es
  optativa y su comportamiento con dispositivos físicos sigue en las
  pruebas históricas.
- El traspaso D.2 revalida el aviso, los destinos y su límite absoluto.
  Una descarga ordinaria descarta transitorios. Los cambios de ganador
  invalidan la animación y el envío previos. La verificación de reportes
  y la reconexión preservan sus límites de D.1.
- Los servicios nativos resuelven destinos en el backend. Los grupos
  explícitos expanden miembros y rechazan bucles o miembros inseguros
  antes de despachar. Áreas y etiquetas filtran a la lista gestionada.
  La deduplicación opera sobre entidades de destino, y un cambio de
  membresía obliga a reevaluar la lista. El frontend informa los errores
  controlados y la confirmación de revisión sigue siendo del backend.
- Considerar una validación física coordinada de grupos y reportes ZHA
  cuando se autoricen D.4.2 y D.4.3. La prueba de resistencia de D.4.5
  cubrirá ventanas mucho más largas que la ronda Demo.

## Política de Entity Registry y M-10

Deshabilitar el interruptor desde un modo conserva su definición, su
identificador estable y la fila de Home Assistant con nombres y aliases.
Eliminar el modo retira su solicitud y la fila activa exacta de la
ConfigEntry propietaria, comprobando plataforma, dominio e identificador
estable. Home Assistant puede conservar un registro de borrado interno
para ese identificador. Un modo posterior con el mismo nombre obtiene otro
`mode_id` y otro `unique_id`. El `entity_id` legible puede reutilizarse
si Home Assistant lo considera disponible. El script anterior conserva su
referencia y Smart LED Manager devuelve un error de modo inexistente.
El resultado técnico de laboratorio queda disponible para la aprobación
del propietario. [Evidencia](design/d41-evidence/virtualbox.json).

## Riesgos pendientes de comprobación

| ID, severidad y ubicación | Observación, riesgo y reproducción prevista | Evidencia, propuesta y estado |
| --- | --- | --- |
| D41-R01 · Media · `coordinator.py`, `_async_light_state_changed` y `_async_detect_manual` | La detección manual optativa usa una tarea de Home Assistant. Está pendiente una carrera específica entre un cambio manual atribuido y la descarga. El recorrido previsto es retener una mutación, publicar un cambio externo con la política optativa y descargar en una VM aislada. | Revisión estática. La batería comprobó la política predeterminada, el cierre en presencia de envíos y los trabajadores de recuperación. Registrar si la detección optativa deja intención obsoleta antes de plantear un cambio. Riesgo potencial, sin resultado físico. |
| D41-R02 · Baja · `core/scheduler.py`, `DeadlineScheduler`, y `controllers/rgb.py`, entrega | El plazo de una llamada de luz es acotado por invocación. La campaña corta con dos Demo no caracteriza colas y latencia prolongadas de Zigbee. El recorrido previsto usa los intervalos y métricas de D.4.3 y D.4.5. | La VM y la CI cubren cancelación, fotogramas obsoletos y expiraciones. Conservar los límites actuales. Medición de hardware y 72 horas pendientes. |

## Política de recuperación del Store

Smart LED Manager guarda solicitudes duraderas en
`.storage/smart_led_manager.<entry_id>`. Core gestiona el catálogo y
las opciones a través de la ConfigEntry. Una instalación nueva y un Store
ausente empiezan sin solicitudes recuperadas. Si los bytes no contienen
JSON válido, consulta **Reparaciones** y los registros de Core para
localizar el archivo `.corrupt.*` conservado.

Un JSON con envoltorio o lista incompatibles deja la ConfigEntry en error
controlado y conserva el original. Conserva el archivo como evidencia,
detén Core y restaura una copia válida de esa misma ConfigEntry. En una
lista válida se descartan registros incompletos o no autorizados, expiran
las solicitudes vencidas y se depuran los modos huérfanos. El motor
conserva una sola solicitud genérica por ID y usa la última entrada válida
de un duplicado según el contrato existente. Un catálogo de modos
rechazado mantiene dormidas las selecciones recuperables hasta reparar
el catálogo. Revisa Diagnóstico y la lista de luces antes de volver
a activar un modo. Conserva el componente y la configuración compatibles
al revertir a D.3.

## Inventario de cambios

| Área | Archivos |
| --- | --- |
| Carga, descarga y Store | `__init__.py`, `coordinator.py`, `models.py` y `storage.py` del componente |
| Autorización y errores | `config_flow.py`, `modules/admin_configuration.py`, `visual_editor.py` y `translations/{en,es,es-419}.json` del componente |
| Regresiones | `tests/test_config_flow_helpers.py`, `tests/test_coordinator.py`, `tests/test_ha_integration.py`, `tests/test_models.py`, `tests/test_runtime_surfaces.py` y `tests/test_storage.py` |
| Entrega documental | Changelog, arquitectura, roadmap, plan HAOS, publicación, informe de auditoría, aceptación D.4.1, preparación D.4.2 y evidencias en `docs/design/d41-evidence/` |
