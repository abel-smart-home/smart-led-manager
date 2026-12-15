# CI ordinaria del candidato funcional

Commit `e18bdc14735d52d5b8c6e1c6687395e2400c071c`. Se ejecutaron los workflows existentes en los eventos `push` de `feat/v0.1.0-alpha.3-c2` y `pull_request` del PR #3. El commit documental posterior conserva el árbol probado del componente y los mismos archivos de pruebas y workflows.

| Comprobación | Rama | PR #3 |
| --- | --- | --- |
| Ruff y pytest, Core 2026.11.0 | 391 aprobadas, 87,68 % de ramas | 391 aprobadas, 87,68 % de ramas |
| Ruff y pytest, Core 2026.11.2 | 391 aprobadas, 87,68 % de ramas | 391 aprobadas, 87,68 % de ramas |
| Ruff y pytest, Core 2026.11.3 | 391 aprobadas, 87,68 % de ramas | 391 aprobadas, 87,68 % de ramas |
| Node | 46 aprobadas | 46 aprobadas |
| Chromium instalado | Aprobado | Aprobado |
| `browser_update` | Aprobado | Aprobado |
| Hassfest | Aprobado | Aprobado |
| HACS/Marketplace | Aprobado | Aprobado |

- Rama. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49424323162) · [Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49424323255).
- PR #3. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49424331172) · [Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49424331147).

La matriz Linux ejecutó la prueba de paridad Python/JavaScript que quedó omitida en la VM de R.2 por faltar Node. Los trabajos de navegador son regresión automatizada y las pruebas de escritura y fallo real constan por separado en HAOS. Las aprobaciones físicas anteriores mantienen su propio SHA. [Prueba omitida](prueba-python-omitida.md) · [Ensayo instalado de R.2](haos-d441-21.json).
