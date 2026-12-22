# D.4.4.1-B.4 — Eliminación segura y continuidad de avisos

Autorizado por el propietario tras cerrar B.3. Base documental
`36a0f84359feaf4af3c702d38a23d0bb2c050616`. El contrato aprobado
asigna DEC-D441-09 al traspaso de avisos compatibles y DEC-D441-10 al
diálogo y el foco. La numeración del encabezado del encargo invierte
esos IDs. Se aplican los dos requisitos conforme al contrato aprobado.
[Contrato original](../research/approved-technical-contract.md).

| Superficie previa | Ruta inspeccionada |
| --- | --- |
| Listado y editor | `modeGroups` mostraba Activar/Desactivar y Editar. El editor usaba `window.confirm` y deducía el tipo desde el borrador. |
| Mutación y revisión | `_mutate`, `_pendingMutation`, `_async_send_editor_mutation` y `_async_prepare_admin_edit` ya controlaban opciones y recibo. El estado seleccionado puede cambiar sin cambiar la revisión. |
| Ruta nativa | `async_step_delete_mode` elimina por ID con revisión de Options Flow. |
| Recarga | `ConfigurationReload` y `TransientRun` enlazan la retirada y el alta de la misma ConfigEntry. El catálogo y el motor calculan el ganador al tratar las solicitudes vigentes. |
| Transporte y persistencia | El controlador conserva intervalos y órdenes ambiguas durante recargas. Store conserva solicitudes duraderas y el registro de entidades usa IDs propios. |
| Avisos | `_transient_definition` reconocía ejecuciones de catálogo. `notify` ad hoc carecía de esa definición y quedaba fuera del traspaso. |

- [Contrato de eliminación y traspaso](implementation.md)
- [Matriz y comparación visual](acceptance-results.md)
- [Cierre y resultados del propietario](owner-results.md)
- [Instalación, respaldo y reversión](install.md)

B.1 conserva su aprobación física. B.2, B.3 y B.4 conservan sus aprobaciones de
laboratorio. OBS-NAV-01 queda asignada a B.5. Los 25 casos integrales
de C y las incidencias CI-01, CI-02 y CI-03 conservan su seguimiento.
