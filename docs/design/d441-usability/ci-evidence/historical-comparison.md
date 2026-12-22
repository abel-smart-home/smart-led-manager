# Comparación de ejecuciones anteriores

Se revisaron los jobs indicados y sus contrapartes. La muestra se
seleccionó por incidencia y sirve para comparar fases, mensajes y
presencia de instrumentación. No estima una frecuencia global.

| Caso | Fase observada | Fallo previo | Contraparte |
| --- | --- | --- | --- |
| CI-01 en A | Reversión relacionada con D.1, aserción de errores en `graph` | [147058458435, chunk 96500](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47942239565/job/147058458435) · [147162580569, chunk 74629](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47972735246/job/147162580569) | [Push 47972726728](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47972726728/job/147162552602) · [Repetición 147164362189](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47972735246/job/147164362189) |
| CI-01 en A | Reversión D.3 → D.2 | [147061271065, chunk 61761](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47942239565/job/147061271065) | [PR satisfactorio de la consolidación posterior](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999757448/job/147251743809) |
| CI-01 en B.2 | Reversión D.3 → D.2 | [149737578254, chunk 70464](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48712072092/job/149737578254) | [Push del mismo SHA](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48712066485) · [Candidato anterior 15a874b](../b2-evidence/acceptance-results.md) |
| CI-01 en B.4 | Reversión D.3 → D.2 | [150458433654, chunk 81058](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920558021/job/150458433654) | [Repetición 150460475497](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920558021/job/150460475497) |
| CI-01 en B.5 | Reversión D.3 → D.2 | [150505940586, chunk 84663.ebd149f28d43ee7a.js](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958461/job/150505940586) | [Repetición 150507519808](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958461/job/150507519808) · [PR 150505954256](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934962611/job/150505954256) |
| CI-02 | Antes de conectar a DevTools | [147094755458, espera de Chromium agotada](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47952727662/job/147094755458) | [Sonda local histórica, dos arranques](../research/evidence/cdp-local.json) |
| CI-03 | Captura del panel instalado | [147251720907](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999751203/job/147251720907) · [147254971606](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999751203/job/147254971606) | [PR 147251743817](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999757448/job/147251743817) · [Sonda histórica, dos contextos destruidos con target vivo](../research/evidence/cdp-local.json) |

La excepción de CI-01 fue `Failed to fetch dynamically imported module`
en `frontend_latest/`, y la de CI-03 fue `Runtime.evaluate: Inspected
target navigated or closed`. Las contrapartes con éxito delimitan la
intermitencia de la muestra. Los registros previos carecen del HTTP,
origen de caché, frame/loader o proceso necesarios para atribuir una
causa. [Registros de A](../research/evidence/ci-history.json).
