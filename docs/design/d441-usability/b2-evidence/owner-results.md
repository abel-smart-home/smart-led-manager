# Validación de B.2 por el propietario

Abel aprobó definitivamente los formularios y acciones nativas el 11 de
diciembre de 2026. Usó HAOS VirtualBox, Core 2026.12.2, con el candidato
`a9d9b3ec00c13bf4102b62e1d60aa77cbfcc00fb` y el árbol del componente
`cf800ffe9564037239f3ecee8634483a2ffcb409`.

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| B2-01 | Actualización y conservación | Aprobada |
| B2-02 | Crear modo desde Opciones | Aprobada |
| B2-03 | Editar sin modificar brillo | Aprobada |
| B2-04 | Conservar brillo y Apagada | Aprobada |
| B2-05 | Reglas nativas | Aprobada |
| B2-06 | Duplicación y puntos numéricos | Aprobada |
| B2-07 | Configuración concurrente | Aprobada |
| B2-08 | Acción porcentual en script | Aprobada |
| B2-09 | Acciones porcentuales restantes | Aprobada |
| B2-10 | Compatibilidad y brillo omitido | Aprobada mediante las dos comprobaciones complementarias |
| B2-11 | Conflicto y validación | Aprobada |
| B2-12 | Persistencia y experiencia visual | Aprobada |

B2-10 quedó inicialmente pendiente porque la máquina virtual carecía
de scripts antiguos. Las comprobaciones posteriores sobre la misma
instalación usaron `smart_led_manager.notify` con `brightness: 127`
(B2-10-A) y sin campo de brillo (B2-10-B). Ambas fueron aprobadas y
forman parte de B2-10.

El propietario aprobó 12 de 12 casos principales, las dos comprobaciones
complementarias y la validación visual. Reportó cero fallos, cero
pendientes del recorrido y cero defectos nuevos. Su observación final
fue «Sin observaciones adicionales».

Los ocho recorridos de actualización de scripts y automatizaciones
desde B.1 corresponden al laboratorio de Codex. La validación física
de B.2 queda reservada para D.4.4.1-C, con 0 de 25 casos integrales
ejecutados. La instalación física aprobada corresponde a B.1.
[Pruebas y CI](acceptance-results.md) ·
[Registro estructurado](owner-report.json) ·
[Validación física de B.1](../b1-evidence/owner-results.md).

El instalador `Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.2_a9d9b3e.zip`
tiene 48 archivos, 538.486 bytes y SHA-256
`1abdf0e9f4b06dae1a6ea024886ee0a3d9b8639cee52ea8182fd4b9664d07e31`.
`ea39287` conserva su condición de respaldo funcional anterior.
