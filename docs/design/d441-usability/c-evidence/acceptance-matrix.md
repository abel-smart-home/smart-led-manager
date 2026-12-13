# Matriz integral de D.4.4.1-C

**15/25 casos completos en el alcance acreditado, 9/25 parciales, 1 fallido y 0 íntegramente sin ejecutar.** Quedan acreditadas 68/78 variantes: 23/23 automatizadas, 33/43 de laboratorio y 12/12 físicas agrupadas. Abel confirmó las comprobaciones físicas en `dab1c5e`. La aprobación integral sigue pendiente.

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
| D441-05 | Errores y glosario | 1 ✓ | 1 ✓, 1 parcial | — | Parcial |
| D441-06 | Modos porcentuales | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-07 | Brillo en reglas | 1 ✓ | 1 parcial | — | Parcial |
| D441-08 | Plantillas y avisos | 1 ✓ | 1 parcial | 1 ✓ | Parcial |
| D441-09 | Formularios y acciones nativas | 1 ✓ | 1 ✓, 1 parcial | — | Parcial |
| D441-10 | Conservar los seis valores raw | 1 ✓ | 1 ✓, 1 parcial | — | Parcial |
| D441-11 | Extremos, null y Apagada | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-12 | Unidades y rangos | 1 ✓ | 1 parcial | — | Parcial |
| D441-13 | Alta de modo con editor abierto | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-14 | Renombre, baja e identidad | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-15 | Zonas, avisos y homónimos | 1 ✓ | 2 ✓, 1 parcial | — | Parcial |
| D441-16 | Versiones y recarga | — | 3 ✓, 1 parcial | — | Parcial |
| D441-17 | Eliminar modo inactivo | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-18 | Eliminar modo activo y Apagada | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-19 | Eliminar modo enmascarado | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-20 | Eliminar con dependencias | 1 ✓ | 1 ✓ | 1 ✓ | Aprobada |
| D441-21 | Cancelación, foco y conflictos | 1 ✓ | 1 ✓, 1 fallida | — | Fallida |
| D441-22 | Comparación visual | — | 1 ✓ | — | Aprobada |
| D441-23 | Navegación, accesibilidad y borradores | 1 ✓ | 3 ✓, 1 parcial | — | Parcial |
| D441-24 | Actualización, recarga, reinicio y reversión | 1 ✓ | 2 ✓ | 1 ✓ | Aprobada |
| D441-25 | Regresión, restauración y voz | 1 ✓ | 1 ✓ | 1 ✓ con limitación | Aprobada |

## Variantes de C.2 sin acreditar

El fallo bloqueante D441-21/L03 detuvo C.3. [Resultados de C.2](laboratory-c2.md).

- **D441-05** · L, Fallo de Store inyectado en HAOS y pérdida de socket en el navegador instalado.
- **D441-07** · L, Edición gráfica de reglas sencillas, avanzadas y temporales.
- **D441-08** · L, Plantilla de temperatura y controles de avisos.
- **D441-09** · L, Formulario nativo con mantener, convertir y conservar.
- **D441-10** · L, Edición nativa repetida.
- **D441-12** · L, Controles con unidades nativas.
- **D441-15** · L, Protocolo gráfico por cada mutación de zona con referencias abiertas.
- **D441-16** · L, Matriz gráfica .11.0, .11.2 y .12.0, navegación, perfil nuevo y borrador nativo.
- **D441-21** · L, Fallo confirmado de persistencia al borrar con un mensaje de éxito incorrecto.
- **D441-23** · L, NVDA anunció la entrada a Modos. Queda el recorrido dedicado completo.

D441-25 conserva F4-06 como no reproducida y la protección de red solo en el alcance observable, sin medición de paquetes Zigbee. D441-11 conserva OBS-D441-C-01 como observación visual con la conservación física aprobada. [Resultados y conciliaciones F1–F4](owner-physical-results.md).

La misma traza de las dos luces Demo se cita en D441-01, 03 y 04
porque ejercitó garantías distintas. El recuento integral usa
IDs oficiales. Los resultados de B.1 a B.4 sobre árboles distintos
permanecen en su historial. La evidencia móvil reutilizada proviene
de B.5 sobre `dab1c5e`, Core 2026.12.2, con su propio alcance.
[Resultado anterior de B.5](../b5-evidence/owner-results.md).
