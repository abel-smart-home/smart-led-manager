# Registro parcial de pruebas de B.2

| Core | Frontend oficial | Entorno previsto para la comprobación |
| --- | --- | --- |
| 2026.11.0 | 20261028.4 | Matriz de integración Linux |
| 2026.11.2 | 20261028.6 | Matriz de integración Linux |
| 2026.11.3 | 20261028.8 | Matriz y navegador Chromium sobre Core oficial con Demo |
| 2026.12.0 | 20261125.4 | Inspección de fuentes. Recorrido instalado por acreditar |
| 2026.12.2 | 20261125.5 | Recorrido instalado y revisión visual del propietario en HAOS VirtualBox |

El artefacto de `browser` contiene `d441-b2` cuando completa su
recorrido. Su inventario distingue formularios, persistencia, datos de
las acciones guardadas y capturas. Los resultados efectivos, SHA y
enlaces se registran en el [PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3).

En `6ac718c`, Chromium en el push y el PR completó tres comprobaciones
persistidas de modos, ocho recorridos de acciones nativas y once capturas
por ejecución. La matriz Python falló al consultar metadatos globales
del fixture, después de ejecutar los scripts. Los servicios de luz
simulados carecían de metadatos locales y Core intentó importar
`hassil` mediante un componente ajeno. Se aplicó al fixture de B.2 la
misma preparación de servicios simulados que usa la suite existente.
El push de esa revisión también registró una importación nativa fallida
en `browser_update`, al reinstalar D.1 después de volver a C.2.6. El cierre
documental `195bc91` registró un arranque de Chromium agotado en el PR.
Estos antecedentes mantienen su clasificación y sus ejecuciones originales.
[Primer Chromium B.2](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48710367289/job/149731849576) ·
[Primer pytest B.2](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48710367289/job/149731849488) ·
[Importación nativa](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48710367289/job/149731849117) ·
[Cierre documental](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48708648581/job/149726115187).

La comprobación focalizada de actualización arranca primero B.1
`a19c02e` con copias de prueba de scripts y automatizaciones, ejecuta
acciones históricas e instala B.2 sobre la misma configuración. Compara
los enteros en el motor, el resultado de ejecución y los bytes YAML
antes y después. Usa el mismo entorno de navegador del recorrido de caché.

En `15a874b` pasaron las cuatro ejecuciones automáticas. El push y el
PR comprobaron ocho acciones históricas en B.1 y B.2, con el mismo
YAML y los mismos enteros tras ejecutar. En cada Core de la matriz
pasaron 362 pruebas y Ruff, con 87,02 % de cobertura de ramas.
Pasaron las 28 pruebas frontend, Chromium, `browser_update`, Hassfest
y HACS/Marketplace. Chromium, sobre Core 2026.11.3, comprobó tres
guardados de modos, ocho recorridos de acciones gráficas con guardado
y ejecución, y el rechazo de ambas claves sin crear una solicitud.
Las doce capturas de esa ejecución conservaron evidencia de los valores
y errores. La revisión visual detectó que el encuadre inicial de
algunos formularios dejaba el control de brillo fuera del área visible.
La comprobación de captura enfoca ese control sin cambiar el componente.
[CI push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48711126909) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48711131121) ·
[Validadores push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48711125592) ·
[Validadores PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48711131368).

La ejecución local en Windows pasó 316 pruebas, con 3 omitidas,
170 subpruebas y 80,66 % de cobertura. La suite integrada requiere
`fcntl`, por lo que su comprobación completa corresponde a Linux.

En el candidato `a9d9b3e` se conservaron las 362 pruebas por Core,
87,02 % de cobertura de ramas, 28 pruebas frontend, Ruff, Chromium,
Hassfest y HACS/Marketplace. El push completó `browser_update`. El
PR falló en una importación dinámica del frontend nativo de Home
Assistant al volver de D.3 a D.2, en el recorrido histórico anterior a
B.2. El incidente sigue abierto y su causa remota definitiva queda por
determinar. La revisión `15a874b` con el mismo árbol funcional pasó sus
cuatro ejecuciones. Core 2026.12.0 conserva el alcance de inspección.
[CI push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48712066485) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48712072092) ·
[Trabajo con fallo](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48712072092/job/149737578254) ·
[Artefacto de Chromium](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48712066485/artifacts/16486209475).

El propietario aprobó B2-01 a B2-12, las dos comprobaciones que
completan B2-10 y la validación visual en Core 2026.12.2. La
actualización de ocho scripts y automatizaciones históricas,
los ocho recorridos gráficos, los tres modos persistidos y las
doce capturas corresponden al laboratorio de Codex sobre Core
2026.11.3 y frontend 20261028.8. [Resultados del propietario](owner-results.md).

| Caso | Alcance de las comprobaciones parciales |
| --- | --- |
| D441-09 y D441-10 | Conversión Python/JS, fórmulas completas, fórmulas contra valores de laboratorio, precisión de raw al abrir, editar y guardar. |
| D441-11 y D441-12 | Valores límite, null, Apagada, unidades y validación de porcentaje. |
| D441-22 y D441-23 | Controles nativos de Home Assistant y navegación en los editores. Las capturas usan zoom y temas de la interfaz instalada. |
| D441-24 | Cambios de revisión, borrador numérico, persistencia de definiciones y datos de scripts y automatizaciones. |
| D441-25 | Suite Linux, Ruff, frontend, Chromium, browser_update y validadores existentes. |

Los casos integrales D441-01 a D441-25 siguen pendientes. El recorrido
físico previo en Core 2026.12.2 corresponde a B.1. Los pendientes CI-01,
CI-02 y CI-03 siguen en la [investigación independiente](../research/ci-investigation.md).
