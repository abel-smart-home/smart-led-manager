# Comparación visual en Home Assistant instalado

Se compararon REF-D441-01 a 12 en 1280 × 900 y 390 × 844,
claro y oscuro. La evidencia instalada corresponde a Chromium con
Core 2026.11.3, luces Demo, revisión `5e507df` y árbol
`1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. Son 48 pares.
Los originales de escritorio claro y móvil oscuro se conservan
intactos. Las dos combinaciones complementarias se renderizaron
desde el HTML aprobado con Chrome y se identifican como referencia.
[Capturas instaladas](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986812427/artifacts/16621877950) ·
[Referencias originales](../reference/README.md).

| Referencia | Comparación y alcance |
| --- | --- |
| 01–03 | Se distinguen selección, ganador por luz, manual vigente o desplazado, acción de liberar y confirmación verde. La captura instalada centra la luz probada dentro de Diagnóstico. Sus nombres y el ganador de retorno son los del fixture |
| 04–06 | Deslizador con porcentaje, casilla para conservar brillo y estado Apagada separado. La interfaz instalada añade selector aprobado, paleta, control desde HA y datos de la zona |
| 07–08 | Porcentaje ordinario y unidades de transición y temporización conviven con el formulario y los selectores nativos. La regla tiene más campos y la simulación muestra el borrador |
| 09 | Activar o Desactivar, Editar, Eliminar en ese orden. Eliminar lleva texto y contorno en ambos temas. El listado instalado se agrupa por la zona de laboratorio |
| 10–11 | Identidad, zona y advertencia de dependencias. El diálogo de la selección activa añade su efecto específico. Cancelar recibe foco según las aserciones. En móvil se conserva la jerarquía y el diálogo es legible |
| 12 | Retroalimentación de error y solicitud conservada. En la captura instalada el rechazo es por revisión obsoleta. El fallo de persistencia se comprueba por separado en la suite |
| 13 | La maqueta ilustra el selector. Home Assistant conserva su selector oficial y el script guarda su ID. La captura móvil muestra la acción nativa, complementada por la traza de metadatos |
| 14 | Control porcentual y unidades en la plantilla instalada, con los campos de origen y simulación aplicables |

La carcasa real muestra la barra lateral de HA. La maqueta contiene
controles de simulación y una cabecera de referencia propios de su
documento. Cambian los valores, nombres y desplazamiento vertical
del fixture. Los pares muestran el estado estable de las superficies
principales, con diagnósticos y editores desplazados para enseñar
el control bajo prueba. La captura del cajón móvil de CI corresponde
a su animación de apertura y se conserva como evidencia parcial.
La captura posterior en HAOS Core 2026.12.2 muestra el cajón
nativo totalmente abierto en 390 × 844 oscuro.
[Cajón estabilizado](evidence/native-drawer-stable.png).
Chromium sí comprobó apertura real con teclado, selección de Mapa y
regreso, cancelación, descarte, guardado confirmado y conflicto con
borrador conservado.

En la vista instalada se calculó ausencia de desbordamiento en las
comprobaciones de layout y se verificaron foco visible, nombre accesible
y un objetivo táctil de al menos 44 × 44 px para el menú. La revisión
visual no aporta una auditoría instrumental completa de contraste ni
de lector de pantalla. Chrome móvil y Companion App de B.5 se reutilizan
solo para los recorridos confirmados por el propietario en el mismo SHA.
[Aprobación móvil anterior](../b5-evidence/owner-results.md).
