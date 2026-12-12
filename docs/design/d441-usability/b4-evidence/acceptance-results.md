# Comprobaciones parciales de B.4

B.4 cerrada sobre `cd11efd` con B4-01 a B4-12 y revisión visual aprobadas
por el propietario en HAOS VirtualBox, Core 2026.12.2. C conserva su matriz
integral pendiente. [Registro del propietario](owner-results.md).

| Caso | Comprobación técnica |
| --- | --- |
| D441-17 | Tres acciones por tarjeta. Identidad exacta y borrado inactivo. |
| D441-18 | Borrado desde editor y Options Flow. Apagada, arbitraje y otras zonas. |
| D441-19 | Aviso guardado, ad hoc y ambos. Identidad, plazo, brillo raw, revalidación de destinos y recarga concurrente. |
| D441-20 | Ciclo de vida del interruptor propio y rechazo del ID eliminado. |
| D441-21 | Cancelación, Escape, foco, recibo, permisos y revisión de selección. |
| D441-22 a D441-25 | Variantes visuales y de teclado, recarga configurada, persistencia y regresiones. |

El recorrido del navegador utiliza Core oficial con luces Demo. Compara
REF-D441-09, REF-D441-10 y REF-D441-11 en escritorio 1280 × 900 y móvil
390 × 844, en claro y oscuro. El encabezado de la maqueta pertenece a
su simulación. La implementación conserva la carcasa de Home Assistant,
consulta el catálogo real y lleva el foco al siguiente control lógico,
según D441-21. [Referencias aprobadas e intactas](../reference/README.md).

La matriz Linux conserva Core 2026.11.0, 2026.11.2 y 2026.11.3.
Los resultados instalados de Chromium, sus capturas y las trazas de
ambos avisos se adjuntan al trabajo del PR. La validación física,
OBS-NAV-01 y los 25 casos integrales conservan su alcance.
[PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3).

La primera matriz Linux (`3a240a7`, trabajo `Test`) detectó una
proyección incompleta del comando al restaurar los avisos y una llamada
histórica de prueba sin la precondición de selección. Se completó la
proyección y se actualizó esa llamada conservando sus aserciones.
[Primera ejecución](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48919984726).

El primer recorrido Chromium llegó al conflicto de selección. El
instrumento de B.4 hacía clic durante una actualización del catálogo.
El recorrido ahora verifica la selección anterior y la nueva en el
panel, y espera a que la confirmación vuelva a estar habilitada.
[Primera traza](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48919984726/job/150456490695).
