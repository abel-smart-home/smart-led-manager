# Campaña de CI y criterios de salida

## Campaña acotada

Se ejecutó el recorrido instrumentado `15d61b7` con los
disparadores normales de la rama y su PR. Pasaron ambos
`browser` y ambos `browser_update`, las tres versiones de Core
de la matriz, Ruff, frontend, Hassfest y HACS/Marketplace. La
instrumentación tuvo 42 pruebas Node, dos más que B.5. No se
solicitaron repeticiones manuales para esta comparación.

| Job | Rama | PR #3 |
| --- | --- | --- |
| Core instalado 2026.11.3 y 2026.12.2 | [150539471560](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945267261/job/150539471560) | [150539486587](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945271633/job/150539486587) |
| Perfil único, actualizaciones y reversiones | [150539472589](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945267261/job/150539472589) | [150539486892](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945271633/job/150539486892) |
| Hassfest y HACS/Marketplace | [48945267299](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945267299) | [48945271604](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945271604) |

El runner fue Linux x64, imagen Ubuntu 26.04 `20261129.15.1`,
Node `24.22.3` y Chrome `158.0.8127.88` en las trazas con
arranque retenido. Los artefactos verificaron CRC y SHA-256.
Los tiempos y cuentas de red se refieren a los eventos
retenidos en cada archivo.
[Resumen con hashes y metadatos](evidence/initial-campaign.json) ·
[Browser rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945267261/artifacts/16603878919) ·
[Browser PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945271633/artifacts/16603923879) ·
[Actualización rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945267261/artifacts/16604378810) ·
[Actualización PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48945271633/artifacts/16604114771).

## CI-01 — No reproducida en la campaña inicial

El control local reprodujo la excepción de importación con HTTP
404 explícito en un recurso de prueba. Registró respuesta desde
red y `net::ERR_ABORTED` en el mismo request. Esta causalidad
corresponde a la sonda, no a los chunks históricos de HA.

Los dos recorridos instalados conservaron la misma caché y las
once fases históricas. Las muestras retenidas de red nativa de
`browser_update` registran HTTP 200, incluidas respuestas
servidas por el worker. Las trazas conservan la reproducción
deliberada de `panelNavigation` en la fase `broken`.
Sigue abierta la causa de la importación nativa intermitente.
Se conserva la política de caché y el service worker. Una futura
reaparición debe correlacionar HTTP, fichero, loader y estado
de Core antes de proponer una corrección causal.
[Control local](evidence/browser-controls.json) · [Historial](historical-comparison.md).

## CI-02 — Timeout histórico no reproducido

Los controles Windows con Node 24.16.0 distinguieron `ENOENT` de
un proceso que salió con código 9 antes de abrir DevTools. En
Chrome 158.0.8127.109 el control publicó el puerto, respondió a
`/json/version`, abrió el target y terminó retirando el perfil.
En los cuatro arranques instalados visibles en los dos jobs
`browser` de Linux, desde lanzamiento a CDP listo transcurrieron
236, 250, 792 y 8617 ms. Son observaciones individuales, no una
distribución general. El plazo de arranque se mantiene en 20 s.
El instrumento distingue las fases y devuelve el error temprano
cuando el proceso ya terminó. El timeout Linux sigue abierto.
[Controles de lanzamiento](evidence/launch-controls.json) ·
[Control de navegador](evidence/browser-controls.json).

## CI-03 — Mitigada en el instrumento

Se reprodujo localmente `Inspected target navigated or closed`
con el target vivo y con cambio de loader y contexto. El
documento nuevo respondió y se observó una única petición de
control, aun cuando se perdió su evaluación. Un cierre real
produjo también una señal del socket. `Target.targetDestroyed`
distinguió ese cierre de la desconexión controlada con target
todavía presente. La primera versión de la expectativa del
control sólo admitía `Target closed` o `DevTools disconnected`.
Se ajustó a la señal de transporte observada y se conservó
la comprobación de `Target.targetDestroyed`.

Los comandos pendientes ahora reciben error explícito al perder
la conexión y cada evaluación se emite una vez. Los diagnósticos
secundarios de captura, liberación manual y navegación devuelven
el error original cuando su propia lectura falla. Una prueba
Node comprueba esa garantía por identidad del error. El mecanismo
local queda acreditado. Los fallos remotos históricos siguen sin
atribución concluyente.
[Traza con los tres controles](evidence/browser-controls.json).

## Ajuste antes de la verificación final

Las primeras trazas de `browser_update` llenaron 512 hitos con
sondeos HTTP repetidos. En el PR, 419 entradas del búfer
correspondían a esos sondeos. El inicio de Chromium quedó fuera
de ambos artefactos de actualización. Se retienen ahora las
transiciones por endpoint en cada fase, incluyendo su latencia.
Se conserva la frecuencia real de sondeo, su condición de éxito
y las aserciones del recorrido. Una prueba repite 600 estados
iguales y exige conservar el arranque y cada cambio de estado.

La suite integrada local en Windows quedó limitada por la
dependencia `fcntl` del complemento de pruebas de Home Assistant.
Ruff pasó en local. La matriz Linux conserva la verificación
integrada. El código de `custom_components/smart_led_manager/`
continúa congelado, por lo que el instalador de B.5 sigue siendo
el que corresponde a los bytes aprobados del componente.
