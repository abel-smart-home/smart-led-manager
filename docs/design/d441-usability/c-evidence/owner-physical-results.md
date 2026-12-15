# Resultados físicos F1–F4 de D.4.4.1-C

Abel confirmó las cuatro campañas sobre `dab1c5e47c059128683573c060bcf80fa783e8ba`, árbol del componente `1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. Este registro consolida los resultados comunicados por el propietario y su conciliación posterior. Las fechas individuales de cada ejecución, los diagnósticos originales de recarga, reinicio y restauración y determinadas trazas no se confirmaron como conservados. El protocolo y la plantilla siguen disponibles para distinguir las comprobaciones previstas de lo efectivamente observado. [Protocolo físico](owner-physical-checks.md) · [Plantilla original](owner-report-template.json).

## Entorno

Raspberry Pi 5, HAOS 18.5, Core 2026.12.2, Supervisor 2026.12.0, ZHA, Sonoff Dongle MG24 Plus y GLEDOPTO GL-C-007P con firmware `0x25013001`. Una tira RGB convencional, `light.gledopto_gl_c_007p`, en Recámara, con Base como modo habitual. Política manual `service_only`, desempate `newest`, intervalo mínimo de 0.75 segundos por luz y recuperación Equilibrado. Matter Hub RiDDiX 2.1.0, puente Climate & Covers, Echo Show 8 de segunda generación, Alexa en español de México y etiqueta habitual «Control por alexa».

## F1 · Manuales y brillo

En la actualización directa de `a19c02e` a `dab1c5e` se aprobaron 10/10 comprobaciones preparatorias. Abel confirmó el inicio de Home Assistant, el acceso al panel, las cinco secciones, luces y zonas, modos, reglas y avisos, selección, preferencias y prioridades, diagnóstico y respuesta física. Estas comprobaciones preparatorias se registran por separado de los casos obligatorios.

| Prueba | Caso | Resultado del propietario |
| --- | --- | --- |
| F1-01 | D441-01 | Aprobada |
| F1-02-A | D441-02, manual detectado | Aprobada |
| F1-02-B | D441-02, ambos orígenes | Aprobada |
| F1-03 | D441-03 | Aprobada |
| F1-04-A | D441-06, 1 % | Aprobada |
| F1-04-B | D441-06, 50 % | Aprobada |
| F1-04-C | D441-06, 75 % | Aprobada |
| F1-04-D | D441-06, 100 % | Aprobada |
| F1-05-A | D441-11, conservar brillo | Aprobada con OBS-D441-C-01 |
| F1-05-B | D441-11, Apagada y aviso | Aprobada |

Restauración parcial 5/5. En F1-05-A la tira conservó el brillo al cambiar de color. Al reabrir el modo, el deslizador deshabilitado mostraba un valor distinto del brillo físico. Al desmarcar «Conservar brillo de la luz», el valor gráfico seguía sin corresponder al brillo físico. La observación concierne a la presentación del editor.

## F2 · Avisos, eliminación y dependencias

| Prueba | Caso | Resultado definitivo |
| --- | --- | --- |
| F2-01-A | D441-08, aviso fijo | Aprobada |
| F2-01-B | D441-08, animado, pausa y reanudación | Aprobada |
| F2-02 | D441-17 | Aprobada |
| F2-03-A | D441-18, alternativa P20 | Aprobada |
| F2-03-B | D441-18, Apagada sin alternativa | Aprobada |
| F2-04-A | D441-19, aviso guardado | Aprobada |
| F2-04-B | D441-19, aviso ad hoc | Aprobada |
| F2-05 | D441-20 | Aprobada |

Restauración parcial 9/9. El propietario comunicó primero F2-04-A como no ejecutada y, en su reporte posterior, confirmó la aprobación. Se conservan ambas clasificaciones en su orden. F2 terminó sin observaciones nuevas.

## F3 · Matter Hub y Alexa

| Prueba | Resultado definitivo |
| --- | --- |
| F3-01, ejecución local y reconocimiento | Aprobada |
| F3-02, una ejecución por orden e identidad | Aprobada |
| F3-03, P90 y retorno sin repetir script | Aprobada |
| F3-04, Apagada por voz y retorno | Aprobada |
| F3-05, interruptor persistente | Aprobada |

Restauración parcial 8/8 y siete órdenes de voz. Abel atribuyó las diferencias del formulario inicial a errores de captura y confirmó la siguiente reconstrucción. Las repeticiones de Cine conservaron el ID y la hora de activación de la solicitud. Los avisos y las órdenes del interruptor no incrementaron los contadores de scripts.

| Paso conciliado por Abel | Cine | Reposo |
| --- | ---: | ---: |
| Tras una ejecución local de cada script | 1 | 1 |
| V01 Cine | 2 | 1 |
| V02 Cine | 3 | 1 |
| V03 Cine | 4 | 1 |
| V04 Reposo | 4 | 2 |
| V05 encender Lectura | 4 | 2 |
| V06 apagar Lectura | 4 | 2 |
| V07 encender Lectura | 4 | 2 |

La tabla transcribe la conciliación comunicada por Abel. Los valores exactos discrepantes del formulario, las horas y los IDs individuales de traza no figuran en el material recibido para esta consolidación.

## F4 · Ciclo de vida y restauración

| Prueba | Caso | Resultado definitivo |
| --- | --- | --- |
| F4-01, actualización | D441-24 | Aprobada con evidencia reutilizada de F1 |
| F4-02, recarga | D441-24 | Aprobada |
| F4-03, reinicio de Core | D441-24 | Aprobada |
| F4-04, Matter Hub y Alexa | D441-25 | Aprobada con conciliación |
| F4-05-A, aviso prioritario | D441-25 | Aprobada |
| F4-05-B, desempate | D441-25 | Aprobada |
| F4-05-C, deduplicación | D441-25 | Aprobada |
| F4-05-D, protección de red | D441-25 | Aprobada en alcance observable |
| F4-06, recuperación natural | D441-25 | No reproducida |
| F4-07, restauración definitiva | D441-24/25 | Aprobada |

Recarga 12/12, reinicio 13/13, limpieza 13/13, restauración definitiva 14/14 y cinco órdenes de voz correctas. Abel confirmó el intervalo mínimo de 0.75 segundos. El alcance observable no incluye un recuento de paquetes Zigbee. La clasificación inicial de F4-06 era aprobada. Abel aclaró que el estado `unavailable` nunca ocurrió, por lo que el resultado definitivo de esa condición es «No reproducida». D42-11 conserva su clasificación histórica. D.4.3 sigue aplazado por falta del segundo controlador.

| Paso conciliado por Abel | Cine | Reposo |
| --- | ---: | ---: |
| Inicio F4 | 4 | 2 |
| R01 Cine tras recarga | 5 | 2 |
| R02 encender Lectura antes del reinicio | 5 | 2 |
| Reinicio sin órdenes de voz | 5 | 2 |
| R03 apagar Lectura | 5 | 2 |
| R04 encender Lectura | 5 | 2 |
| R05 Cine tras reinicio | 6 | 2 |

La tabla proviene de la conciliación del propietario. Recargar y reiniciar tampoco incrementó los contadores. No fue necesaria una reversión.

## Totales y alcance

32/32 comprobaciones obligatorias, 31 distintas y F4-01 reutilizada. F1 obtuvo 10/10, F2 8/8, F3 5/5 y F4 9/9 más la condición natural no reproducida. Hubo 36/36 comprobaciones de restauración, 12 órdenes de voz, cero fallos funcionales reportados, una observación visual y cero reversiones.

Los 32 resultados detallados se agrupan en 12/12 variantes físicas dentro del alcance aceptado. La matriz considera D441-25 acreditada con las limitaciones de F4-06 y de medición de red. Los resultados se atribuyen al SHA instalado durante la campaña. La aprobación integral sigue pendiente de Abel. [Matriz integral](acceptance-matrix.md).
