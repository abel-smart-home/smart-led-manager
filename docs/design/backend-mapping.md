# Correspondencia con backend
Auditoría inicial en `a0df3c48711f8b40fe48f8ded122d5a572906c83`. Contratos de C.2.4 comprobados en `05e0674c941f8b67f7b3a21bd66eb32a998eae68`.

| Pantalla | Base existente | Trabajo / riesgo |
|---|---|---|
| Luces | config_flow.py; CONF_LIGHTS; targeting.py | Gestionar dependencias y límites; panel autenticado |
| Zonas | ModeManager, CONF_ZONES, Options Flow | CRUD gráfico estable, IDs/áreas, eliminación segura |
| Modos | ModeManager, acciones activate_mode/deactivate_mode/set_zone_mode, switch/select | Edición en panel y exposición opcional; no cambiar unique_id |
| Numérico | RuleCatalog, numeric rule, visual_editor.py | Plantillas, device_class y unidades reales, conservar interpolación/rangos |
| Seguridad / Presencia | state rule, RuleManager | `release_seconds` para la espera de finalización y `for_seconds` para la permanencia inicial |
| Avisos | `notify`, `cancel`, `clear_notifications`, animaciones y vencimiento | Definición persistente `notice` y ejecución temporal con `run_notice` por ID |
| Horario | time condition/schedule y RuleManager | Regla `continuous` con horario local asociado a los días de inicio |
| Avanzada | condition tree, rule_schema.py | Regla `continuous` con árbol de condiciones, horario opcional y editor compatible para árboles anidados |
| General/motor | `config_flow.py`, `modules/configuration.py`, `visual_editor.py` | Las dos superficies leen y validan las mismas preferencias. Guardado con revisión aplicada. |
| Recuperación | Coordinador, controlador y planificador existentes | Preferencias D.1 compartidas con Options Flow, confirmación de la revisión y simulación local con el borrador. |
| Diagnóstico | `diagnostics.py`, `coordinator.async_diagnostics` | Resumen administrador, decisiones por luz, historial acotado y descarga redactada. |

`visual_editor.py` contiene registro del panel, WebSocket autenticado, revisión optimista y mutación de reglas. Investigar causa de `Smart LED Manager config entry is not loaded` durante recarga/configuración. No eludir permisos o validaciones. Mantener coordinador, PriorityEngine, catálogo, Store, entry_id, entity IDs y lógica de recuperación. Toda mutación debe revalidar autorización y evitar listeners/tareas duplicadas o comandos obsoletos. Deduplicar destinos y mantener rate limit por luz. No introducir backend paralelo ni dependencias externas innecesarias.

El HTML usa datos ficticios y funciones directas. La implementación usa las APIs asíncronas de HA y traducciones en/es.

## Contrato de modos en D.3

- `activate_mode`, `deactivate_mode` y `set_zone_mode` mantienen esquemas
  de invocación y respuestas. Los metadatos de Home Assistant publican
  **Nombre — Zona** como etiqueta y el `mode_id` como valor. El servidor
  valida la pertenencia a la zona. El campo de modo opcional se omite al
  desmarcarlo en la acción por zona.
- Panel y Options Flow validan `switch_name`, `switch_include_zone` y
  `switch_aliases` en `ModeDefinition`. Los registros anteriores usan los
  valores predeterminados. El registro de entidades conserva identidad,
  nombre personalizado y aliases propios de Home Assistant. Las opciones
  del registro identifican las cadenas agregadas por Smart LED Manager
  para poder retirarlas al editar la configuración.
- El coordinador gobierna la selección persistente y las prioridades. Los
  scripts y automatizaciones de Home Assistant son clientes de las acciones.
  [Alcance aprobado](d3-reference/README.md).

## Contrato de recuperación D.1

- `admin/get` devuelve `recovery`, `recovery_defaults` y `recovery_profiles`
  dentro de `admin`. `admin/mutate` acepta `kind: "recovery"` y
  `operation: "save"` con la revisión aplicada, para administradores.
- `options.recovery` almacena `profile`, `attempts`, `initial`, `max`,
  `resync`, `verify` y `settle`. El validador común normaliza presets,
  exige enteros y comprueba límites antes de escribir. La ausencia de la
  clave aplica los valores históricos. El Store y la versión de ConfigEntry
  conservan sus esquemas.
- En el panel, `admin/diagnostics` expone la entrega para luces autorizadas,
  con el número de intentos adicionales consumidos y la próxima fecha UTC
  cuando hay espera programada. La descarga de diagnósticos conserva su
  formato redactado.

## Contrato de reglas de C.2.3

Las plantillas usan el mismo catálogo WebSocket, opciones y motor. La
clasificación procede del tipo de entidad, clase y unidad publicados por
Home Assistant. Las reglas guardadas desde las plantillas pueden incluir
`category` y `source_unit`. La unidad queda vinculada a los puntos y umbrales.
Un cambio de unidad requiere confirmación y recalibración. El motor libera la
solicitud mientras las unidades difieran.

