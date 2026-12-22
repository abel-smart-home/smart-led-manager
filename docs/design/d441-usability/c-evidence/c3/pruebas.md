# Validación técnica del candidato C.3

SHA funcional `2a530a0814b6e6efb33f54078d75a0d322bd133c`, árbol `74b60b7a69a178c9c33e124276467a7ad965206f`.

| Control | Rama | PR #3 |
| --- | --- | --- |
| Ruff, pytest con Core 2026.11.0 | 391 aprobadas, 88 % global mostrado con cobertura de ramas | 391 aprobadas, 88 % |
| Ruff, pytest con Core 2026.11.2 | 391 aprobadas, 88 % | 391 aprobadas, 88 % |
| Ruff, pytest con Core 2026.11.3 | 391 aprobadas, 88 % | 391 aprobadas, 88 % |
| Frontend | 47 aprobadas | 47 aprobadas |
| Chromium con Core instalado | Aprobado | Aprobado |
| `browser_update` | Aprobado | Aprobado |
| Hassfest y HACS/Marketplace | Aprobados | Aprobados |

- Rama. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49475333202) · [Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49475333142).
- PR #3. [CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49475338522) · [Hassfest y HACS/Marketplace](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49475338484).

## Comprobación focalizada

- Las pruebas frontend distinguieron el rango fijo, el resumen de brillo conservado y Apagada, en español e inglés. Verificaron la escala y los porcentajes de los valores extremos y representativos mediante la lógica existente.
- El ensayo instalado recorrió la casilla y la recuperación del foco, el guardado con brillo nulo, 100 %/255 al reabrir y desmarcar, los porcentajes 1, 50, 75 y 100 %, la restauración y el guardado exactos de 1, 2, 127, 128, 254 y 255, y la confirmación o descarte del borrador. Guardó un cambio de color con brillo nulo. Mientras editó el color y simuló, el estado de la luz Demo siguió igual y la suscripción de Home Assistant registró cero llamadas a los servicios de luz para ese destino.
- La regresión instalada comprobó reglas, avisos, ambos accesos de eliminación, foco tras eliminar, conflicto y continuidad de avisos compatibles. Los resultados previos de R.2 y R.3 mantienen su clasificación original. [Registro del ensayo instalado](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49475333202/job/152305431414).
- En Windows local pasaron Ruff, 47 pruebas frontend y la regresión DOM en Chrome con fixture. El arranque de Core en Windows nativo fue rechazado y pytest local se detuvo al importar `fcntl`. La ejecución Python, las capturas y las pruebas instaladas acreditadas proceden del entorno Linux de CI.

Abel aprobó la campaña física focalizada R.2/C.3 sobre este SHA, con VF-01 a VF-10 aprobadas. [Registro del propietario](aprobacion-propietario.md).
