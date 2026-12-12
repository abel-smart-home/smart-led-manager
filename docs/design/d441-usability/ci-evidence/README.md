# Intervención independiente de CI · DEC-D441-11

La autorización del 11 de diciembre de 2026 cubre CI-01, CI-02 y
CI-03, con el componente congelado en el árbol
`1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. El punto de partida
documental es `f3fcdf515dbaf8e6c47bb34ef19bb7933e52c835`.
[Cierre de B](../b-closure.md) · [Investigación histórica](../research/ci-investigation.md).

El candidato funcional sigue siendo `dab1c5e`. La línea base
aprobada en Linux fue de 391 pruebas Python por Core 2026.11.0,
2026.11.2 y 2026.11.3, 87,68 % de cobertura con ramas y 40 de
frontend. Chromium incluyó los Core instalados 2026.11.3 y
2026.12.2. Se conservaron Ruff, Hassfest y HACS/Marketplace.
[Línea base B.5](../b5-evidence/owner-results.md).

El propietario aprobó y cerró la campaña el 12 de diciembre de 2026.
Aceptó CI-01 y CI-02 como no reproducidas y CI-03 como mitigada en el
instrumento. Las causas históricas conservan su clasificación.
[Aprobación y riesgos residuales](owner-approval.md).

- [Comparación de ejecuciones históricas](historical-comparison.md)
- [Campaña, cambios y dictamen por incidencia](campaign.md)
- [Huellas de la evidencia conservada](SHA256SUMS.txt)

## Inventario

| Superficie | Instrumento |
| --- | --- |
| Matriz Linux y validadores | `.github/workflows/ci.yml`, `.github/workflows/marketplace.yml`, Node 24, Python 3.14 y dependencias de `requirements_test.txt` |
| Preparación, ConfigEntry y sesión | `ha-browser-session.mjs`, `ha-chromium.mjs` y `ha-ci-trace.mjs` |
| Core 2026.11.3 y 2026.12.2, Demo | `ha-browser.mjs` y `ha-b5-core.mjs`, contenedores oficiales |
| Historial con la misma caché | `ha-upgrade.mjs` y `ha-brightness-upgrade.mjs`, archivo Git de revisiones históricas y Core 2026.11.3 |
| Formularios, menú, catálogo y operaciones administrativas | `ha-native-brightness.mjs`, `ha-panel-navigation.mjs`, `ha-selector-refresh.mjs`, `ha-manual-release.mjs` y `ha-mode-deletion.mjs` |
| Controles pequeños y reproducción aislada | `ha-ci-trace.test.mjs` y `ha-ci-controls.mjs` |

`loaded` comprueba las cinco tarjetas, ruta e identidad de
ConfigEntry. `graph` exige el inventario de módulos y sus hashes,
rutas, estados HTTP y cero errores fuera de la reproducción
histórica. `nativeCache` confirma el worker y los bytes de C.2.5
en CacheStorage. `restart` aparca la pestaña y vuelve al panel
después de comprobar la ConfigEntry. El recorrido conserva la
reproducción deliberada de `panelNavigation`, las regresiones
B.1–B.5 y las reversiones. El aviso de C.2.5 sobre
`device_registry.devices.values()` pertenece al código histórico.

## Matriz de hipótesis

| Incidencia | Evidencia disponible al iniciar | Distinción buscada |
| --- | --- | --- |
| CI-01 | Chunk nativo distinto por repetición, en dos fases históricas. ConfigEntry esperada por el instrumento | Solicitud y loader, HTTP/error de red, worker o caché, Core listo y tiempos. La evidencia previa no identifica el origen de la excepción |
| CI-02 | El fallo Linux agotó la espera de publicación del puerto. En A arrancó Chromium en Windows | Proceso creado, salida, puerto, HTTP de DevTools, target, WebSocket, tiempo y retirada del perfil |
| CI-03 | Mismo error reproducido en A con target vivo al cambiar de documento. Dos fallos remotos sin trazas equivalentes | Contexto anterior, loader nuevo, cierre real de target, socket o excepción ordinaria. Primera excepción antes de diagnóstico |

## Lectura y reproducción

Los JSON registran UTC y tiempo monotónico en milisegundos. En
`firstFailures` se conserva el primer error por fase y clase.
`milestones` retiene arranque, estados HTTP, cierre y otros hitos
de alto interés. `recent` conserva hasta 2400 eventos recientes.
Los estados `disk`, `worker` y `workerSource` provienen de CDP.
Los campos ausentes significan que el evento no proporcionó esa
observación. El ID de solicitud enlaza red, frame y loader.

Las evaluaciones registran comando, archivo y línea, target y
contexto. Las expresiones, cargas WebSocket, cabeceras, cookies,
credenciales y parámetros de URL quedan fuera del artefacto.
Los registros de salida del proceso conservan marcadores
reconocidos. El perfil temporal se retira al finalizar.

Ejecutar desde la raíz:

```text
node --test tests/frontend/*.test.mjs
node tests/frontend/ha-ci-controls.mjs <ejecutable-chrome> <carpeta-nueva>
```

Este último comando inicia Chrome en un perfil desechable y un
servidor local de control. Comprueba arranque correcto, ejecutable
ausente, salida prematura, importación válida y con HTTP 404,
excepción ordinaria, cambio de documento con target vivo, cierre
real de target y desconexión. La única mutación de control es una
petición local contada en la prueba. Los recorridos instalados
usan los mismos jobs históricos.
[Protocolo Network](https://chromedevtools.github.io/devtools-protocol/tot/Network/) ·
[Page](https://chromedevtools.github.io/devtools-protocol/tot/Page/) ·
[Runtime](https://chromedevtools.github.io/devtools-protocol/tot/Runtime/) ·
[Target](https://chromedevtools.github.io/devtools-protocol/tot/Target/).

Las cuatro ejecuciones de la base documental completaron en
[push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48944594545),
[PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48944601017),
[validadores de push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48944594450)
y [validadores de PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48944601009).
La instrumentación de `15d61b7` utiliza los disparadores normales
en [push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945267261)
y [PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945271633).
