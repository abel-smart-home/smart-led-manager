# CI ordinaria de C.2-R.3

La primera publicación documental, `90bb4a22d41ed2993cd5ab5159604d603a80b5b4`, y la corrección del manifiesto conservan el componente, las pruebas y la infraestructura de CI de `e18bdc1`. Los controles se iniciaron automáticamente en rama y en el PR #3. Los enlaces de Actions muestran el resultado final de cada trabajo.

| Comprobación | Rama en `90bb4a2` | PR #3 en `90bb4a2` |
| --- | --- | --- |
| Ruff y pytest en Core 2026.11.0, 2026.11.2 y 2026.11.3 | Aprobados, 391 pruebas por versión y 88 % global mostrado en la consola de cobertura con ramas | Aprobados en las tres versiones |
| Frontend | 46 aprobadas | Aprobado |
| Chromium instalado | En ejecución al registrar esta tabla | En ejecución al registrar esta tabla |
| `browser_update` | Falló durante la segunda actualización histórica al cargar un módulo nativo de Home Assistant | En ejecución al registrar esta tabla |
| Hassfest y HACS/Marketplace | Aprobados | Aprobados |

- Rama. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49470830150) · [Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49470830174).
- PR #3. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49470837910) · [Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49470838136).

El registro de rama de `browser_update` muestra un error de importación dinámica bajo `/frontend_latest/` de Home Assistant. Es compatible con la incidencia CI-01 ya documentada. El registro permite ubicar el fallo y deja abierta su causa raíz. Se conservaron las aserciones y se usó únicamente la CI que dispara cada publicación. [Trabajo de rama en `90bb4a2`](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49470830150/job/152290465996) · [Antecedente de rama en `237907c`](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49425577505).

La corrección del manifiesto deja sus comprobaciones asociadas al SHA que figura en los controles de GitHub. [Actions de la rama](https://github.com/abel-smart-home/smart-led-manager/actions?query=branch%3Afeat%2Fv0.1.0-alpha.3-c2) · [Comprobaciones del PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3/checks).
