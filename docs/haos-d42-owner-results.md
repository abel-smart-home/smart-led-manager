# Ficha y resultados del propietario para D.4.2

Completa primero la ficha con los datos que muestra tu instalación.
Usa **«no informado»** si un dato no aparece. Conserva localmente
los respaldos, contraseñas, tokens, claves y direcciones de red.
Envía solo esta ficha y las observaciones o evidencias pertinentes.
[Preparación](haos-d42-preparation.md) · [Doce casos](haos-d42-checks.md).

## Ficha de inventario

| Campo | Dónde consultarlo | Dato observado |
| --- | --- | --- |
| Fecha, hora y zona horaria | Reloj local y **Configuración → Sistema → General** | |
| Equipo físico | Modelo de host. Previsto Raspberry Pi 5 | |
| Core, Supervisor y HAOS | **Configuración → Sistema → Información** o **Acerca de** según versión | |
| Integración Zigbee | **Configuración → Dispositivos y servicios → ZHA**. Apunta la información de ZHA que se publique junto con Core | |
| Coordinador Zigbee y firmware | **Configuración → Conectividad → Zigbee** o ficha de ZHA. Previsto Sonoff MG24 Plus | |
| Controlador y firmware | Ficha del dispositivo en **ZHA → Dispositivos**. Previsto GLEDOPTO GL-C-007P RGB+CCT | |
| Entidad real de la tira | Ficha de entidad o **Herramientas para desarrolladores → Estados**. Prevista `light.gledopto_gl_c_007p` | |
| `supported_color_modes` y `supported_features` | **Estados → entidad real → Atributos**. Copia los valores | |
| Color disponible y `color_mode` actual | Controles de la ficha de la luz y **Estados** con la luz encendida | |
| `min_color_temp_kelvin` y `max_color_temp_kelvin` | **Estados → Atributos**, si se publican | |
| Tira conectada y canales RGB/blancos utilizados | Etiqueta, documentación o conocimiento de la instalación. Indica si lo sabes o no | |
| Sensor físico de temperatura, presencia o apertura | Entidad y modelo disponibles. Indica el tipo de cambio que puedes realizar sin riesgo | |
| Smart LED Manager anterior | Versión y SHA, si existen. Nombre de la copia de su carpeta completa | |
| Ajuste de desempate y política manual efectivos | **Smart LED Manager → Configuración → Prioridades** | |
| Intervalo mínimo por luz y demás límites visibles | **Prioridades → Protección de la red (avanzado)** y diagnóstico si aporta un dato adicional | |
| Perfil, intentos, esperas y resincronización | **Smart LED Manager → Configuración → Recuperación** | |
| Verificación de estados y ventana | **Recuperación → Verificación de estados** | |
| Respaldo de HAOS | Nombre, fecha y comprobación de la copia descargada al otro equipo. Indica si tienes el kit de emergencia | |
| Diagnóstico y configuración previa | Fecha y confirmación de que tienes una copia compatible | |
| ZIP, SHA-256 y SHA funcional tras instalar | Identificador del [instalador aprobado](haos-d42-preparation.md#instalador-aprobado) | |
| Luces administradas y destino único de D42 | Entrada y panel **Luces administradas** | |

### Controles que pueden interferir

| Automatización, script, escena o puente | Estado inicial | Acción temporal | Restaurado al finalizar |
| --- | --- | --- | --- |
| | | | |

## Resumen por caso

| Caso | Estado | Subcasos y evidencia |
| --- | --- | --- |
| D42-01 · Respaldo, instalación e inventario | Pendiente | |
| D42-02 · Encendido, apagado y brillo | Pendiente | |
| D42-03 · Colores y transiciones | Pendiente | |
| D42-04 · Modos y liberación del control | Pendiente | |
| D42-05 · Temperatura, umbrales e histéresis | Pendiente | |
| D42-06 · Reglas y disparadores | Pendiente | |
| D42-07 · Prioridades y avisos | Pendiente | |
| D42-08 · Animaciones y cancelación | Pendiente | |
| D42-09 · Pausa, reanudación y caducidad | Pendiente | |
| D42-10 · Control manual y atribución | Pendiente | |
| D42-11 · Indisponibilidad, recuperación y D1-05 | Pendiente | |
| D42-12 · Reinicio, recarga y persistencia | Pendiente | |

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
