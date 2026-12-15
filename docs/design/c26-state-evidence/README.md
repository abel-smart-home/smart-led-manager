# Estados por dominio y selector de Kitchen Window

La resolución usa el dominio del ID y los metadatos de Home Assistant. Las
etiquetas priorizan la traducción del frontend de Home Assistant y usan
textos propios cuando hace falta, como Abierta y Cerrada para cubiertas.
Se guardan los valores de Home Assistant. La misma resolución se usa en
el editor completo, las condiciones anidadas, las plantillas compatibles,
los filtros anterior y nuevo, y las simulaciones.

| Dominio | Resultado de la revisión |
| --- | --- |
| `cover`, `valve` | `open` y `closed` siempre disponibles. `opening` y `closing` aparecen cuando la entidad los reporta o si el valor ya estaba guardado. Las banderas de comandos no indican si la entidad reporta transiciones. [Cover](https://contributors.home-assistant.io/core/entities/cover/) · [Valve](https://contributors.home-assistant.io/core/entities/valve/) |
| `lock` | `locked` y `unlocked` como estados base. Los estados opcionales, como `jammed` o `locking`, se conservan si se reportan o ya estaban guardados. [Lock](https://contributors.home-assistant.io/core/entities/lock/) |
| `media_player`, `vacuum` | Las listas oficiales del dominio aparecen en un grupo de sugerencias. La entidad puede reportar un subconjunto. Se conserva el valor actual y la entrada personalizada. Las fuentes de audio y las velocidades del aspirador son atributos. [Media player](https://contributors.home-assistant.io/core/entities/media-player/) · [Vacuum](https://contributors.home-assistant.io/core/entities/vacuum/) |
| `climate` | Se usan los `hvac_modes` publicados por la entidad. Las acciones térmicas y los modos predefinidos se exponen como atributos distintos. [Climate](https://contributors.home-assistant.io/core/entities/climate/) |
| `alarm_control_panel` | Desarmada, modos de armado anunciados por la entidad y estado observado. Las transiciones o estados adicionales se conservan si estaban guardados. [Alarm control panel](https://contributors.home-assistant.io/core/entities/alarm-control-panel/) |
| `binary_sensor`, `switch`, `input_boolean` | `on` y `off` forman la lista completa. La clase de entidad determina la etiqueta de los sensores binarios. [Binary sensor](https://contributors.home-assistant.io/core/entities/binary-sensor/) · [Switch](https://contributors.home-assistant.io/core/entities/switch/) |
| `input_select`, `select`, `sensor` de clase `enum` | Se usan las opciones publicadas. Un valor antiguo retirado de la lista sigue visible al editar la regla. [Select](https://contributors.home-assistant.io/core/entities/select/) · [Sensor](https://contributors.home-assistant.io/core/entities/sensor/) |
| Otros dominios | Se usan los contratos fijos de las entidades binarias documentadas, del temporizador y del sol. Se conservan las opciones parciales de presencia por zona y el valor personalizable cuando falta una lista completa. |

Desconocido y No disponible se mantienen en simulaciones y filtros de
disparadores. Aparecen fuera de las listas de estados normales.

## Kitchen Window en Home Assistant Core

Kitchen Window es la entidad `cover.kitchen_window` de la plataforma
**Demo** de Core 2026.11.3. El código de esa entidad cambia entre abierto
y cerrado de forma inmediata. El caso del propietario mostraba sólo
Cerrada en el selector anterior. [Código de Demo](https://github.com/home-assistant/core/blob/2026.11.3/homeassistant/components/demo/cover.py).

La prueba abre el panel instalado, verifica en el registro de entidades
que el origen es Demo y comprueba los estados de Kitchen Window y de los
sensores Movement Backyard y Basement Floor Wet. Las capturas muestran el
mismo cambio de estado con Kitchen Window cerrada y **Cerrada → Abierta**
seleccionado en los dos filtros. El SHA instalado en CI fue
`fa0c947fa2cdc7a03214d325edef6c0348f775cf`.

| Entorno | Captura del selector |
| --- | --- |
| Escritorio claro 1280×900 | [Kitchen Window](desktop-demo-kitchen-window.png) |
| Móvil oscuro 390×844 | [Kitchen Window](mobile-demo-kitchen-window.png) |

[Comprobación práctica corta](../../haos-c26-state-checks.md) ·
[Capturas del navegador en CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46478239774/artifacts/15405253843).
