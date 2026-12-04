# Aceptación de D.4.1 en laboratorio

La base aprobada es D.3.1, SHA `f49def6ca81fae05d1a665a49a5f3fc57580bb96`.
El candidato que se presenta al propietario tiene SHA
`51256f5d3ad8d696c85be5972f0da5e6f8863486`, versión `0.1.0-alpha.3`.
El ZIP de instalación contiene los 47 archivos del componente y su
SHA-256 es `0fd33909607d5a028accc495580068d901235189a36239218a6c166e07d25e3b`.
El trabajo con archivos alterados se limita a copias de una VM aislada
con Core 2026.11.3 y luces Demo. [Auditoría](d41-audit.md).

## Comprobaciones de Codex

| Caso | Preparación y pasos | Resultado y evidencia esperados |
| --- | --- | --- |
| D41-01 · Integridad | Cotejar remoto, PR, SHA funcional, HEAD documental, árbol Git y cada archivo del ZIP aprobado. Conservar SHA y copia compatible. | El árbol de partida coincide con lo aprobado y el PR permanece abierto en borrador. El manifiesto del ZIP conserva `0.1.0-alpha.3`. |
| D41-02 · Ciclo de vida | Esperar una respuesta WebSocket mientras se cancela un envío por reconexión o descarga. Interrumpir una animación y recargar durante un aviso. Forzar un fallo de registro del panel en una instancia de pruebas. | El WebSocket termina con respuesta o error controlado. El runtime anterior libera sus tareas y el fallo de arranque conserva el Store. CI registra las regresiones y la VM conserva los intervalos de envío. |
| D41-03 · Entity Registry | Crear el modo con interruptor. Guardar `mode_id`, `unique_id`, `entity_id`, nombre y aliases. Personalizar en Home Assistant, deshabilitar y volver a habilitar. Activar, guardar un script nativo, eliminar el modo y reiniciar. Repetir con el mismo nombre y con un modo sin interruptor. | Se conserva identidad al deshabilitar. Tras eliminar, no queda una fila activa ni una solicitud. La definición nueva recibe nuevos IDs de modo y de registro. El script mantiene el ID original y la acción devuelve un error controlado. |
| D41-04 · Destinos | Administrar solo dos Demo y dejar una tercera fuera. Enviar destinos inexistentes, ajenos, de otros dominios y de otras zonas al backend. Enviar grupo anidado, duplicados, grupo con miembro ajeno y ciclo. Probar flujos nativos y cambio de membresía. Revisar también el catálogo alterado y solicitudes inválidas con las pruebas de persistencia. | Servicios, administración WebSocket y flujos nativos protegen la lista. El grupo autorizado se deduplica y un grupo inseguro se rechaza. La luz ajena queda intacta. |
| D41-05 · Store | Con la VM respaldada y Core detenido, preparar copias de `.storage/smart_led_manager.<entry_id>`. Probar archivo ausente, vacío, ilegible por sintaxis, truncado, envoltorio incompatible y una lista válida con registros corruptos y válidos. Verificar arranque, recarga, descarga y recuperación. | Core guarda una copia del JSON con sintaxis dañada. El envoltorio incompatible permanece recuperable y la ConfigEntry da un error controlado. El arranque recupera vecinos válidos, descarta miembros ajenos, huérfanos o transitorios y mantiene un ganador por ID. |
| D41-06 · Instalación limpia | Arrancar con configuración nueva, instalar el ZIP, añadir la integración y dos Demo. Probar teclado, cinco tarjetas, dos zonas, Encendida, Apagada, ayudante, aviso, script nativo, prioridad y retorno al apagado. Cerrar el panel antes de quitar la entrada desde Integraciones. Reiniciar, recargar, eliminar y reinstalar. | El catálogo limpio empieza vacío y la reinstalación obtiene otra ConfigEntry, sin modos ni reglas anteriores. Los errores esperados aparecen de forma controlada. |
| D41-07 · Actualización y reversión | Registrar luces, zonas, reglas, modos seleccionados, IDs, interruptores, personalizaciones, scripts, avisos, recuperación y preferencias del panel antes de instalar el candidato. Repetir desde alpha.2 histórica cuando la revisión funcione en el Core de laboratorio. Para revertir, restaurar juntos componente y configuración compatible. | El candidato conserva los datos válidos y los identificadores. Las pruebas con versiones históricas tienen evidencia propia. El ensayo D.3 usa copias compatibles separadas porque D.3 desconoce Apagada. |
| D41-08 · Estabilidad | Alternar Encendida, Apagada, Parpadeo y Pulso, con avisos de prioridad mayor y menor. Enmascarar, reanudar y dejar caducar absolutamente un aviso. Recargar durante animaciones, simular indisponibilidad y probar recuperación activa e inactiva y verificación de reportes. Mantener una segunda zona encendida. | Se conservan los límites, las órdenes obsoletas desaparecen, el panel responde y la segunda zona permanece independiente. El registro indica órdenes, intervalo, recargas, tareas y errores. |
| D41-09 · CI y revisión visual | Ejecutar la matriz Linux, Ruff, pytest con ramas, frontend, Chromium, `browser_update`, Hassfest y HACS/Marketplace. Abrir escritorio claro y móvil oscuro, comparar tarjetas y editor con las referencias aprobadas, y comprobar el foco de teclado. | Los registros enlazan los trabajos y su métrica. Las capturas corresponden al Core y revisión indicados. |
| D41-10 · Pendientes | Revisar el inventario histórico y asignar cada comprobación a su etapa. Preparar respaldo, instalación, diagnóstico, reversión y criterios de parada para la tira física. | El propietario recibe la guía de D.4.2. Las pruebas físicas, externas y de 72 horas conservan sus estados hasta que se autorice su ejecución. |

## Revisión práctica del propietario

La revisión de D.4.1 puede hacerse con Demo. Antes de usar un nuevo
candidato, guarda una copia de la configuración y conserva el
componente que corresponda a ella.

1. Consulta el informe, la evidencia y el SHA del ZIP. Comprueba que
   el registro de M-10 muestra los IDs y personalizaciones antes y
   después de deshabilitar, y que la eliminación no retargetea
   el script anterior.
2. En tu VM de pruebas, comprueba cinco tarjetas, foco de teclado,
   modos Encendida y Apagada, retorno al apagado al vencer un aviso y
   respuesta del panel después de una recarga. Anota fecha, Core y SHA.
3. Revisa los resultados de M-15 y del almacenamiento en el informe.
   Los casos de archivos alterados ya tienen un procedimiento de
   laboratorio y evidencia para revisión. Conserva la instalación
   principal fuera de esta ronda.
4. Registra si apruebas los casos D41-01 a D41-10 y los resultados de
   laboratorio de M-10 y M-15. Cualquier discrepancia debe identificar
   el caso, la revisión, los pasos y el diagnóstico.

[Registro de pruebas](haos-test-plan.md#resultados-técnicos-de-d41) ·
[Preparación física para D.4.2](haos-d42-preparation.md).
