# UX-03 — Protocolo de investigación (pendiente de ejecución)

Hipótesis: el catálogo actualizado puede llegar a Core sin refrescar la colección de servicios del frontend. También puede existir un problema de caché; no se ha reproducido ni atribuido. La integración usa `async_set_service_schema` desde funciones de publicación dinámica; el contrato D.3 contempla recargar la página. Verificar en versiones reales, no inferir solución de API general.

## Entorno y procedimiento
1. Usar laboratorio HA aislado, candidato ea39287 y Core 2026.11.0, .2, .3 y 2026.12.0 si disponible. Registrar versión exacta de frontend, navegador, perfil, caché, fecha, zona horaria y SHA. No tocar Raspberry Pi habitual durante investigación no autorizada.
2. Abrir script con acción Activar modo de iluminación y un borrador sin guardar de prueba. En otra pestaña crear modo «Relajación» en zona de prueba; esperar confirmación de guardado. Registrar revisión/ID del catálogo y opciones publicadas por metadatos del servicio mediante cliente autorizado separado (p. ej. WebSocket `get_services`, verificar disponibilidad por versión).
3. Sin recargar, abrir selector ya abierto y registrar lista; cerrar/reabrir acción y editor; navegar dentro de HA; abrir otra pestaña con misma sesión; recargar normalmente; solo al final probar Ctrl+F5. Evitar pérdida de borradores (guardar o descartar conscientemente en laboratorio). Repetir con perfil nuevo, si procede. Separar respuestas del servidor de caché/frontend.
4. Repetir para renombrar y eliminar modo, renombrar zona y alta/baja de avisos guardados. Verificar etiquetas Nombre — Zona, IDs estables al renombrar, ausencia de IDs eliminados y validación clara al invocar referencia eliminada. Verificar script y automatización previamente guardados sin reescribir IDs. Registrar cronología de actualización y eventos oficiales disponibles.
5. Revisar API oficial por versión: [acciones](https://contributors.home-assistant.io/core/integrations/actions/), [WebSocket](https://contributors.home-assistant.io/core/internals/websocket-api/), [selectores](https://www.home-assistant.io/docs/blueprint/selectors/). No monkey patch, interceptación, inyección JS ni re-registro artificial. Si API no notifica cambio a frontend, documentar evidencia y procedimiento real de actualización. No prometer refresco instantáneo.

## Matriz de registro (una fila por versión y escenario)
| Core/frontend/navegador | Alta/renombre/baja | ID/revisión | Metadatos correctos tras guardar | Abierto | Reabrir | Navegación | F5 | Ctrl+F5 | Nivel | Evidencia |
|---|---|---|---|---|---|---|---|---|---|---|
| Pendiente | Pendiente | — | — | — | — | — | — | — | — | — |

Nivel A: editor abierto se actualiza; B: reabrir; C: recarga normal; D: Ctrl+F5. Si ni D funciona, fallo. Nivel D requiere justificar y aceptar limitación. Cualquier inconsistencia de backend o ruptura de ID es fallo aunque la UI refresque. No clasificar como aprobado sin prueba. Entregar hallazgos, links y propuesta para aprobación antes de modificar API. Mantener este trabajo separado de la investigación CI `browser_update` (importaciones nativas, arranque Chromium, `panelNavigation`).