`release_seconds` es opcional para reglas de estado y equivale a cero cuando
falta. Es independiente de `for_seconds`, que retrasa la activación. El
temporizador vive en memoria, se cancela cuando vuelve a cumplirse la
condición y se limpia al descargar. Un origen no disponible o desconocido
libera la solicitud. Tras reiniciar o recargar se reevalúan las fuentes
vigentes. Los campos opcionales no requieren reescritura de las reglas
heredadas ni cambio de versión de ConfigEntry.

## Contrato de C.2.4

El catálogo amplía las opciones existentes con `notice` y `continuous`.
Conserva la versión de ConfigEntry y los registros `state`, `numeric` y
`event`. El editor compatible preserva árboles anidados, NOT, disparadores
por evento y destinos avanzados cuando el formulario sencillo no los puede
representar. Los guardados conservan la revisión optimista y la confirmación
después de que la revisión se aplica. La simulación de horarios y condiciones
evalúa datos de ejemplo mediante WebSocket de administración, sin solicitar
iluminación al motor. La simulación de avisos se ejecuta en el navegador.

`notice` conserva su ID al renombrar. `run_notice` vuelve a validar los
destinos autorizados y envía una solicitud temporal al motor existente.
Repetir el aviso renueva el vencimiento de la misma solicitud. Al expirar
se resuelve la intención vigente por cada luz. Guardar un cambio o eliminar
una definición recarga la integración y acaba los avisos temporales activos,
incluidas otras ejecuciones transitorias. Las definiciones sobreviven al
reinicio y las ejecuciones transitorias se descartan. `notify` conserva su
esquema y ejecución directa. El prefijo `smart_led_manager:notice:` queda
reservado para las solicitudes internas de `run_notice`.

`continuous` admite horario, árbol de condiciones o ambos. El inicio es
inclusivo y el fin exclusivo. En intervalos nocturnos, el día es el de inicio.
Se emplea la zona de Home Assistant y se programa la siguiente transición
aplicable. El gestor reevalúa en cambios de estado, de hora local, de zona
horaria, recarga y arranque. Los valores desconocidos o no disponibles nunca
activan por sí solos una condición, incluso bajo NOT. La histéresis de una
condición numérica se mantiene en memoria y se reinicia al perder el origen
o recargar.

### Selector nativo de avisos

