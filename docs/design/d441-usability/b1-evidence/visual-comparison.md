# Comparación visual de B.1

Las referencias son REF-D441-04, 05, 06, 07, 08 y 14 del diseño intacto.
Las capturas instaladas se producen con Core 2026.11.3 en un contenedor
Linux desechable y luces Demo. El artefacto `ha-core-panel-c26` del trabajo
`browser` contiene la carpeta `d441-b1` y registra los recursos del
frontend, navegador, árbol del componente y combinación usada en cada
captura. Cada estado se captura a 1280 × 900 y 390 × 844 en claro y oscuro.
[Índice de referencias](../reference/README.md) ·
[Ejecuciones del PR](https://github.com/abel-smart-home/smart-led-manager/pull/3/checks).

| Referencia | Qué comparar | Diferencia prevista frente a la maqueta |
| --- | --- | --- |
| 04 · Modo | Etiqueta, control 1–100 y vista previa oscura | Se mantienen paleta, zona y controles aprobados del modo. El porcentaje visible se actualiza en el mismo control. |
| 05 · Conservar brillo | Deslizador inhabilitado, casilla y texto de la vista previa | El valor ilustrativo está identificado y el borrador recupera el valor previo al desmarcar. |
| 06 · Apagada | Muestra apagada, aviso y controles ocultos | Se mantiene el selector Encendida/Apagada del editor D.3.1 y la vista previa aprobada. |
| 07 · Regla avanzada | Control en Color y estilo, vista previa y unidades | El panel conserva secciones, encabezados y controles completos de condiciones. |
| 08 · Aviso | Brillo, duración, periodo y vista previa | Conserva la simulación D.2 y sus dos destinos de ejemplo cuando se desplaza a esa sección. |
| 14 · Plantilla | Deslizador, etiqueta y unidad publicada | Conserva el selector real, la gráfica cuando corresponde y Edición avanzada. |

Las capturas del panel incluyen la carcasa, el tema y la tipografía de
Home Assistant. Los PNG de referencia enfocan la maqueta. Las capturas de
CI desplazan la pantalla hasta el control afectado para que sea visible
en los cuatro tamaños y temas, y verifican el ancho real del panel. La
comparación de las combinaciones no cubre dispositivos físicos.
