# Matriz integral de D.4.4.1-C

La matriz conserva los resultados del cierre de D.4.4.1-C. D.4.5 y
D.4.5-R.1 tienen aprobaciones posteriores sobre sus propios candidatos,
recogidas en la [consolidación D.4.6](../../../haos-d46-consolidacion.md).

**25/25 casos completos, 0/25 parciales, 0 fallidos vigentes y 0 íntegramente sin ejecutar.** Quedan acreditadas 78/78 variantes en sus respectivos SHA, con 23/23 automatizadas, 43/43 de laboratorio y 12/12 físicas agrupadas. La aprobación física F1–F4 pertenece a `dab1c5e`. Abel aprobó el cierre integral el 15 de diciembre de 2026 y confirmó 10/10 comprobaciones complementarias R.2/C.3 en `2a530a0`. [Aprobación definitiva de Abel](c3/aprobacion-propietario.md).

Cada columna indica el resultado de variantes distintas de ese nivel.
En la tabla, ✓ significa aprobada dentro de su entorno, y — indica que
ese nivel no aplica. Una variante parcial o pendiente impide aprobar
globalmente el caso. El registro estructurado identifica cada variante,
procedimiento, origen, fecha, SHA, Core y responsable.
[Registro por variante](acceptance-results.json) · [Plan original](../acceptance-criteria.md).

| Caso | Objeto | A · Automatización | L · Laboratorio | F · Física | Estado global |
| --- | --- | --- | --- | --- | --- |
| D441-01 | Manual solicitado | 1 ✓ | 2 ✓ | 1 ✓ | Aprobada |
| D441-02 | Manual detectado | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-03 | Manual desplazado por aviso | 1 ✓ | 2 ✓ | 1 ✓ | Aprobada |
| D441-04 | Aislamiento y permisos | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-05 | Errores y glosario | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-06 | Modos porcentuales | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-07 | Brillo en reglas | 1 ✓ | 1 ✓ | — | Aprobada |
| D441-08 | Plantillas y avisos | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-09 | Formularios y acciones nativas | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-10 | Conservar los seis valores raw | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-11 | Extremos, null y Apagada | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-12 | Unidades y rangos | 1 ✓ | 1 ✓ | — | Aprobada |
| D441-13 | Alta de modo con editor abierto | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-14 | Renombre, baja e identidad | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-15 | Zonas, avisos y homónimos | 1 ✓ | 3 ✓ | — | Aprobada |
| D441-16 | Versiones y recarga | — | 4 ✓ | — | Aprobada |
| D441-17 | Eliminar modo inactivo | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-18 | Eliminar modo activo y Apagada | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-19 | Eliminar modo enmascarado | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-20 | Eliminar con dependencias | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-21 | Cancelación, foco y conflictos | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-22 | Comparación visual | — | 1 ✓ | — | Aprobada |
| D441-23 | Navegación, accesibilidad y borradores | 1 ✓ | 4 ✓ | — | Aprobada |
| D441-24 | Actualización, recarga, reinicio y reversión | 1 ✓ | 2 ✓ | 1 ✓ | Aprobada |
| D441-25 | Regresión, restauración y voz | 1 ✓ | 1 ✓ | 1 ✓ con limitación | Aprobada |

## Seguimiento tras R.2 y R.3

R.2 acreditó D441-21/L03 en `e18bdc1`. El fallo histórico permanece registrado en `dab1c5e`. Antes de R.3 constaban 16 casos completos, 9 parciales y 69/78 variantes acreditadas, con 23/23 A, 34/43 L y 12/12 F agrupadas.
[C.2 histórica](laboratory-c2.md) · [R.2](r2/Informe-auditoria.md) · [R.3](r3/README.md).

D441-25 conserva F4-06 como no reproducida y la protección de red solo en el alcance observable, sin medición de paquetes Zigbee. D441-11 conserva el antecedente visual OBS-D441-C-01. Abel confirmó su cierre en `2a530a0`, con brillo raw 77 antes y después del cambio de color. [Resultados y conciliaciones F1–F4](owner-physical-results.md).

La misma traza de las dos luces Demo se cita en D441-01, 03 y 04
porque ejercitó garantías distintas. El recuento integral usa
IDs oficiales. Los resultados de B.1 a B.4 sobre árboles distintos
permanecen en su historial. La evidencia móvil reutilizada proviene
de B.5 sobre `dab1c5e`, Core 2026.12.2, con su propio alcance.
[Resultado anterior de B.5](../b5-evidence/owner-results.md).