`run_notice` se registra una vez. Al cargar la revisión, `async_set_service_schema`
publica las opciones del selector `select` con el nombre como `label` y el
ID como `value`. Las opciones contienen los avisos habilitados. El navegador
en Core 2026.11.3 abrió una automatización real y comprobó la publicación por
`get_services` y el contenido que usa el editor después de crear, renombrar
y eliminar definiciones. Con el editor abierto, la copia local de servicios
conservó las opciones previas. Al recargar la página se reflejaron las tres
operaciones y el ID guardado en la automatización se mantuvo. Una referencia
a un aviso eliminado produce un error de validación al ejecutarse.
[Registro del navegador](https://github.com/abel-smart-home/smart-led-manager/actions/runs/45897281530/job/140174208661).

La biblioteca de Home Assistant refresca su colección al registrar o retirar
una acción. Una actualización de metadatos mediante la API oficial no emite
esos eventos. La alternativa operativa es guardar el borrador de la
automatización y recargar la página del editor. Una actualización automática
dentro del editor requeriría soporte de Home Assistant o una decisión de
producto con aprobación previa. [Selector `select`](https://www.home-assistant.io/docs/blueprint/selectors/#select-selector) · [Colección de acciones del cliente](https://github.com/home-assistant/home-assistant-js-websocket/blob/master/lib/services.ts).

## Contrato de C.2.5

`admin/get` entrega los valores de ConfigEntry y los valores iniciales de
Prioridades. `admin/mutate` aplica solo la parte de preferencias del formulario
mediante la revisión optimista y la confirmación por revisión aplicada.
Options Flow llama al mismo validador. Para entradas que guardaron un
intervalo entre pasos en versiones previas, el formulario conserva el valor
al abrirse y pide corregirlo antes de guardar Prioridades. General se puede
guardar por separado. Restablecer copia los valores iniciales al borrador.

La barra lateral cambia la visibilidad de la misma ruta administrativa.
Con la barra oculta, el enlace de Centro de administración en Options Flow
sigue disponible. Las reglas, modos, avisos y sus prioridades conservan sus
definiciones e identificadores. Los cambios pasan por la recarga estándar de
la entrada, que también descarta avisos temporales activos. El impacto de esa
recarga al editar o eliminar definiciones queda anotado para C.2.6.

La pantalla de diagnóstico y el archivo de Home Assistant comparten
`async_get_config_entry_diagnostics`. La lectura WebSocket y la ruta de
descarga exigen autorización administrativa. La descarga usa la ruta nativa
y permite descargar el mismo contenido redactado mediante WebSocket cuando
la ruta nativa no está disponible. Se redactan credenciales, filtros de datos
de eventos y metadatos arbitrarios de solicitudes. Los errores muestran la
categoría operativa y el destino cuando existe. El texto libre de la excepción
queda en los registros de Core.
[Diagnóstico de integraciones de Home Assistant](https://contributors.home-assistant.io/core/integrations/diagnostics/).

El coordinador resuelve una instantánea de solicitudes vigentes con el mismo
criterio de prioridad y desempate. Cada destino indica su ganadora y qué
solicitudes quedan enmascaradas. El historial conserva el límite existente de
100 cambios de intención. La lista de órdenes pendientes procede del controlador.
El diagnóstico refleja decisiones y trabajo interno. La recepción física
requiere comprobación en el dispositivo. La lectura ocurre al abrir o pulsar
Actualizar. Si faltan datos del coordinador se muestra **No disponible**.

## Estabilización C.2.6

### Trabajo del controlador de luces

| Campo | Qué representa |
| --- | --- |
| `pending_controller_targets` | Luces con una tarea de envío activa. Incluye espera de intervalo, envío o espera dentro de un reintento. |
| `retained_controller_targets` | Luces cuya última intención se conserva para poder resincronizar. Puede incluir una orden ya aceptada por HA o una luz no disponible. |
| `recovery_targets` | Luces con una tarea de recuperación programada o en curso en el coordinador. Puede coincidir con una tarea del controlador. |
| `unavailable_managed_targets` | Luces administradas con estado ausente, `unknown` o `unavailable` al consultar. |

En C.2.5 el primer campo enumeraba las intenciones retenidas. El valor de
tres destinos del diagnóstico del propietario no permite afirmar que
hubiera tres envíos pendientes. En C.2.6 la prueba de envío satisfactorio y
la de deduplicación comprueban cero pendientes con una intención retenida.
Los casos de desconexión, trabajo en espera y recuperación fallida verifican
las demás distinciones. Una orden que ya se inició puede terminar después
del plazo de la solicitud. Se comprueba el vencimiento inmediatamente antes
de iniciar otro envío, también al recuperar un destino.

### Avisos al cambiar la configuración en C.2.6 y D.1

| Escenario | Resultado comprobado en ejecución de Core |
| --- | --- |
| Guardar una preferencia ajena | Se aplica la revisión sobre un coordinador nuevo. Termina el aviso y se reevalúa la intención anterior vigente. |
| Editar o renombrar el aviso activo | Finaliza la ejecución. La definición conserva su ID. El nombre nuevo se usa en la siguiente ejecución explícita. |
| Eliminar el aviso activo | Finaliza la ejecución. `run_notice` devuelve el error de aviso inexistente si se conserva una referencia antigua. |
| Cambiar destino o autorización | Termina la ejecución anterior. La siguiente invocación calcula destinos con la lista vigente y solo solicita iluminación sobre los permitidos. |
| Recargar o volver a iniciar el coordinador desde Store | Se limpia el vencimiento del coordinador anterior y se restauran las solicitudes duraderas vigentes. La ejecución de `run_notice` permanece transitoria. |
| Vencer mientras carga la entrada | El aviso desaparece del motor anterior y no se vuelve a enviar al iniciar el siguiente. |

La recarga estándar aún detiene los avisos, incluso al guardar una preferencia
visual. Aplicar un cambio puramente visual en vivo podría evitar esa recarga,
pero necesita una ruta que confirme la revisión de ConfigEntry y del panel sin
dejar el coordinador desfasado. Para continuar avisos al recargar otros
cambios habría que transferir intención en memoria con la hora de vencimiento
original, verificar definición y destinos, y controlar las tareas de ambas
instancias. Ese cambio de ciclo de vida requiere aprobación adicional.

El selector nativo conserva su política de [recarga de página](#selector-nativo-de-avisos).

### Temporización y recargas en D.2

- Los avisos guardados y las reglas de evento usan el validador común para
  `temporary_policy`, `max_wait` y `pause_unavailable`. Su ausencia conserva
  la política de tiempo real. El editor compatible de reglas de evento y
  el Options Flow guardan el mismo contrato. El editor de avisos conserva
  los selectores de destinos existentes.
- La recarga tras guardar opciones puede conservar las ejecuciones
  existentes si sus definiciones siguen siendo compatibles. Renombrar
  conserva el saldo. Cambiar la selección conserva la intersección
  autorizada. Cambiar una propiedad funcional, deshabilitar o borrar
  una definición finaliza su ejecución. Una recarga ordinaria y un
  reinicio completo finalizan las ejecuciones transitorias.
- Diagnóstico agrega `temporary` con estado lógico, saldo y caducidad por
  destino, y distingue la entrega en el apartado de D.1. Los terminales
  usan el historial acotado existente. La simulación utiliza exclusivamente
  el borrador y el reloj manual local.
