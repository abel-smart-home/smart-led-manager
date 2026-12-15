# CI-R1 · Importaciones nativas durante Browser Update

Investigación sobre la rama `codex/ci-r1-browser-update`. La regresión original toma como referencia `2afb54662c30e094c92e79ed45d8ed879df2e83f`. El candidato físico sigue siendo `2a530a0814b6e6efb33f54078d75a0d322bd133c`, con árbol `74b60b7a69a178c9c33e124276467a7ad965206f`. Las diferencias de esta rama se limitan a workflows y sondas experimentales y a este informe.

## Reaparición y comparación

La primera petición observada del módulo nativo termina con `canceled: true` y `net::ERR_ABORTED` antes de recibir cabeceras HTTP. Una petición posterior obtiene 200 de red y otra obtiene 200 de CacheStorage. Las peticiones retienen el mismo frame y loader de la página del editor. El contexto por defecto de la excepción es el mismo que el creado para esa carga. Las cinco tarjetas aparecen después de la excepción. `graph()` comprueba finales y huellas de módulos de la integración, y falla al evaluar la colección de errores JavaScript. La fase deliberada `broken` conserva su aserción de `panelNavigation`.

| Evento de `d1-again` | Incidente C.3, módulo `17247.f2ac0dd00c8483ec.js` | Línea base 5, módulo `30398.26ad8bf23a5061e4.js` |
| --- | --- | --- |
| ConfigEntry cargada | 159051 ms | 147887 ms |
| Petición inicial | 5441.33 a 159207 ms | 5548.62 a 148125 ms |
| Cancelación de la petición inicial | 159233 ms | 148187 ms |
| Excepción en el contexto 2 | 159242 ms | 148188 ms |
| HTTP 200 de red | 5441.116 a 159321 ms | 5548.116 a 148292 ms |
| HTTP 200 de CacheStorage | 5441.126 a 159502 ms | 5548.127 a 148399 ms |
| Cinco tarjetas disponibles | 160008 ms | 148790 ms |

Los dos fallos y el éxito contemporáneo de C.3 comparten el digest de Core 2026.11.3, Chrome 158.0.8127.88, Node 24.22.3 y la imagen de runner `ubuntu26` `20261129.15.1`. La traza exitosa retiene ConfigEntry y las cinco tarjetas en `d1-again`. El búfer conserva solo los eventos recientes de red. La ausencia de una petición concreta en ese tramo de la traza exitosa deja indeterminado su recorrido de red.

[Fallo de C.3](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49476379920/job/152308864496) · [Artefacto](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49476379920/artifacts/16848698114) · [Éxito del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49476386775/job/152308885461) · [Artefacto](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49476386775/artifacts/16849013367) · [Línea base 5](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49657978803/job/152948551460).

## Antecedente de CI

Se cotejaron el historial de jobs, los controles locales de red, arranque y navegación, la campaña inicial y el cierre anterior. Los cuatro ZIP de actualizaciones de la campaña anterior conservaron las once fases y la reproducción deliberada de `panelNavigation`. El control HTTP 404 y el control local de navegación fueron experimentos sobre mecanismos distintos. Aquí las peticiones posteriores del archivo nativo obtienen 200 y las dos trazas fallidas documentan el mismo frame y loader durante los tres intentos. Las clasificaciones históricas CI-02 y CI-03 permanecen en su registro.

[Historial anterior](../historical-comparison.md) · [Controles y campaña previa](../campaign.md) · [Aprobación y riesgos aceptados](../owner-approval.md) · [Evidencias iniciales](../../research/evidence/ci-history.json).

## Método

- **Línea base**. Cinco runners independientes ejecutaron la regresión sin cambios con checkout de `2afb546`. Los intentos 1–4 aprobaron. El 5 reprodujo la importación en `d1-again`. La fracción 1/5 describe esta muestra. [Matriz base](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49657978803).
- **Transición reducida**. El mismo perfil atraviesa C.2.6 validada, D.1, reversión y segunda subida. La sonda acredita el grafo, las cinco tarjetas, la ausencia de excepciones y la persistencia de la preferencia de recuperación. Cada control cambia una condición. Se probaron espera de red de 120 ms, CPU a un cuarto, bypass del worker como experimento, runner `ubuntu-24.04` y Chrome Beta. Las dos versiones de Core siguen identificadas por separado.
- **Home Assistant nativo**. El dashboard de configuración funciona con una cuenta sintética, un reinicio de Core y el mismo perfil, sin montar el componente. La sonda usa el inicio de sesión de la batería existente y observa solicitudes y excepciones de módulos nativos.
- **Traza completa**. Dos ejecuciones adicionales mantienen todas las aserciones originales y registran el iniciador de las peticiones de módulos, el contexto, el frame, el loader, el estado del worker, el expediente de caché y el instante de verificación del grafo. [Experimentos reducidos](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49658994444) · [Trazas completas](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49659199386).

## Hipótesis y límites

