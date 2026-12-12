# Matriz integral de D.4.4.1-C

**4/25 casos con todas sus variantes acreditadas en el alcance exigido, 21/25 parciales, 0 fallidos y 0 íntegramente sin ejecutar.** La aprobación integral del propietario permanece pendiente. Ninguna variante física se ejecutó en este encargo.

Cada columna indica el resultado de variantes distintas de ese nivel.
En la tabla, ✓ significa aprobada dentro de su entorno, y — indica que
ese nivel no aplica. Una variante parcial o pendiente impide aprobar
globalmente el caso. El registro estructurado identifica cada variante,
procedimiento, origen, fecha, SHA, Core y responsable.
[Registro por variante](acceptance-results.json) · [Plan original](../acceptance-criteria.md).

| Caso | Objeto | A · Automatización | L · Laboratorio | F · Física | Estado global |
| --- | --- | --- | --- | --- | --- |
| D441-01 | Manual solicitado | 1 ✓ | 2 ✓ | 1 pendiente | Parcial |
| D441-02 | Manual detectado | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-03 | Manual desplazado por aviso | 1 ✓ | 2 ✓ | 1 pendiente | Parcial |
| D441-04 | Aislamiento y permisos | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-05 | Errores y glosario | 1 ✓ | 1 ✓, 1 pendiente | — | Parcial |
| D441-06 | Modos porcentuales | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-07 | Brillo en reglas | 1 ✓ | 1 parcial | — | Parcial |
| D441-08 | Plantillas y avisos | 1 ✓ | 1 parcial | 1 pendiente | Parcial |
| D441-09 | Formularios y acciones nativas | 1 ✓ | 1 ✓, 1 parcial | — | Parcial |
| D441-10 | Conservar los seis valores raw | 1 ✓ | 1 ✓, 1 parcial | — | Parcial |
| D441-11 | Extremos, null y Apagada | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-12 | Unidades y rangos | 1 ✓ | 1 parcial | — | Parcial |
| D441-13 | Alta de modo con editor abierto | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-14 | Renombre, baja e identidad | 1 ✓ | 2 ✓ | — | Aprobada |
| D441-15 | Zonas, avisos y homónimos | 1 ✓ | 2 ✓, 1 pendiente | — | Parcial |
| D441-16 | Versiones y recarga | — | 3 ✓, 1 pendiente | — | Parcial |
| D441-17 | Eliminar modo inactivo | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-18 | Eliminar modo activo y Apagada | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-19 | Eliminar modo enmascarado | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-20 | Eliminar con dependencias | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |
| D441-21 | Cancelación, foco y conflictos | 1 ✓ | 1 ✓, 1 pendiente | — | Parcial |
| D441-22 | Comparación visual | — | 1 ✓ | — | Aprobada |
| D441-23 | Navegación, accesibilidad y borradores | 1 ✓ | 3 ✓, 1 pendiente | — | Parcial |
| D441-24 | Actualización, recarga, reinicio y reversión | 1 ✓ | 2 ✓ | 1 pendiente | Parcial |
| D441-25 | Regresión, restauración y voz | 1 ✓ | 1 ✓ | 1 pendiente | Parcial |

## Variantes aún abiertas

- **D441-01** · F, Manual explícito P60 y recuperación observada.
- **D441-02** · F, Detección externa y dos manuales.
- **D441-03** · F, Aviso P90 con manual desplazado.
- **D441-05** · L, Fallo de Store inyectado en HAOS y pérdida de socket en el navegador instalado.
- **D441-06** · F, Respuesta cualitativa con 1 %, 50 %, 75 % y 100 %.
- **D441-07** · L, Edición gráfica de reglas sencillas, avanzadas y temporales.
- **D441-08** · L, Plantilla de temperatura y controles de avisos · F, Aviso fijo, animado, pausa y reanudación.
- **D441-09** · L, Formulario nativo con mantener, convertir y conservar.
- **D441-10** · L, Edición nativa repetida.
- **D441-11** · F, Conservar brillo, 1 %, Apagada y aviso sobre Apagada.
- **D441-12** · L, Controles con unidades nativas.
- **D441-15** · L, Protocolo gráfico por cada mutación de zona con referencias abiertas.
- **D441-16** · L, Matriz gráfica .11.0, .11.2 y .12.0, navegación, perfil nuevo y borrador nativo.
- **D441-17** · F, Base seleccionado y eliminación de una copia inactiva.
- **D441-18** · F, Activo o Apagada con y sin ganador alternativo.
- **D441-19** · F, Avisos guardado y ad hoc, retirar modo y probar P20 al final.
- **D441-20** · F, Interruptor opcional y dependencias creadas exclusivamente para la prueba.
- **D441-21** · L, Inyección instalada de fallo de persistencia al borrar.
- **D441-23** · L, Lector de pantalla dedicado.
- **D441-24** · F, Origen real, catálogo, recarga y reinicio con configuración restaurada.
- **D441-25** · F, ZHA, Matter Hub y Alexa, una orden por ejecución, recuperación y restauración.

La misma traza de las dos luces Demo se cita en D441-01, 03 y 04
porque ejercitó garantías distintas. El recuento integral usa
IDs oficiales. Los resultados de B.1 a B.4 sobre árboles distintos
permanecen en su historial. La evidencia móvil reutilizada proviene
de B.5 sobre `dab1c5e`, Core 2026.12.2, con su propio alcance.
[Resultado anterior de B.5](../b5-evidence/owner-results.md).
