# Evidencias de D.4.2 con una tira física

El propietario ejecutó los doce casos con Raspberry Pi 5, ZHA y
una tira RGB, con 11 aprobados físicamente y D42-11 aprobado
parcialmente. Esta carpeta conserva el reporte estructurado y el texto
del error que el propietario compartió. El propietario aprobó
definitivamente D.4.2 y confirmó las siete comprobaciones de
restauración de su instalación. Los respaldos y adjuntos privados
se conservan fuera del repositorio.

| Registro | Uso |
| --- | --- |
| [Reporte estructurado](owner-report.json) | Entorno, atributos con la luz apagada, resultados por caso, revalidaciones y limitaciones declaradas por el propietario. Los datos no informados se dejan sin valor |
| [Mensaje de D1-05](d1-05-owner-log.txt) | Transcripción literal del error compartido por el propietario. El reporte incluye registrador, fuente, hora local y observación de la tira |
| [Ficha y resultados del propietario](../../haos-d42-owner-results.md) | Equipo real, ejecución física, alcance por subcaso y restauración confirmada |
| [Guía D42-01 a D42-12](../../haos-d42-checks.md) | Pasos, observaciones físicas, resultados esperados y limpieza |
| [Trazabilidad histórica](../../haos-test-plan.md#trazabilidad-física-de-d42) | Alcance acreditado en una tira y variantes que conservan su estado anterior |
| [Evidencia D.4.1](../d41-evidence/README.md) | Antecedentes de laboratorio, estados Demo y CI del componente aprobado |
| [Referencias del panel](../c26-evidence/README.md) | Orientación visual, incluidos estados, reglas y Diagnóstico |
| [Referencias de recuperación, avisos y apagado](../d1-evidence/README.md) | La recuperación sigue el diseño D.1. Los avisos con pausa y el modo Apagada tienen sus propias capturas de [D.2](../d2-evidence/README.md) y [D.3.1](../d31-evidence/README.md) |

## Qué acredita cada evidencia

| Evidencia | Qué muestra |
| --- | --- |
| Observación del propietario, con fecha, hora, acción y entidad | La respuesta de la tira física. Un vídeo es opcional |
| Ganadoras por luz, solicitudes activas y ejecuciones temporales | Qué intención resolvió el motor y qué plazo conservó |
| Eventos `call_service` de `light`, cuando se capturen | La hora y los datos de la invocación de Home Assistant |
| Atributos de la entidad y registros ZHA | El estado reportado, disponibilidad, atributos, advertencia o fallo de llamada |
| Capturas, simulador y regresiones de CI | Interfaz y comportamiento del software bajo las condiciones de su propia ejecución |

Una llamada exitosa y un reporte de estado pueden existir sin una
confirmación física. La clasificación física necesita el reporte del
propietario sobre la tira. Un ayudante cambiado desde Home Assistant
es una entrada controlada al motor y se registra como tal. Para los
intervalos aproximados, anota la resolución del reloj o del registro.
Las capturas de tráfico y el instrumental especializado quedan fuera
del recorrido ordinario.

La validación D.4.1 usó Demo en Core 2026.12.0. D.4.2 fue física en
Raspberry Pi con Core 2026.12.0, Supervisor 2026.12.0 y HAOS 18.5.
La matriz técnica histórica de `ea39287` corresponde a Core 2026.11.0,
2026.11.2 y 2026.11.3, con 339 pruebas por Core, 86,90 % de cobertura
de ramas y 21 pruebas frontend.

En D1-05 se registró a las 14:19:30 un fallo de envío mientras ZHA
seguía mostrando disponibilidad. Esa ocurrencia acredita el fallo
real y la recuperación física reportada con retorno de alimentación.
La transición a `unavailable`, las órdenes posteriores y el tiempo
de estabilización conservan el alcance descrito en los resultados.
[Detalle y revalidaciones](../../haos-d42-owner-results.md#revalidaciones-y-fallo-de-envío).

## Cuando haya una incidencia

1. Detén el caso y anota hora, SHA, entorno, entidad y objetivo de la
   orden. Conserva la configuración, el diagnóstico y las líneas
   de Core/ZHA del intervalo afectado. Comparte copias reducidas con
   datos privados y credenciales retirados.
2. Identifica qué capa difiere entre ganador, llamada, estado de ZHA
   y tira. Si es seguro, prueba el control nativo de la misma entidad
   bajo las mismas condiciones y con la intención de la integración
   liberada. Anota la reproducción mínima, impacto, frecuencia y
   severidad bajo un ID `INC-D42-xx`.
3. Si el problema apunta al componente, presenta la causa confirmada o
   hipótesis, el cambio mínimo y qué casos se repetirían. La aprobación
   del propietario precede a cualquier ajuste funcional. Una corrección
   autorizada requiere regresiones, CI completa, nuevo SHA, ZIP
   cotejado con Git y huella SHA-256.

Para D1-05, vincula el error real de envío con el estado todavía
disponible de la entidad al despachar. Una captura de un estado
`unavailable` corresponde al otro tramo de recuperación. El historial
de fallo inyectado sigue siendo una evidencia automatizada.