| Hipótesis | Comprobación |
| --- | --- |
| El módulo falta del servidor durante toda la carga | Las dos respuestas posteriores de red del mismo recurso con HTTP 200 descartan una ausencia sostenida. La respuesta HTTP de la petición cancelada no llegó a observarse. |
| Se destruye el documento que inició la petición | Frame y loader coinciden en cada incidente. La traza disponible carece de una transición a otro documento entre las tres peticiones y la excepción. El error de transporte CDP durante bootstrap es otra señal y se contabiliza aparte. |
| El worker o una carrera de solicitudes altera el primer intento | La última respuesta confirma CacheStorage. La primera termina sin HTTP. El origen de la segunda es red. La repetición y los controles de bypass, latencia y CPU acotan la hipótesis en las condiciones ensayadas. |
| Core todavía no está listo para servir el frontend | ConfigEntry ya informa cargada antes de ambas cancelaciones. El primer HTTP 200 tras abortar llega 88 ms después en C.3 y 105 ms después en la base 5. Esos intervalos admiten una carrera acotada en la preparación, sin demostrarla. |

La regresión conserva el perfil, la caché, las aserciones de reversión y la detección de mezcla de módulos. Una corrección futura exige atribuir la cancelación y demostrar que sigue detectando una importación requerida que realmente falla. Las ejecuciones posteriores a una corrección corresponden a esa decisión.

## Iniciador observado en la sonda reducida

Core 2026.12.2 y Chrome Beta 160.0.8195.19 reprodujeron la excepción en la primera subida a D.1. La secuencia histórica completa y la segunda subida dejan de ser condiciones necesarias para observar el síntoma. El contexto 2 del target `E0999C66DDEE56B9D517C239AF54C19A` conservó el mismo frame y loader en las dos peticiones.

1. A 57321 ms empezó `2602.44` para `29569.7414c3b96ceaf0b4.js`. CDP registró iniciador `script`, con el paquete nativo `app.f3f3475f96e7d7cd.js` en los cinco primeros marcos, en la línea 134 numerada desde cero.
2. A 57376 ms Chromium notificó `net::ERR_ABORTED` y cancelación. A 57383 ms registró la excepción y un segundo intento `2602.116`, cuyo iniciador fue un script del documento del editor. A 57561 ms obtuvo HTTP 200.
3. Las cinco tarjetas quedaron disponibles a 58364 ms. La excepción seguía presente y activó la aserción. Las trazas disponibles identifican cómo comenzó la primera petición. El evento de cancelación de CDP carece de un actor asociado. La atribución causal al worker, al navegador o a una interacción durante el arranque sigue abierta.

[Job de la reproducción reducida](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49658994444/job/152952149826) · [Intentos y artefactos](intentos.md) · [Correlación estructurada](comparacion.json).

Los seis ensayos nativos con el componente ausente completaron carga y reinicio sin abortos ni excepciones de importación retenidas. El recorrido nativo usa el dashboard de configuración. La prueba que reproduce el fallo usa la ruta del editor y activa otro conjunto de módulos, lo que limita el alcance de la comparación.

La repetición acotada fijó el mismo Chrome 160.0.8195.19 y Core 2026.12.2. El perfil ordinario y el ensayo con bypass aprobaron. El perfil ordinario registró 428 respuestas de CacheStorage y 134 de red en el objetivo instrumentado. Con bypass hubo 0 de CacheStorage y 243 de red. El control cambió el origen de las respuestas, y la ausencia de la excepción en ambos intentos deja abierta la hipótesis del worker. [Comparación Beta](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49660615931).

De los 24 intentos reducidos de D.1, 20 completaron la segunda subida, uno reprodujo el fallo nativo en la primera subida y tres terminaron durante la preparación. Dos agotaron la espera de Chromium en `/json/version` y uno perdió el contexto CDP durante la lectura del panel inicial. Se conservaron todos los resultados. Con las cinco referencias, los seis controles nativos y las dos trazas completas adicionales, el registro contiene **37 intentos**, cada uno con ejecución, artefacto y huella. [Registro por intento](intentos.md).

## Decisión y regresión

El fallo intermitente está reproducido. La causa raíz y el actor que cancela la petición siguen sin confirmarse. Se preservó la regresión de actualización, sin cambios en sus aserciones, caché ni esperas. Las dos ejecuciones completas instrumentadas terminaron las once fases. La CI ordinaria en `f7848d6` aprobó la matriz Python y Ruff, las 47 pruebas frontend, Chromium, `browser_update`, Hassfest y HACS/Marketplace. [CI ordinaria](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49659198866) · [Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49659198908).

La posible intervención sobre el instrumento depende de una señal reproducible que distinga una cancelación transitoria ya recuperada de una importación requerida que deja de funcionar. También debe comprobar mediante un caso de control que conserva la detección de fallos funcionales. Queda como alternativa producir una traza interna de red y worker con captura acotada a rutas públicas de recursos, sin cabeceras ni credenciales. La pérdida intermitente de DevTools al arrancar y durante el bootstrap permanece como antecedente distinto. Las diez verificaciones posteriores a una corrección siguen condicionadas a que se justifique y aplique una corrección.
