# Aprobación del propietario y cierre de la intervención independiente de CI

El 12 de diciembre de 2026 en America/Tijuana, Abel aprobó la campaña
de DEC-D441-11 sobre `bf9836e9ee6cdb020dea8a09a949c9bad0c6ce07` y aceptó
los riesgos residuales. La campaña queda cerrada en el alcance
ejecutado. [Registro estructurado](owner-report.json).

| Incidencia | Clasificación aceptada | Riesgo residual |
| --- | --- | --- |
| CI-01 | No reproducida | Causa histórica abierta. Las importaciones nativas pueden volver a fallar |
| CI-02 | No reproducida | Causa histórica del timeout de Chromium abierta |
| CI-03 | Mitigada en el instrumento | Causa remota sin confirmar. La sonda local distingue navegación, cierre del target y desconexión |

Se mantienen el historial de fallos y éxitos, el primer error, la
identidad de contexto, la prohibición de reenviar mutaciones
automáticamente y los límites de los búferes. El plazo de arranque
sigue en 20 s. La prueba de actualización conserva perfil y caché,
incluido el fallo histórico deliberado de `panelNavigation`.
Los sondeos HTTP repetidos podían desplazar hitos antiguos. La
verificación final conserva las transiciones y recuperó los hitos
de arranque en ambas trazas de actualización. [Campaña](campaign.md) ·
[Historial](historical-comparison.md) · [Huellas](SHA256SUMS.txt).

## Línea base histórica aprobada

391 pruebas Python por Core 2026.11.0, 2026.11.2 y 2026.11.3,
87,68 % de cobertura con ramas, 44 pruebas Node, Ruff, Chromium,
`browser_update`, Hassfest y HACS/Marketplace. Las cuatro
ejecuciones finales pasaron en su primer intento.
[Rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946028380) ·
[PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946033294) ·
[Validadores rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946028386) ·
[Validadores PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946033297).

[Chromium rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946028380/artifacts/16605295249) ·
[Actualización rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946028380/artifacts/16605166113) ·
[Actualización PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48946033294/artifacts/16605086212).

Si reaparece un fallo en la verificación ordinaria de C, se conservará
la evidencia y se clasificará el impacto. La autorización actual cubre
el cierre documental y C. Una nueva campaña independiente requiere
otra decisión.

## Inicio de D.4.4.1-C

C parte de 0/25 casos integrales, sobre el candidato `dab1c5e` con el
árbol `1de2fd0726d74941ebbccd0af535c0ba4128f2ef` y el instalador
B.5 aprobado. B suma 56/56 en cinco candidatos y OBS-NAV-01 sigue
cerrada. [Consolidación de B](../b-closure.md) ·
[Plan de 25 casos](../acceptance-criteria.md).
