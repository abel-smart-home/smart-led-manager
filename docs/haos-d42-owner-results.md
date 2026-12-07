# Ficha y resultados del propietario para D.4.2

El propietario completó el recorrido con una sola tira física y
comunicó los resultados principales y las revalidaciones. Se registran
**12 casos ejecutados, 11 aprobados físicamente, uno aprobado
parcialmente y cero fallidos**. El propietario aprobó definitivamente
D.4.2 y la consolidación documental del SHA `a5ca9bf`.
[Preparación](haos-d42-preparation.md) · [Doce casos](haos-d42-checks.md).
[Reporte estructurado del propietario](design/d42-evidence/owner-report.json).

## Ficha de inventario

| Campo | Dónde consultarlo | Dato observado |
| --- | --- | --- |
| Hora de D1-05 | Registro de Core, reloj local | 14:19:30. Fecha de la ocurrencia y zona horaria del registro no informadas |
| Equipo físico | Modelo del host | Raspberry Pi 5 |
| Core, Supervisor y HAOS | **Configuración → Sistema → Información** | Core 2026.12.0, Supervisor 2026.12.0, HAOS 18.5 |
| Integración Zigbee | **Configuración → Dispositivos y servicios** | ZHA |
| Coordinador Zigbee | Ficha de ZHA | Sonoff MG24 Plus. Firmware no informado |
| Controlador | Ficha del dispositivo en ZHA | GLEDOPTO GL-C-007P, firmware `0x25013001` |
| Entidad de la tira | **Herramientas para desarrolladores → Estados** | `light.gledopto_gl_c_007p`, Tira led cama |
| Capacidades reportadas | **Estados → Atributos**, con la luz apagada | `supported_color_modes: [color_temp, xy]`, `supported_features: 44`, `color_mode: null`, 2020–6329 K |
| Tira conectada | Instalación física del propietario | RGB. Se probó blanco por mezcla RGB. Canales físicos CCT no aplicables |
| Sensores físicos | **Estados** | Puerta `binary_sensor.ewelink_snzb_04p`, ventana `binary_sensor.ventana_de_sala`, temperatura `sensor.sonoff_snzb_02d_temperatura` |
| Integración anterior | Reporte de actualización | alpha.2. SHA exacto no informado |
| Desempate y política manual | **Smart LED Manager → Configuración → Prioridades** | Los tres desempates se probaron y se restauró el ajuste previo. Política `service_only` restaurada |
| Intervalo mínimo por luz | **Prioridades → Protección de la red (avanzado)** | 0,75 s configurados |
| Recuperación | **Smart LED Manager → Configuración → Recuperación** | Equilibrado. Verificación de estados deshabilitada durante D42-11 |
| Respaldo y copias previas | Registro local del propietario | Nombre, fecha, copia externa, kit de emergencia y copia previa compatible no informados |
| Instalador | [Instalador aprobado](haos-d42-preparation.md#instalador-aprobado) | `ea39287f7a8f508966c4c48f68470ad6b024684e`. Una sola integración, GLEDOPTO autorizado para el recorrido |

El reporte estructurado conserva los atributos completos tal como se
obtuvieron inicialmente con la luz apagada.

### Restauración confirmada por el propietario

El propietario confirmó la restauración de la política `service_only`, el
desempate y los ajustes de recuperación. Para el cierre definitivo
confirmó también estas siete comprobaciones:

1. Canceló las solicitudes y los avisos temporales.
2. Retiró o deshabilitó las reglas temporales.
3. Retiró los modos, scripts y ayudantes temporales o los conservó sin interferencia.
4. Restauró el nombre original de la zona.
5. Restauró las automatizaciones y controles externos habituales.
6. Comprobó el funcionamiento habitual de la tira.
7. Comprobó el funcionamiento del panel y de Diagnóstico.

Los detalles del respaldo y las horas de las pruebas conservan el
alcance de lo informado.
[Lista de limpieza y reversión](haos-d42-preparation.md#limpieza-y-reversión).

## Resumen por caso

| Caso | Estado | Subcasos y evidencia |
| --- | --- | --- |
| D42-01 · Respaldo, instalación e inventario | Aprobada físicamente · 10/10 | Actualización directa desde alpha.2. Una entrada y cinco secciones, GLEDOPTO autorizado, modos, reglas, interruptores y scripts conservados. Core, panel y tira operativos, sin errores nuevos reportados |
| D42-02 · Encendido, apagado y brillo | Aprobada físicamente · 9/9 | Cuatro niveles de brillo y una sola solicitud `d42_brillo`. Repeticiones sin destellos. Deduplicación observada visualmente; falta medición de órdenes |
| D42-03 · Colores y transiciones | Aprobada físicamente | Cinco colores RGB, cambio inmediato e interrupción de transición por la orden más reciente. Estado de ZHA coherente. Blanco CCT no aplicable |
| D42-04 · Modos y liberación del control | Aprobada físicamente · 11/11 | Base, Cine, Apagado, Sin modo, selector, script local, cambio de brillo e identidad tras renombrar zona. Interruptor refleja la selección de Apagada |
| D42-05 · Temperatura, umbrales e histéresis | Aprobada físicamente · 7/7 en variantes ejecutadas | Interpolación, rangos, cuatro operadores y su histéresis, último valor enmascarado, validación y descarte. Sensor físico probado. Fuente numérica inválida no reproducida |
| D42-06 · Reglas y disparadores | Aprobada físicamente · 7/7 | Regla continua, edición y deshabilitación bajo máscara, puerta física, evento por botón renovado y ventana física. Evento vencido no reapareció |
| D42-07 · Prioridades y avisos | Aprobada físicamente · 7/7 | P20–P40–P60–P90, aviso sobre Apagada, solicitud inferior actualizada, retorno al ganador y tres desempates. D42-07-A repitió los desempates sin recarga manual |
| D42-08 · Animaciones y cancelación | Aprobada físicamente · 10/10 tras repetir | Parpadeo, pulso, periodos, sustituciones, aviso, cancelación y recarga. M-17 acreditado para las variantes físicas individuales ejecutadas. Intervalos observados visualmente |
| D42-09 · Pausa, reanudación y caducidad | Aprobada físicamente · 6/6 | Tiempo real bajo máscara, pausa inicial, saldo con interrupciones, cancelación, límite absoluto y retorno al ganador |
| D42-10 · Control manual y atribución | Aprobada físicamente tras repetir | Control explícito, temporal y persistente. Sin bucles ni duplicados observados. Persistencia tras reiniciar Core acreditada en D42-12. Resultado acotado a este controlador |
| D42-11 · Indisponibilidad, recuperación y D1-05 | Aprobada parcialmente · 7/10 | D1-05 acreditado. Recuperó Apagada y Cine; aviso vencido ausente; reintentos y pendientes terminaron; ajustes restaurados. Comparación sin pausa reportada correcta con disponibilidad aparente. Tres variantes ligadas a `unavailable` no reproducibles |
| D42-12 · Reinicio, recarga y persistencia | Aprobada físicamente · 11/11 | Recarga ordinaria descarta avisos, recarga compatible conserva temporización. Tras reiniciar Core se recuperaron los modos, la configuración y el control manual persistente. Panel y diagnóstico funcionaron |

## Revalidaciones y fallo de envío

1. **D42-07-A.** INC-D42-01 se abrió tras el comentario inicial sobre
   una recarga manual. La repetición controlada dio rojo con **Más
   reciente**, azul con **Más antigua** y azul por identificador,
   sin recargar manualmente. El propietario consideró posible haber
   omitido un paso. La observación se cerró como **no reproducida**,
   sin defecto ni causa confirmados.
2. **D42-08.** La cancelación inicialmente pendiente usó el ID de
   definición `16df0188de3c4772bb7c77def6566b11`. Funcionó al
   repetir con el ID de solicitud activa
   `smart_led_manager:notice:16df0188de3c4772bb7c77def6566b11`.
3. **D42-10.** Tras aclarar la ruta **Smart LED Manager →
   Configuración → Prioridades → Control manual**, se completaron
   las variantes. D42-12 confirmó la recuperación de la solicitud
   persistente después de reiniciar Core.
4. **D42-11 / D1-05.** El propietario confirmó que ZHA conservó la
   disponibilidad aparente. Una ocurrencia a las 14:19:30 quedó en
   `custom_components.smart_led_manager.coordinator`, fuente
   `custom_components/smart_led_manager/coordinator.py:886`. Al
   volver la alimentación se vio el color anterior del controlador y
   luego el estado solicitado por Smart LED Manager. D1-05 queda
   **aprobado físicamente**. La duración y cantidad de reintentos
   posteriores no fueron informadas.
   [Transcripción del registro](design/d42-evidence/d1-05-owner-log.txt).

En D42-11 la entidad nunca pasó a `unavailable`. Quedaron **no
reproducibles** la transición natural, la comparación deshabilitando
**Recuperar al reconectar** y la pausa durante indisponibilidad real.
La prueba sin pausa conserva el resultado reportado en el escenario de
disponibilidad aparente. La verificación adicional de estados estaba
deshabilitada.

Usa las clasificaciones **Aprobada físicamente**, **Aprobada
parcialmente**, **Fallida**, **No reproducible**, **No aplicable**
o **Pendiente**. Para una aprobación parcial, anota qué subcaso
falta. Si Home Assistant siguió marcando disponible la luz pero
no hay un error real registrado, deja D1-05 como **No reproducible**
o **Pendiente** según lo observado. La clasificación del caso
principal puede diferir de la de ese subcaso.

## Registro para copiar por cada subcaso

```text
Caso y subcaso:
Fecha, hora y zona horaria:
SHA funcional:
Core, Supervisor, HAOS y ZHA:
Entidad, tipo de fuente y configuración usada:
Acción ejecutada y hora:
Ganador esperado:
Ganador observado en Diagnóstico:
Orden de Home Assistant y hora, si se observó:
Estado, atributos y disponibilidad reportados por ZHA:
Estado, color y comportamiento observados en la tira:
Tiempo aproximado de respuesta y estabilización:
Errores o advertencias:
Evidencia disponible (nombre del archivo, registro o captura):
Resultado:
Variantes pendientes o limitaciones:
Configuración restaurada:
```

En D42-08 apunta periodo, intervalo mínimo y las marcas de tiempo de
las últimas órdenes antes y después de cancelar. En D42-09 apunta los
segundos transcurridos, el saldo al pausar y el límite absoluto.
En D42-11 conserva por separado la hora de cortar la alimentación,
la de entrada/salida de `unavailable`, la orden y su error, la
reconexión y el resultado físico. En D42-12 identifica el tipo de
recarga o reinicio.

## Incidencias y devolución de la configuración

Asigna el siguiente identificador `INC-D42-01`, `INC-D42-02`…
según el orden de aparición. Anota caso, pasos mínimos de reproducción,
frecuencia, impacto, severidad, la comparación con el control nativo
y la evidencia. Luego apunta la limpieza realizada y comprueba que
volvieron los ajustes y las automatizaciones habituales.
[Criterios y evidencias](design/d42-evidence/README.md).
