# Comprobaciones parciales de B.1

Las comprobaciones de B.1 cubren variantes acotadas de D441. La aceptación
integral de los 25 casos sigue pendiente en D.4.4.1-C.
[Plan aprobado](../acceptance-criteria.md)

Este registro describe las comprobaciones parciales de Codex. Abel
aprobó después sus diez casos físicos B1-01 a B1-10 y la validación
visual. [Registro de una única ejecución física](owner-results.md).

| Caso | Evidencia de B.1 | Alcance pendiente |
| --- | --- | --- |
| D441-06 | Las pruebas de conversión cubren 1–100 %. El navegador sobre Core comprueba modo guardado, edición de nombre y color y persistencia en el catálogo | Ejecución física y aceptación integral |
| D441-07 | Deslizador compartido, prueba de ida y vuelta y guardado de una regla de estado en Core. Los controles de origen, evento y selección numérica conservan sus pruebas existentes | Recorrido dirigido de cada disparador de dispositivo y cada variante numérica en HAOS |
| D441-08 | Los tests de entrada cubren las seis plantillas, horarios y avisos. El navegador verifica aviso animado, simulación y guardado en Core | Recorrido físico y aceptación integral |
| D441-10 y 11 | Los 255 valores conservan su entero al volver al porcentaje inicial. En Core, guardados sucesivos conservan 127 y null. La reserva del modo se prueba al alternar Apagada y Conservar brillo | Formularios nativos de B.2 y recorrido físico |
| D441-12 | Unidades del panel y de los sensores preservadas. Pruebas de navegación de plantilla y de intensidad de aviso sin cambio en el estado de la luz Demo | Aceptación visual del propietario |
| D441-22 y 23 | Seis estados visuales en cuatro combinaciones. El recorrido comprueba desbordamiento, foco visible, teclado, descarte y regreso al catálogo | Revisión visual y dispositivos táctiles del propietario |
| D441-24 | Relectura de catálogo y navegación normal del panel. La simulación de rechazo y conflicto verifica borrador y raw original | Reinicio y actualización en HAOS del propietario |
| D441-25 | Pruebas focalizadas y CI habitual con la matriz Linux existente | Comprobaciones físicas reservadas para C |

Las ejecuciones de CI se registran con sus enlaces en el
[PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3).
Separar los resultados de la matriz histórica de los de la revisión
de B.1. CI-01, CI-02 y la causa remota de CI-03 conservan su
[seguimiento independiente](../research/ci-investigation.md).

En `00cf35d`, los recorridos Chromium del push y PR completaron las
comprobaciones anteriores a B.1 y se detuvieron al abrir su primer modo.
El caso nuevo esperaba el panel mientras seguía abierta la pantalla
nativa de automatizaciones. Se corrigió la preparación del caso nuevo
para navegar explícitamente al panel. Se conservan las aserciones y los
resultados de ambas ejecuciones.
[Trabajo push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48159673227/job/147808491487) ·
[Trabajo PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48159683579/job/147808530001).
