# D.4.5 · Registro del propietario

| Dato | Resultado |
| --- | --- |
| Candidato instalado | `2a530a0814b6e6efb33f54078d75a0d322bd133c` |
| Inventario y versiones confirmados | Inventario físico sin cambios, confirmado por Abel. Versiones específicas de cada hito no documentadas. |
| Inicio efectivo, America/Tijuana y desfase UTC | 15/12/2026, 14:20 (America/Tijuana). Desfase no comunicado. |
| Seguimiento | 21/12/2026, 13:33 (America/Tijuana), 143 h 13 min transcurridas. Uso activo aparentemente correcto según Abel, con una observación de usabilidad. |
| Fin efectivo y duración | Cierre aprobado por Abel. Último tiempo cuantificado: 143 h 13 min sobre el candidato original. Fecha/hora de fin efectiva no documentada. |
| Diagnóstico inicial y final | No documentados individualmente. |

| Hito o uso observado | Hora local | Resultado y evidencia |
| --- | --- | --- |
| Inicio · Inventario, Base, modo y liberación | 15/12/2026, 14:20 | Inicio confirmado; detalle de operaciones no documentado. |
| 24 h · Regla, aviso, prioridades y manual | No documentada | Hito individual no documentado. |
| 48 h · Script, Alexa, catálogo y actividad | No documentada | Hito individual no documentado. |
| 72 h · Configuración, diagnóstico y retorno habitual | No documentada | Hito individual no documentado. |
| Recuperación ante evento natural, si ocurrió | No documentada | No documentada. |
| Reinicio natural o de mantenimiento, si ocurrió | No documentada | No documentado. |

| Incidencia e intervalo | Esperado y observado | Ganador, estado ZHA y respuesta física | Registro y recuperación |
| --- | --- | --- | --- |
| Observación comunicada el 21/12/2026 a las 13:33 | Un modo solicitado por Alexa no recupera el control tras un cambio manual detectado bajo `respect`. | Solicitud manual prioritaria (60) según el código del candidato; detalle físico y registros no aportados. | Intervención D.4.5-R.1 autorizada. [Validación focalizada](haos-d45-mr-checks.md). |

## Confirmación final del propietario

- Inventario físico sin cambios.
- Modos, reglas, automatizaciones y avisos habituales funcionando correctamente.
- Sin pérdida de configuraciones, entidades o preferencias.
- Sin errores relevantes, bloqueos o ejecuciones espontáneas atribuibles a Smart LED Manager.
- Iluminación habitual restaurada y funcionamiento correcto con el último
  candidato `ff5408c20a3d7845b9f85509484aa46b5976d7f6`.

El propietario cerró D.4.5 y aprobó el resultado focalizado de D.4.5-R.1,
4/4 sobre el último candidato. Su observación indica que funciona excelente
y que puede alternar entre modos predefinidos y control manual conservando
las automatizaciones. Las 143 h 13 min corresponden únicamente a
`2a530a0`. Los detalles de restos temporales, versiones y diagnósticos
por hito no aportados permanecen no documentados.
[Resultados VF-MR](haos-d45-mr-checks.md).
