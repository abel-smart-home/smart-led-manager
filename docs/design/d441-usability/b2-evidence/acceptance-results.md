# Registro parcial de pruebas de B.2

| Core | Frontend oficial | Entorno previsto para la comprobación |
| --- | --- | --- |
| 2026.11.0 | 20261028.4 | Matriz de integración Linux |
| 2026.11.2 | 20261028.6 | Matriz de integración Linux |
| 2026.11.3 | 20261028.8 | Matriz y navegador Chromium sobre Core oficial con Demo |
| 2026.12.0 | 20261125.4 | Inspección de fuentes. Recorrido instalado por acreditar |
| 2026.12.2 | 20261125.5 | Inspección de fuentes. Recorrido instalado por acreditar |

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
en `browser_update`, en la reversión histórica a D.1. El cierre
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
