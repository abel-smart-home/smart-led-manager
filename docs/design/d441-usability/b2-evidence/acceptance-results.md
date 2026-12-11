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
