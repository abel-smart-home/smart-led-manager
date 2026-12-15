# Comparación visual de C.2.6

Las capturas corresponden a Smart LED Manager instalado en Home Assistant
Core 2026.11.3. Cada pantalla tiene una versión clara de 1280×900 y otra
oscura de 390×844. Se usaron datos de laboratorio y el tema nativo de HA.
Los formularios largos continúan por desplazamiento. El prototipo histórico
mantiene el SHA-256
`35ef9b8ecf4399af4605cd1bbd4687d9ff85770beb24109f62cae8153dd0f62b`.
[Prototipo v1.0](../prototypes/Smart_LED_Manager_prototipo_v1.0.html).
[Descargar las 58 capturas de Core](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46173340005/artifacts/15274007855).

En todas las vistas interiores aparece **Volver** a la izquierda e **Inicio**
con icono de casa a la derecha. La navegación al inicio conserva la URL del
panel. Se verificaron la posición de ambos controles, el foco del diálogo
de borrador y el ancho sin desbordamiento en las dos dimensiones.
[Decisión de navegación](../design-decisions.md#acceso-directo-al-inicio-de-c26).

| Referencia | Escritorio claro | Móvil oscuro | Comparación |
| --- | --- | --- | --- |
| [01 inicio](../reference/01-inicio.png) | [Escritorio](desktop-home.png) | [Móvil](mobile-home.png) | Inicio compacto aprobado con cinco tarjetas, dos columnas y Configuración a todo lo ancho. Sin botón Inicio en la raíz. |
| [02 luces](../reference/02-luces.png) | [Escritorio](desktop-lights.png) | [Móvil](mobile-lights.png) | Selección buscable y límite de luces individuales autorizadas. Home Assistant suministra las luces. |
| [03 zonas](../reference/03-zonas.png) | [Escritorio](desktop-zones.png) | [Móvil](mobile-zones.png) | Lista de zonas y alta en el mismo lugar. Los nombres provienen de las zonas configuradas. |
| [04 editar zona](../reference/04-editar-zona.png) | [Escritorio](desktop-edit-zone.png) | [Móvil](mobile-edit-zone.png) | Nombre, área de HA, luces y acciones. La baja conserva su confirmación y validación de dependencias. |
| [05 modos](../reference/05-modos.png) | [Escritorio](desktop-modes.png) | [Móvil](mobile-modes.png) | Agrupación por zona y tarjetas de modo. La selección aparece activa y el estado refleja el motor y la disponibilidad. |
| [06 crear modo](../reference/06-crear-modo.png) | [Escritorio](desktop-create-mode.png) | [Móvil](mobile-create-mode.png) | Conserva paleta, barra de brillo, tira de simulación y controles avanzados. Las relaciones válidas se comprueban con datos de la zona. |
| [07 inteligente](../reference/07-inteligente.png) | [Escritorio](desktop-smart.png) | [Móvil](mobile-smart.png) | Nueve entradas en el orden original. Las últimas filas quedan accesibles por desplazamiento. |
| [08 automatizaciones](../reference/08-automatizaciones.png) | [Escritorio](desktop-smartRules.png) | [Móvil](mobile-smartRules.png) | El catálogo común muestra una regla de laboratorio con categoría, prioridad, destino, estado y acciones. |
| [09 temperatura](../reference/09-temperatura.png) | [Escritorio](desktop-temperature.png) | [Móvil](mobile-temperature.png) | Selector de entidad y puntos con la unidad publicada por HA. El gráfico y el guardado continúan bajo el primer pliegue. |
| [10 humedad](../reference/10-humedad.png) | [Escritorio](desktop-humidity.png) | [Móvil](mobile-humidity.png) | El mismo patrón muestra sensores y unidades de humedad. |
| [11 energia](../reference/11-energia.png) | [Escritorio](desktop-energy.png) | [Móvil](mobile-energy.png) | Se conserva la plantilla numérica. Un menú distingue potencia instantánea y energía acumulada por unidad. |
| [12 seguridad](../reference/12-seguridad.png) | [Escritorio](desktop-security.png) | [Móvil](mobile-security.png) | Conserva selector de estado, destino y simulación. La espera al finalizar y la permanencia se presentan por separado. |
| [13 presencia](../reference/13-presencia.png) | [Escritorio](desktop-presence.png) | [Móvil](mobile-presence.png) | Comparte el formulario de estados con orígenes de presencia. La activación usa el dato de HA. |
| [14 notificaciones](../reference/14-notificaciones.png) | [Escritorio](desktop-notice.png) | [Móvil](mobile-notice.png) | Conserva color, efecto, duración y simulación. El catálogo guardado tiene su propia entrada y la ejecución real requiere confirmación. |
| [15 horarios](../reference/15-horarios.png) | [Escritorio](desktop-schedule.png) | [Móvil](mobile-schedule.png) | Días y hora local con explicación del cruce de medianoche. El horario funciona sin entidad de origen. |
| [16 avanzada](../reference/16-avanzada.png) | [Escritorio](desktop-advanced.png) | [Móvil](mobile-advanced.png) | Conserva todas/cualquiera, condición y horario opcional. El editor compatible mantiene el árbol completo. |
| [17 configuracion](../reference/17-configuracion.png) | [Escritorio](desktop-settings.png) | [Móvil](mobile-settings.png) | Cinco entradas en el mismo orden. La jerarquía visual se mantiene con el tema de HA. |
| [18 general](../reference/18-general.png) | [Escritorio](desktop-general.png) | [Móvil](mobile-general.png) | Visibilidad lateral y guardado. Versión y acceso alternativo a la misma entrada. |
| [19 prioridades](../reference/19-prioridades.png) | [Escritorio](desktop-priorities.png) | [Móvil](mobile-priorities.png) | Desempate, control manual, restablecimiento y protección de red plegada. El valor procede de la ConfigEntry. |
| [20 recuperacion](../reference/20-recuperacion.png) | [Escritorio](desktop-recovery.png) | [Móvil](mobile-recovery.png) | Se mantiene la tira simulada y las tres acciones. Los ajustes editables quedan para el Bloque D. |
| [21 diagnostico](../reference/21-diagnostico.png) | [Escritorio](desktop-diagnostics.png) | [Móvil](mobile-diagnostics.png) | Los datos del motor sustituyen la maqueta. Disponibilidad, retención y órdenes aparecen por separado. La fecha usa idioma y zona de HA. Actualizar y Descargar se conservan al final. |
| [22 nativa](../reference/22-nativa.png) | [Escritorio](desktop-nativeSettings.png) | [Móvil](mobile-nativeSettings.png) | El enlace abre la ficha de la integración instalada. El flujo nativo utiliza la misma entrada. |
| [23 movil inicio](../reference/23-movil-inicio.png) | [Escritorio](desktop-home.png) | [Móvil](mobile-home.png) | Una columna y cinco tarjetas compactas. El acceso principal sigue libre de navegación redundante. |
| [24 movil modo](../reference/24-movil-modo.png) | [Escritorio](desktop-create-mode.png) | [Móvil](mobile-create-mode.png) | Paleta, selectores, vista previa y acciones adaptados al ancho móvil. Las secciones inferiores requieren desplazamiento. |
| [25 movil seguridad](../reference/25-movil-seguridad.png) | [Escritorio](desktop-security.png) | [Móvil](mobile-security.png) | Encabezado y selectores accesibles en una columna. Los bloques de condiciones y simulación conservan el orden con desplazamiento. |

## Vistas y estados adicionales

| Vista | Escritorio claro | Móvil oscuro |
| --- | --- | --- |
| Energía, selección de plantilla | [Escritorio](desktop-energyMenu.png) | [Móvil](mobile-energyMenu.png) |
| Potencia instantánea | [Escritorio](desktop-power.png) | [Móvil](mobile-power.png) |
| Catálogo de avisos | [Escritorio](desktop-notifications.png) | [Móvil](mobile-notifications.png) |
| Editar modo | [Escritorio](desktop-edit-mode.png) | [Móvil](mobile-edit-mode.png) |
| Diálogo al pulsar Inicio con borrador | [Escritorio](desktop-exit-dialog.png) | [Móvil](mobile-exit-dialog.png) |
| Editor compatible | [Escritorio](desktop-compatible.png) | [Móvil](mobile-compatible.png) |
| Diagnóstico, continuación | [Escritorio](desktop-diagnostics-activity.png) | [Móvil](mobile-diagnostics-activity.png) |

El recorrido de Core comprobó Continuar editando, Descartar cambios y salir
y Guardar y salir. La prueba local de navegador verificó además que un
fallo conserva el formulario, el borrador y el destino para reintentar.
Las diferencias aprobadas de C.2.2 a C.2.5 siguen documentadas por pantalla.
La validación práctica de C.2.6 corresponde al propietario.
[Guía de VirtualBox](../../haos-c26-checks.md).
