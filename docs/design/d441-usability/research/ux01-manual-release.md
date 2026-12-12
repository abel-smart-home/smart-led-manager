# UX-01 · Liberar control manual desde Diagnóstico

## Recorrido actual

```mermaid
flowchart TD
  A[Panel de administración] --> B[WebSocket de diagnóstico require_admin]
  B --> C[Snapshot del coordinador bajo su lock y redacción]
  D[Acción set_manual_override con enabled false] --> E[Schema y luces autorizadas]
  E --> F[Cancelar manual por destino]
  F --> G[Reevaluar, aplicar, persistir si procede y notificar]
  G --> H[Cancelar manual detectado por destino]
  H --> I[Reevaluar, aplicar, persistir si procede y notificar]
  I --> J[Respuesta con enabled y targets]
```

El panel actual solo lee y descarga. El servicio pasa los alias admitidos por el resolver y devuelve los destinos resueltos. En una eventual operación administrativa el destino debe ser el `entity_id` concreto del diagnóstico, una sola luz que continúe autorizada; no un grupo, una zona, una etiqueta ni el nombre amigable. El coordinador valida nuevamente. El permiso de la ruta del panel y de su lectura no se hereda por una llamada a un servicio. [Registro y validación del servicio](../../../../custom_components/smart_led_manager/services.py#L165) · [Operaciones del coordinador](../../../../custom_components/smart_led_manager/coordinator.py#L369) · [Diagnóstico administrativo](../../../../custom_components/smart_led_manager/visual_editor.py#L1188).

## Evidencia y alcance

| Escenario | Resultado en Core 2026.11.2 en proceso |
|---|---|
| Manual explícito y detectado, dos luces sintéticas | Ambos IDs coexistieron. Liberar A retiró sus dos IDs en RAM y Store. B siguió bajo su manual. |
| Manual temporalmente desplazado | El aviso ad hoc siguió ganando antes y después de liberar, con cero órdenes nuevas en esa operación. Al cancelar el aviso para acortar el ensayo, reapareció la selección vigente. |
| Inexistente, repetida, destino ajeno | Repetir con A sin manual dio la misma respuesta y el mismo snapshot. C fue rechazada con `unmanaged_targets`. |
| Permisos | La acción aceptó un `Context` de un usuario real de solo lectura en el registro de servicios de Core. Los decoradores de diagnóstico y mutación administrativa lo rechazaron. Invocación en proceso, sin sesión HTTP autenticada ni modificación de permisos. |
| Fallo inyectado en la primera escritura | Explícito eliminado en RAM y ambos IDs todavía en Store. La segunda cancelación no se ejecutó. |
| Fallo inyectado en la segunda escritura | Ambos ausentes en RAM y el detectado aún en Store. En ambos fallos hubo excepción, `_persistence_pending` y divergencia. Una repetición **deliberada** en el mismo runtime reparó el Store después de retirar el fallo. |
| Concurrencia y recarga | Una reactivación deliberadamente intercalada tras la primera escritura dejó un nuevo explícito en RAM y Store, aunque la liberación devolvió `enabled: false`. La segunda cancelación retiró el detectado. Cada cancelación tiene su propio lock. El recorrido HTTP durante recarga y la restauración tras un fallo real quedan pendientes. |

Se utilizaron los handlers vigentes y Store nativo con fallos inyectados solo en su interfaz temporal. Las luces son entidades sintéticas de un Core en proceso. La clasificación no acredita HAOS, Zigbee, un disco defectuoso ni aceptación D441-01–05. [Trazas](evidence/core-2026.11.2.json) · [Sonda](evidence/core-probe.py).

En un contenedor oficial de Core 2026.11.0, el cliente administrativo autenticado repitió el recorrido con las dos entidades reales de la integración Demo. El cambio de estado de la luz autorizada generó el manual detectado con la política `respect`, junto al explícito. La liberación retiró ambos de una luz y mantuvo el aviso ganador y el control manual de la otra. Una repetición conservó el mismo diagnóstico y el backend rechazó una luz Demo fuera de la lista. Al terminar el aviso reapareció el modo vigente. Una recarga real de la ConfigEntry mantuvo ese estado. Esta evidencia es del laboratorio y no prueba conducta física. [Traza Demo y recarga](evidence/container-manual-2026.11.0.json).

## Alternativas y recomendación

1. **Llamada directa desde el panel.** Reutiliza mucho código, pero el servicio actual carece de guardia administrativa y no devuelve un resultado de persistencia por destino ni mantiene ambas cancelaciones en una sección crítica. Cambiar ese permiso en la acción histórica podría afectar scripts o automatizaciones.
2. **Nueva operación administrativa de runtime**, con `require_admin`, entrada y revisión operativa comprobadas, un destino literal allowlisted y un solo punto en el coordinador para retirar ambos IDs exactos. Reutilizar la cancelación por predicado del motor y su reevaluación bajo el lock existente. Evitar reutilizar la ruta administrativa de **opciones**, porque esta mutación no cambia la ConfigEntry ni requiere recargarla. Mantener la acción pública histórica con su contrato.
3. **Extender una operación administrativa de runtime existente.** La de modos valida revisión y disponibilidad, pero asigna significado a `mode_id` y no es un contrato genérico. Puede servir de referencia para el guardado de permisos y bloqueo, sin sobrecargar el esquema de modos.

Recomiendo la 2, pendiente de aprobación. Validar la identidad del coordinador y la autorización aún bajo el lock. Aplicar un único cálculo del ganador, sin paso intermedio por el otro manual. Persistir como una unidad lógica una sola vez cuando haya solicitudes duraderas o persistencia pendiente. El comportamiento sobre fallo requiere decisión y pruebas: si se publica el cambio antes de verificar Store, distinguir **parcial/incierto**, registrar desajuste, habilitar reparación deliberada y evitar éxito aunque ambos IDs ya estén ausentes de RAM. Evaluar persistir antes de publicar sin alterar cancelación de trabajo, prioridad ni recuperación; no prometer transacción distribuida con el dispositivo, Core y Store. Comprobar por Store y recarga en laboratorio, no por color.

Al desaparecer la solicitud antes de pulsar, devolver “Ya no hay control manual” solo si el runtime vigente lo confirma y la operación no debe reparar durabilidad pendiente. Al desconectarse o recargar, releer estado de editor y diagnóstico, conservar contexto y permitir reintento expreso. El resurgimiento de un manual **nuevo** posterior a la mutación no debe tratarse como fallo del anterior: registrar identidad/versión del snapshot o señalar que el estado cambió. Un recibo confirmado y una relectura coherente soportan la interfaz; respuesta de luz física y persistencia son verificaciones independientes.

## Inventario de etiquetas

| Datos reales | Actual visible | Propuesta es / en |
|---|---|---|
| `runtime.mode_catalog.selected` | Modos activos / Active modes | Modos seleccionados / Selected modes. Puede haber varios por luz compartida. |
| `request_decisions`, `winners` | Solicitudes activas, Ganadoras por luz, Ganadora en, Enmascarada en | Controles de iluminación activos / Active lighting controls; Control de iluminación por luz / Lighting control by light; Controla actualmente / Currently controls; Desplazada temporalmente en / Temporarily overridden on. |
| `runtime.status` | Estado del coordinador | Estado del sistema de iluminación / Lighting system status. |
| `source=manual_action` y `physical_state_change` con ID activo | Nombres técnicos generados en inglés o ID | Control manual solicitado / Requested manual control; Control manual detectado / Detected manual control. Conservar nombres del usuario. Identificar vigente, desplazado o ausente, no inferirlo del historial. |
| `pending_controller_targets` | Órdenes pendientes / Pending commands | Mantener para trabajo de transporte realmente pendiente. |
| `retained_controller_targets` | Intenciones retenidas / Retained intentions | Iluminación conservada / Retained lighting intent. `retained_targets` representa intención vigente conservada por el controlador aunque no haya envío en cola; tampoco prueba un fallo. |
| `delivery` y `history` | Agotado, Estado reportado coincidente, Actividad | Reintentos agotados / Retries exhausted; Estado reportado coincidente (Home Assistant) / Reported state matches (Home Assistant). Fechas y trabajo actual separados; no inferir entrega física. |
| `managed_targets`, estado HA, zonas | Nombre amigable asociado a ganadoras, sin control manual por luz | Usar nombre amigable, disponibilidad HA y zona(s); ID técnico en descarga redacted. Incluir luces sin ganador cuando sean necesarias para explicar el estado. |

Las traducciones actuales salen de `settingsTranslations` y los textos heredados de nombres de `requestName`. Mantener la descarga de `diagnostics.py`, incluida la redacción de cargas opacas. **D441-01–05** requieren también prueba de usuario HA autenticado, primera/segunda escritura fallida, recarga entre pasos, reconexión y accesibilidad ES/EN. [Render de diagnóstico](../../../../custom_components/smart_led_manager/frontend/settings-views.mjs#L211) · [Separación del transporte](../../../../custom_components/smart_led_manager/controllers/rgb.py#L201).
