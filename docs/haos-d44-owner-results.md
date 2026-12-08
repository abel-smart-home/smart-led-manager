# Ficha del propietario para D.4.4

Los diez casos están pendientes de la revisión del plan y de la
ejecución física por el propietario. Completa el inventario usando
«no informado» donde falte un dato. Comparte solo los datos necesarios
para revisar la prueba. Guarda localmente los respaldos, claves, códigos
de emparejamiento y diagnósticos completos.
[Preparación](haos-d44-preparation.md) · [Guía práctica](haos-d44-checks.md).

## Inventario del propietario

| Campo | Qué registrar | Dato actual |
| --- | --- | --- |
| Fecha, hora y zona horaria | Reloj utilizado para vincular la orden de voz y la traza | |
| Host, Home Assistant y Zigbee | Raspberry Pi, Core, Supervisor, HAOS, ZHA y coordinador verificados | Por confirmar. D.4.2 usó Raspberry Pi 5, Core y Supervisor 2026.12.0, HAOS 18.5, ZHA y Sonoff MG24 Plus |
| Controlador, tira y destino | Modelo, entidad real, zona y luz autorizada | Por confirmar. D.4.2 usó GLEDOPTO GL-C-007P, `light.gledopto_gl_c_007p`, RGB convencional |
| Candidato | Versión y revisión instalada, o referencia del ZIP que se instaló | Previsto `0.1.0-alpha.3`, `ea39287f7a8f508966c4c48f68470ad6b024684e` |
| Matter Hub | Nombre exacto, proveedor o repositorio, versión y canal si aparece | |
| Instalación y puente utilizado | Aplicación o complemento HAOS, Docker u otro. Nombre del puente emparejado con Alexa | |
| Alexa | Modelo de Echo u otro dispositivo usado, idioma y versión de app si está disponible | |
| Exposición existente | IDs de entidades y tipo que muestra el puente. Inclusiones, exclusiones y etiquetas de entidad que las exponen | |
| Nombres en Alexa | Nombre efectivo de cada dispositivo y coincidencias con grupos o rutinas. Registrar aliases aparte | |
| Ambientes habituales | Scripts «a dormir», «modo pasión» y «luz ambiente», modos u otros controles que puedan interferir. Confirmar cuáles existen | |
| Estado inicial | Modo seleccionado o Sin modo, ganador, estado de ZHA y estado físico. Indicar el dispositivo habitual usado como comprobación del puente, si fue seguro | |
| Preferencias | Política manual, intervalo mínimo, desempate y ajustes de recuperación efectivos | Por confirmar. En D.4.2 se restauró `service_only` y se registró 0,75 s |
| Respaldo y cambios previstos | Fecha y confirmación de la copia compatible disponible. Filtros, etiquetas y controles a restaurar, sin adjuntar exportaciones privadas | |

| Entidad o control habitual | Etiqueta o filtro inicial | Nombre efectivo en Alexa | Cambio temporal y restauración |
| --- | --- | --- | --- |
| | | | |

## Resumen de resultados

| Caso | Estado inicial | Evidencia a conservar |
| --- | --- | --- |
| D44-01 | Pendiente | Inventario, respaldo y funcionamiento habitual del puente |
| D44-02 | Pendiente | Script nativo, una acción SLM y exposición temporal única |
| D44-03 | Pendiente | Orden de voz, dispositivo de destino, traza, ganador, ZHA y tira |
| D44-04 | Pendiente | Script finalizado y modo que permanece seleccionado |
| D44-05 | Pendiente | Una traza por orden, cuenta y antigüedad de la solicitud |
| D44-06 | Pendiente | Aviso superior, vuelta a Cine y contador estable |
| D44-07 | Pendiente | Apagada por voz, aviso, retorno al apagado y voz posterior de encendido |
| D44-08 | Pendiente | Estado del interruptor en ambos sentidos, enmascaramiento y liberación |
| D44-09 | Pendiente | Nombres, aliases reconocidos, entidad y acción guardada |
| D44-10 | Pendiente | Recarga, diagnóstico y restauración habitual |

Clasifica cada comprobación como **Aprobada físicamente**, **Aprobada
parcialmente**, **Fallida**, **No reproducible**, **No aplicable** o
**Pendiente**. Si hay variantes, indica su estado por separado.
[Qué acredita cada evidencia](design/d44-evidence/README.md#qué-acredita-cada-evidencia).

## Fichas por caso

Completa la ficha de cada caso al ejecutarlo. Duplica su bloque si hubo
más de una orden o variante. Usa «no aplica» en los campos que el caso
no necesita y cita el inventario para los datos comunes.

### D44-01 · Inventario y preparación

Registra respaldo, estado habitual, método de exposición y destino único.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-02 · Script nativo y exposición

Registra nombre, ID del script, modo, filtro y dispositivo real visible.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-03 · Activación mediante voz

Relaciona cada orden pronunciada con su traza y con la luz física.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-04 · Fin del script y permanencia del modo

Anota por separado el estado del script, el que muestra Alexa y Cine seleccionado.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-05 · Repetición e idempotencia

Anota la diferencia de contador y los valores antes/después de request_id y activated_at.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-06 · Avisos prioritarios

Registra ganadores durante y después del aviso, con el contador en ambos momentos.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-07 · Apagado inteligente por voz

Registra Apagada, controlador alimentado, aviso, retorno y orden posterior de Cine.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-08 · Interruptor persistente

Identifica cada dirección de sincronización y el estado durante un aviso.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-09 · Nombres, aliases e identidad

Registra nombre efectivo, alias probado, ID antes/después y si apareció algún duplicado.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

### D44-10 · Persistencia y restauración

Registra tipo de recarga, selección, trazas y cada paso de restauración.

- Fecha, hora y zona horaria, SHA, entorno y versiones:
- Configuración efectiva, entidades expuestas y comando de voz:
- Respuesta observada en Alexa y puente, estado del interruptor:
- ID y traza del script, número de ejecuciones observado:
- Modo seleccionado, ganador de la luz y estado ZHA:
- Resultado en la tira física y evidencia disponible:
- Errores, limitaciones, clasificación y restauración:

## Incidencia y restauración final

Si algo difiere, asigna `INC-D44-01` y siguientes, anota el primer paso
que no coincide y revisa con la [guía de aislamiento](design/d44-evidence/README.md#aislar-una-incidencia).
Al finalizar confirma filtros y etiquetas, dispositivos habituales en
Alexa, retirada de entidades temporales, modo y controles restaurados,
y funcionamiento habitual de la tira, panel y Diagnóstico.
