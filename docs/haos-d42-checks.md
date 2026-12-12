# Validación física individual D42-01 a D42-12

Usa el ZIP de D.4.1 con SHA funcional
`ea39287f7a8f508966c4c48f68470ad6b024684e`, versión `0.1.0-alpha.3`.
La ejecución física la realiza el propietario sobre **una sola tira**.
En esta guía, **la luz D42** es la entidad real anotada en tu ficha.
Confirma si corresponde a `light.gledopto_gl_c_007p` antes de
seleccionarla. Empieza por la
[preparación](haos-d42-preparation.md) y abre la
[plantilla de resultados](haos-d42-owner-results.md) para apuntar lo que observes.

## Cómo observar un caso

1. Mantén a la vista la tira y dos pestañas de Home Assistant. En la
   primera abre **Smart LED Manager → Configuración → Diagnóstico** y
   pulsa **Actualizar** después de cada paso. En la otra abre
   **Herramientas para desarrolladores → Estados** y busca la luz D42.
2. Anota **Ganadoras por luz**, **Solicitudes activas**, **Actividad
   reciente** y, si aplica, **Ejecuciones temporales por luz**,
   **Animaciones activas**, **Órdenes pendientes**, **Intenciones
   retenidas**, **Recuperaciones en curso** y **Último error**.
   **Descargar diagnóstico** permite consultar el ID exacto de una
   solicitud. Anota también el estado y atributos que reporta ZHA y lo
   que hizo físicamente la tira.
3. Para D42-02 y D42-08, cuando puedas, abre **Herramientas para
   desarrolladores → Eventos → Escuchar eventos**, escribe
   `call_service` e inicia la escucha solo durante el paso medido.
   Compara las horas de los eventos del dominio `light`, acciones
   `turn_on` y `turn_off`, cuyo destino sea la entidad anotada.
   Detén la escucha al acabar y conserva solo esas líneas. Esta
   medición cuenta invocaciones a Home Assistant. Si no puedes
   medirla, indica la limitación en deduplicación o intervalos.
   [Herramientas de Home Assistant](https://www.home-assistant.io/docs/tools/dev-tools/).
4. En **Herramientas para desarrolladores → Acciones**, selecciona
   **Modo UI** y busca las acciones de Smart LED Manager por nombre.
   Selecciona solo la luz D42 cuando se solicite destino. Para terminar
   una solicitud de acción o un aviso específico, usa **Cancelar
   solicitud** e indica su ID. No uses los IDs internos de los modos
   para cancelarlos por esta vía. Usa el selector de la zona, el botón
   **Desactivar** del modo o la acción **Desactivar modo de iluminación**.
   [Acciones y campos del candidato](actions.md).
5. El criterio físico es la respuesta de la tira, contrastada con el
   ganador, las órdenes registradas y el estado ZHA. Apunta los retrasos
   aproximados y espera entre casos a que se estabilice el estado.
   Si cambia otra luz, hay un bucle, un problema eléctrico o térmico,
   se bloquea el panel o se afecta la red, sigue los
   [criterios de parada](haos-d42-preparation.md#evidencia-y-criterios-de-parada).

## Configuración de referencia

Usa estos nombres para identificar la limpieza posterior. Si coinciden
con nombres ya usados, añade un sufijo D42 y anótalo. Crea los elementos
solo cuando los necesites. Guarda cada definición y espera a que el panel
confirme que se aplicó. La prioridad mayor gana. Una zona solo puede
tener seleccionado un modo a la vez.

### Zona y modos

En **Smart LED Manager → Zonas → Crear zona**, crea **Prueba física
D42** con la luz D42. Si la luz ya pertenece a otra zona de uso
habitual, consulta la [preparación](haos-d42-preparation.md#respaldo-y-preparación)
antes de moverla. En **Modos de iluminación → Crear modo**, elige esa
zona y, en **Opciones avanzadas**, la luz D42 y la prioridad. Usa
transición 0 s salvo en D42-03. En los modos Encendida selecciona
**Permitir encender luces**. El interruptor del modo es opcional.

| Modo | Estado | Color | Brillo | Prioridad | Efecto |
| --- | --- | --- | --- | --- | --- |
| Base D42 | Encendida | Azul `#0050FF` | 30 % | 20 | Fija |
| Cine D42 | Encendida | Morado `#8000FF` | 35 % | 60 | Fija |
| Apagado D42 | Apagada | — | — | 60 | Fija |
| Parpadeo D42 | Encendida | Rojo `#FF0000` | 30 % | 70 | Parpadeo, periodo inicial 4 s |
| Pulso D42 | Encendida | Verde `#00FF00` | 30 % | 70 | Pulsación, periodo inicial 6 s |

### Ayudantes, regla y aviso

- En **Configuración → Dispositivos y servicios → Ayudantes →
  Crear ayudante**, añade **Número** «Temperatura D42», mínimo 15,
  máximo 35, paso 0,1 y unidad °C. Elige **Campo de entrada** si se
  ofrece y pon 20,0. Añade **Interruptor** «Presencia D42» y déjalo
  apagado. Crea **Botón** «Evento D42» solo al llegar a D42-06.
  Anota los IDs reales de los tres ayudantes.
  [Ayudantes de Home Assistant](https://www.home-assistant.io/docs/configuration/helpers/).
- Para **Presencia D42**, usa **Smart LED Manager → Iluminación
  inteligente → Regla avanzada**. En **3. Condiciones** selecciona
  **Estado**, ayudante «Presencia D42», operador **Es igual** y
  estado **Encendido**. En **4. Horarios y permanencia** deja el
  horario desactivado y la permanencia a 0 s. En **5. Destinos**
  selecciona la luz D42 en **Luces individuales**. En **6. Color y
  estilo** elige `#00FF00`, brillo **102** de 255 (40 %),
  transición 0 s y animación Fija. En **7. Prioridad y duración**
  usa 40. Guarda con **Habilitada**.
- Para **Aviso rojo D42**, abre **Iluminación inteligente →
  Notificaciones → Crear aviso**. Elige la luz D42, rojo
  `#FF0000`, brillo 50 %, efecto Fija, duración 10 s y
  **Continuar contando el tiempo**. En **Opciones avanzadas** usa
  prioridad 90 y transición 0 s. Un aviso guardado nuevo permite
  encender la luz apagada mediante el comportamiento del candidato.
  Desde el aviso guardado usa **Probar en las luces** y confirma.
  También puedes usar **Ejecutar aviso guardado** en **Acciones**.
  **Simular aviso** solo representa el aviso en pantalla.

## D42-01 · Respaldo, instalación e inventario

**Antes y entidades.** Ten acceso local a HAOS, al ZIP y a la entidad
física desde ZHA. Usa una ventana en la que puedas reiniciar Core.

1. Sigue **Configuración → Sistema → Copias de seguridad** y guarda
   la copia completa, el kit si corresponde y la carpeta anterior del
   componente. Registra los datos de la [ficha](haos-d42-owner-results.md#ficha-de-inventario)
   y coteja el SHA-256. Debes poder señalar qué usarías para volver
   a la instalación habitual.
2. Desde **Configuración → Dispositivos y servicios → ZHA → ficha de
   la luz**, comprueba encendido, apagado y brillo medio. Desde
   **Estados** confirma ID, modos de color y respuesta reportada.
   Espera ver la misma luz actuar. Registra los canales disponibles y
   los controles externos pausados.
3. Aplica la [instalación nueva o actualización](haos-d42-preparation.md#instalación-nueva-o-actualización).
   Abre **Dispositivos y servicios → Smart LED Manager**. Comprueba que
   hay una sola entrada cargada y que una actualización conserva los
   datos previos. Abre el panel y comprueba las cinco secciones y
   **Luces administradas**. El único destino del recorrido debe ser
   la luz autorizada que identificaste.
4. Descarga **Configuración → Diagnóstico**. Revisa **Estado de la
   integración**, luces disponibles y **Último error**. Compara con
   **Configuración → Sistema → Registros**. No actives todavía modos
   ni avisos de prueba.

**Aprueba** si el respaldo está disponible, ZHA responde en la tira, la
entrada carga, el alcance es una luz y tienes una reversión compatible.
**Para seguir**, deja la tira disponible y los ayudantes de prueba
apagados.

## D42-02 · Encendido, apagado y brillo

**Antes y entidades.** Crea la zona y los modos Base D42 y Apagado D42.
Mantén apagada la condición de presencia. Usa la luz D42 y el ID
de solicitud `d42_brillo`.

1. En **Modos de iluminación**, pulsa **Activar** en Base D42.
   Comprueba encendido azul, alrededor de 30 % y Base como ganadora.
   Activa Apagado D42 y comprueba apagado físico y `off` reportado.
2. En **Herramientas para desarrolladores → Acciones → Smart LED Manager:
   Activar solicitud**, usa la luz D42, ID `d42_brillo`, nombre
   «Brillo D42», prioridad 60, RGB `[0, 80, 255]`, transición 0 s,
   **Permitir encendido** marcado y **Conservar tras reinicios** sin
   marcar. Antes, pulsa **Desactivar** en Apagado D42 para liberar
   su prioridad. Envía
   los siguientes brillos en orden, dejando que se estabilice cada uno.

   | Brillo aproximado | Campo de brillo de la acción (1–255) |
   | --- | ---: |
   | 10 % | 26 |
   | 30 % | 77 |
   | 50 % | 128 |
   | 70 % | 179 |

   La tira debe encenderse y aumentar de intensidad por etapas. Si
   70 % es excesivo para la instalación, usa 50 % como máximo y anótalo.
3. Con la luz estabilizada, repite dos veces la última acción con los
   mismos campos e ID. Observa si hay destello o cambio de brillo.
   Si activaste la escucha de eventos, cuenta por separado la primera
   orden y las repeticiones. Diagnóstico debe mantener una sola
   solicitud con ese ID. Comprueba que las equivalentes no generan
   órdenes adicionales mientras el estado y la firma sigan vigentes.
4. Cancela `d42_brillo`. Vuelve a activar Apagado D42 y confirma
   estado `off`. Rehabilita Base D42 para el siguiente caso.

**Aprueba** las variantes ejecutadas si encendido, apagado y brillo
reportan cambios coherentes con lo visto. La percepción del brillo
no tiene que seguir linealmente los porcentajes. Registra
deduplicación aparte si hizo falta evidencia adicional de invocaciones.

## D42-03 · Colores y transiciones

**Antes y entidades.** Luz D42 disponible, sin aviso activo. Revisa
`supported_color_modes` y `supported_features` de D42-01. Usa
el ID `d42_color` y la acción **Activar solicitud** del caso anterior.

1. En **Acciones → Activar solicitud**, elige la luz D42, prioridad
   60, brillo 77, transición 0 s y el mismo ID. Prueba
   rojo `[255, 0, 0]`, verde `[0, 255, 0]`, azul `[0, 0, 255]`
   y morado `[128, 0, 255]`. Espera cada cambio. Comprueba la familia
   de color que ves, el ganador y lo que publica ZHA, incluidos
   `color_mode` y los atributos presentes. Si es compatible,
   prueba también RGB `[255, 255, 255]`.
2. Con la misma solicitud selecciona azul y pon transición **3 s**.
   Tras estabilizar, pide rojo con 3 s y, aproximadamente un segundo
   después, vuelve a pedir verde con la misma ID. La orden final
   debe corresponder al verde. Si la capacidad de transición está
   publicada, observa si el cambio es gradual y registra el campo
   de transición en las llamadas disponibles. Si no se publica,
   consérvalo como no aplicable para el envío de transición por SLM.
3. Para canales blancos, cancela `d42_color` y libera la selección
   de zona. Desde la ficha de la luz en **ZHA**, o **Acciones →
   Luz: Encender**, usa **Temperatura de color** si la entidad la
   publica y conoces que esos canales están conectados. Usa
   **2700 K** y **5500 K** solo si están dentro de sus límites.
   En otro caso usa dos valores distintos del intervalo publicado.
   Apunta por separado el blanco cálido, el frío y el atributo
   `color_temp_kelvin`. Smart LED Manager ofrece RGB en este
   candidato. La prueba de Kelvin comprueba los controles nativos
   y los canales disponibles. [Acción nativa de luz](https://www.home-assistant.io/actions/light.turn_on/).
4. Desde **Diagnóstico** confirma que la solicitud de prueba quedó
   retirada y consulta **Último error** si faltó una respuesta.
   Restaura Base D42.

**Aprueba** RGB cuando los colores y el último cambio lógico se
observan en la tira y coinciden razonablemente con el reporte.
Clasifica por separado transición, blanco RGB y canales CCT. Anota si
el resultado nativo y el del motor difieren. Un color de pantalla
es una referencia aproximada para lo que emite una tira.

## D42-04 · Modos y liberación del control

**Antes y entidades.** Luz D42, zona **Prueba física D42**, modos
Base, Cine y Apagado, sin avisos ni reglas de prueba activos.

1. Abre **Smart LED Manager → Modos de iluminación** y activa Base.
   Activa Cine. La tira pasa de azul a morado y Diagnóstico deja
   de mostrar la selección de Base. Activa Apagado y comprueba que
   hay una ganadora activa que solicita apagar.
2. En **Configuración → Dispositivos y servicios → Smart LED Manager →
   dispositivo de la zona**, abre la entidad de selección **Modo**
   y elige **Sin modo**. Desaparece la intención del modo. En ausencia
   de otra solicitud, el estado puede quedarse como estaba. Selecciona
   Cine otra vez desde esa entidad y recarga la página del panel para
   comprobar que la selección persiste. El reinicio se comprueba en D42-12.
3. En **Configuración → Automatizaciones y escenas → Scripts →
   Crear script**, crea «Activar Cine D42». En **Secuencia → Añadir
   acción**, busca **Smart LED Manager → Activar modo de iluminación**.
   Selecciona **Cine D42 — Prueba física D42**, guarda y ejecuta el
   script tras seleccionar Base. La tira debe pasar a morado y Cine
   queda seleccionado una vez terminado el script. Si el selector
   no muestra un modo recién guardado, recarga el editor de HA.
4. Con Cine seleccionado, entra a **Modos de iluminación → Cine D42 →
   Editar**, cambia el brillo de 35 a 40 % y guarda. Comprueba que
   el mismo nombre y selección permanecen y que la intención actual
   se aplica sin un modo obsoleto. Guarda de nuevo con 35 % y
   comprueba **Ganadoras por luz**.
5. Si vas a registrar la variante de identidad del Bloque A, renombra
   temporalmente la zona **Prueba física D42** desde **Zonas → Editar**
   y comprueba en **Dispositivos y servicios** que su selector
   conserva el identificador. Ejecuta el script guardado. Vuelve al
   nombre anterior. Si verificas el interruptor opcional, marca
   **Crear interruptor del modo** en Apagado, guárdalo y selecciónalo.
   El interruptor refleja la selección activa mientras la tira queda
   apagada. Libera el modo y restaura la opción del interruptor.

**Aprueba** si las selecciones se reemplazan, el script usa el
modo esperado y editar conserva su identidad. Apagada conserva una
intención de apagado. Sin modo vuelve a resolver las demás
solicitudes y libera la zona. Deja Base seleccionado y conserva el
script D42 hasta la limpieza final.
[Capturas y guía de modos D.3.1](design/d31-evidence/README.md).

## D42-05 · Temperatura, umbrales e histéresis

**Antes y entidades.** Luz D42, Base D42 P20, ayudante numérico de
15 a 35 °C con paso 0,1 y, si hay un sensor físico apropiado, su
ID y unidad real. Empieza con Presencia apagada. Elige el ayudante
en el editor completo, que admite entidades `input_number`.

1. Abre **Iluminación inteligente → Mis automatizaciones → Crear
   regla → Tipo Numérica**. En **2. Origen o disparador → Entidad**
   elige «Temperatura D42». En **5. Destinos → Luces individuales**,
   solo la luz D42. Nombra la regla «Temperatura D42», prioridad
   40, brillo 102, transición 0 s y Fija. En **Activación numérica**
   usa **Siempre activa**, con cambio mínimo e intervalo mínimo
   entre cambios en 0. Conserva el intervalo de comunicación general.
2. En **Cálculo de color → Interpolación**, ajusta los dos puntos
   iniciales y usa **Agregar punto** hasta tener estos tres.

   | Temperatura | Color de referencia |
   | --- | --- |
   | 20 °C | Azul `#0000FF` |
   | 25 °C | Verde `#00FF00` |
   | 30 °C | Rojo `#FF0000` |

   Prueba **Simulador exacto** con 20, 25, 27,5, 30 y 34. La
   previsualización muestra los puntos exactos, el intermedio de
   27,5 y el extremo rojo a 34, sin órdenes a la tira. Guarda y
   cambia el ayudante real desde **Ayudantes → Temperatura D42** o
   con **Acciones → Número: Establecer valor**. Recorre 18, 20, 25,
   27,5 y 30 °C, luego 27,5 y 20 °C para la bajada. El color
   esperado varía con el valor y el diagnóstico mantiene la regla.
3. Con la misma regla en **Color fijo** (elige verde), usa
   histéresis 0 para aislar las cuatro fronteras. Entre filas guarda
   el operador nuevo y parte del valor inactivo indicado. Para
   Dentro/Fuera usa límites de **20 y 30 °C**.

   | Activación numérica | Secuencia de prueba y resultado lógico |
   | --- | --- |
   | Por encima · umbral 25 | 24,9 y 25,0 inactiva, 25,1 activa, 24,9 libera |
   | Por debajo · umbral 25 | 25,1 y 25,0 inactiva, 24,9 activa, 25,1 libera |
   | Dentro del rango | 19,9 inactiva, 20,0 activa, 30,0 sigue activa, 30,1 libera |
   | Fuera del rango | 25,0 inactiva, 19,9 activa, 20,0 libera, 30,0 sigue inactiva, 30,1 activa |

   El motor usa límites estrictos para activar Por encima y Por debajo.
   Con histéresis 0, una regla de estos dos tipos que **ya gana**
   permanece activa al llegar al umbral exacto. El rango interior
   incluye ambos límites y el exterior los excluye.
4. Repite las filas con los tres puntos y **Rangos**. Comprueba a
   **27,5 °C** verde en Rangos cuando la regla está activa, y un
   intermedio verde-rojo con **Interpolación** en la misma condición.
   Para permitir 27,5 en ambos modos puedes usar **Dentro del rango**.
   En los puntos exactos deben coincidir. La regla vuelve a Base
   cuando queda inactiva, aunque el patrón de color esté definido.
5. En **Por encima**, pon umbral 25 y **Histéresis** 1 °C. Usa un
   color fijo verde para que una variación de color no distraiga de
   la activación. Desde 24,0, cambia a 25,0 y 25,1. Solo 25,1
   activa. Baja a 24,9, 24,1 y 24,0 y vuelve a 25,0. Debe seguir
   activa. En 23,9 libera. Vuelve a 24,9 y 25,0, donde sigue
   inactiva, y a 25,1, donde se reactiva. Para las bandas restantes
   usa la siguiente comprobación si quieres acreditar la variante
   correspondiente de C-13.

   | Operador e histéresis 1 °C | Comprobación de permanencia y liberación |
   | --- | --- |
   | Por debajo, 25 °C | Activa en 24,9. Permanece en 26,0 y libera en 26,1 |
   | Dentro del rango, 20 a 30 °C | Activa en 20,0. Permanece en 19,0 y 31,0. Comprueba liberación en 18,9 y 31,1 en dos recorridos, reactivando dentro entre ellos |
   | Fuera del rango, 20 a 30 °C | Desde 25,0, activa en 19,9. Permanece en 20,9 y libera en 21,0. Activa en 30,1. Permanece en 29,1 y libera en 29,0 |

6. Vuelve a **Interpolación** con la tabla de colores y deja la
   regla **Siempre activa**. Para mantener Base P20 y Cine P60 sin
   sustituir la base, puedes usar la solicitud P20 de D42-07. Activa
   Cine, cambia el ayudante primero a 25 y luego a 30. Diagnóstico
   debe mostrar la regla enmascarada y la tira morada estable.
   Libera Cine. Se espera rojo del último valor válido.
7. Si una fuente apropiada pierde por sí sola disponibilidad, registra
   `unknown` o `unavailable` y verifica liberación y reevaluación
   desde inactiva al recuperar un valor válido. El ayudante numérico
   funciona con valores válidos ordinarios. Deja pendiente la variante
   que no puedas reproducir sin interferir con la instalación.
   Cualquier repetición con un sensor físico usa su propia unidad
   y rango, y se anota aparte.
8. Para las variantes B y B.1, agrega y elimina un punto de prueba.
   Intenta dejar dos valores iguales, y en otro borrador deja
   un solo punto. Comprueba que el formulario impide guardar
   estos borradores. Usa **Restaurar borrador**. Cambia un punto y sal con
   **Descartar cambios y salir**. No debe llegar una orden por el
   borrador. Guarda luego un cambio deliberado, reabre la regla y
   comprueba el punto aplicado y su misma identidad.
9. Para la variante del editor nativo, usa **Configuración →
   Dispositivos y servicios → Smart LED Manager → Configurar →
   Reglas inteligentes → Editar regla existente**. Elige la regla
   Temperatura D42, cambia brillo 102 a 115, confirma los puntos
   y guarda. Abre la misma regla en el panel y comprueba que se
   conservan la fuente, los puntos y el ID. Devuelve el brillo
   a 102 y espera la confirmación de guardado.

**Aprueba** las variantes demostradas cuando la activación sigue los
límites, no oscila dentro de la banda activa y la tira responde al
último valor vigente. Anota por separado el resultado con ayudante,
sensor real y fuente inválida. **Para seguir**, deshabilita la regla
Temperatura D42 y vuelve a Base.

## D42-06 · Reglas mediante sensores e interruptores

**Antes y entidades.** Luz D42, ayudante **Presencia D42**, regla
continua P40, modo Base D42 P20 y, para el subcaso de evento, ayudante
**Botón** «Evento D42». Mantén la regla de temperatura deshabilitada.

1. Ve a **Iluminación inteligente → Mis automatizaciones** y abre
   Presencia D42 para confirmar **Estado → Es igual → Encendido**.
   Activa Base. En **Configuración → Dispositivos y servicios →
   Ayudantes**, abre el interruptor y enciéndelo. La tira pasa a
   verde P40. Apágalo. Debe volver a Base azul P20. Comprueba ambas
   decisiones en **Ganadoras por luz**.
2. Con la condición encendida, activa Cine. Edita Presencia D42 en
   el catálogo y cambia su color a `#00B446`, su brillo a 115 y
   prioridad a 45. Para la variante de edición de destinos, sustituye
   **Luces individuales** por **Zonas Smart LED Manager** con la
   zona D42. Usa **Previsualizar destinos** y confirma que resuelve
   únicamente la misma luz. Guarda. Cine debe seguir ganando.
   Libéralo y comprueba la intención verde
   actualizada. Repite con Cine activo, deshabilita la regla mediante
   **Deshabilitar** y libera Cine. La regla anterior queda retirada.
   Reactiva Base si ya lo sustituiste. Habilita de nuevo y reabre
   la definición para verificar los cambios guardados.
3. Para el disparador, abre **Mis automatizaciones → Crear regla →
   Tipo Evento → Origen o disparador → Pulsación de un ayudante**.
   Usa «Evento D42», nombre «Evento ámbar D42», luz D42, RGB
   `#FF8800`, brillo 102, prioridad 50, efecto Fija, 8 s y
   **Continuar contando el tiempo**. Pulsa una vez y de nuevo unos
   2 s después desde la ficha del botón. Debe renovarse la misma
   solicitud. Activa Cine, pulsa dos veces separadas por unos 2 s
   y espera al menos 10 s desde la última antes de liberar Cine.
   El ámbar vencido no debe reaparecer. Comprueba el único ID y la
   hora de caducidad en Diagnóstico. Como variante de disparador
   que admite el editor, puedes crear otro evento con **Cambio de
   estado**, el interruptor y destino de estado **Encendido**.
   Prueba uno por vez.
4. Si tienes un sensor físico apropiado, puedes sustituir la
   condición en una copia de la regla por su estado real, con
   destino único. Acciona físicamente el sensor de forma ordinaria
   y registra su cambio de estado y el resultado en la tira.
   Conserva el tipo de fuente en la ficha.

**Aprueba** cuando la condición activa y libera la iluminación
vigente, la regla conserva su edición y el evento se renueva sin
acumular solicitudes. Registra variantes físicas del sensor y del
disparador por separado. Deshabilita las reglas de evento y deja
Presencia con el destino individual y los valores originales P40,
`#00FF00` y brillo 102.

## D42-07 · Prioridades y avisos temporales

**Antes y entidades.** Luz D42, Cine P60, Apagado P60, Presencia
P40 y Aviso rojo P90 de 10 s. Temperatura y los eventos quedan
deshabilitados. Usa la solicitud independiente `d42_base` para
mantener azul P20 cuando Cine ocupe el único modo de la zona.

1. Libera la selección de zona. En **Herramientas para
   desarrolladores → Acciones → Activar solicitud**, crea
   `d42_base`, nombre «Base D42 (solicitud)», destino luz D42,
   RGB `[0, 80, 255]`, brillo 77, P20 y transición 0 s.
   Deja **Conservar tras reinicios** sin marcar y duración vacía. Enciende
   «Presencia D42», activa Cine en **Modos de iluminación** y
   ejecuta el aviso rojo mediante **Notificaciones → Probar en
   las luces**. Actualiza Diagnóstico en cada paso.

   | Paso | Ganador y color esperado |
   | --- | --- |
   | Base sola | P20 azul |
   | Presencia encendida | P40 verde |
   | Cine seleccionado | P60 morado |
   | Aviso en ejecución | P90 rojo |
   | Aviso vencido | P60 morado |
   | Desactivar Cine | P40 verde |
   | Apagar Presencia | P20 azul |

2. Repite desde **Apagado D42** seleccionado. Confirma `off` y
   oscuridad antes. Al ejecutar el aviso P90 debe encenderse
   temporalmente en rojo y regresar a Apagado al vencer. Crea un
   **Aviso bajo D42** ámbar `#FF8800`, brillo 30 %, P50 y 5 s,
   en tiempo real. Ejecútalo con Cine o Apagado P60. Debe quedar
   enmascarado y finalizar sin aparecer.
3. Con Cine activo y sin aviso, apaga y enciende el ayudante
   de presencia. La regla debe retirarse y volver a estar activa
   bajo Cine. Desactiva Cine con el ayudante encendido y verifica
   el último estado verde. Apaga el ayudante y corrobora Base.
4. Para los empates, deja solo Base P20. En **Smart LED Manager →
   Configuración → Prioridades**, apunta el desempate original.
   Elige una política, pulsa **Guardar**, espera **Configuración
   guardada** y
   comprueba que la opción sigue seleccionada. Solo entonces crea
   dos solicitudes nuevas por **Acciones → Activar solicitud**,
   ambas P55 y 30 % de brillo (77), sin persistencia ni duración.
   Usa `d42_a_empate` azul y `d42_z_empate` rojo.

   | Ajuste guardado | Orden de activación | Resultado |
   | --- | --- | --- |
   | La solicitud más reciente | Azul y luego rojo | Rojo |
   | La solicitud más antigua | Azul y luego rojo | Azul |
   | Orden del identificador | Rojo y luego azul | Azul, ID `d42_a_empate` |

   Cancela las dos por ID entre recorridos. Guardar las opciones
   puede recargar la integración y terminar las solicitudes
   transitorias. Si desaparece `d42_base`, repite el paso 1 antes
   de crear el par. D42-07-A confirmó los tres resultados sin una
   recarga manual adicional.

**Aprueba** si se observa la secuencia de ganadores y colores,
también el retorno a Apagado y el resultado de cada desempate
ejecutado. Consulta **Enmascarada en**, **Ganadoras por luz** y el
estado de la tira. **Para seguir**, restaura el desempate, cancela
las tres solicitudes por ID y deja Presencia apagada.

## D42-08 · Animaciones y cancelación (M-17)

**Antes y entidades.** Luz D42, Parpadeo P70 con periodo 4 s, Pulso
P70 con periodo 6 s, Cine fijo y Apagado. Conserva el intervalo
mínimo de **Configuración → Prioridades → Protección de la red
(avanzado)**. Observa pocos ciclos y detén cualquier efecto molesto.

1. En **Modos de iluminación**, activa Parpadeo D42. La tira debe
   alternar rojo y apagado. En **Editar → Opciones avanzadas →
   Periodo**, cambia a 6 s, guarda y observa el cambio de ritmo.
   Activa Cine antes del siguiente cambio de estado. Debe quedar
   fijo en morado. Revisa **Animaciones activas**, **Órdenes
   pendientes** y las invocaciones `light` si las capturaste.
2. Activa Pulso, comprueba una variación de intensidad verde y
   cambia el periodo de 6 a 8 s en la misma ruta. Activa Apagado
   en plena animación. Debe quedar oscuro, sin pulsos tardíos.
3. Con Pulso vigente, ejecuta el aviso rojo P90. Debe verse el
   aviso fijo y después regresar la animación del modo vigente.
   Repite seleccionando Cine antes de que el aviso termine. Al
   vencer debe aparecer Cine sin fotogramas del modo anterior.
4. En **Iluminación inteligente → Notificaciones**, crea «Pulso
   temporal D42» verde, brillo 30 %, efecto Pulsación, periodo
   6 s, P75 y duración 20 s en tiempo real. Con Cine seleccionado,
   ejecútalo y cancela su solicitud concreta desde **Acciones →
   Cancelar solicitud** antes del vencimiento. Usa el
   [ID de la solicitud activa](#id-para-cancelar-un-aviso).
   Debe volver Cine y desaparecer la animación.
5. Con Pulso D42 seleccionado, ejecuta **Configuración → Dispositivos
   y servicios → Smart LED Manager → menú de la entrada → Recargar**.
   Comprueba que el panel abre, que el modo persistente se recupera
   y que queda una sola animación vigente para la luz. Cambia a Cine
   y observa durante dos periodos anteriores. No debe volver ningún
   fotograma anterior. Anota la última orden antes de recargar,
   las posteriores y el intervalo configurado. Un envío que ya
   estaba en tránsito puede llegar antes de estabilizarse el ganador.

**Aprueba** cada variante si la animación visible concuerda con
las órdenes vigentes y las sustituciones o cancelaciones cesan
los fotogramas anteriores. La velocidad puede quedar limitada
por la protección de red y la respuesta Zigbee. Deja pendiente
cualquier variante de M-17 sin evidencia. **Para seguir**, activa
Base y cancela cualquier aviso D42 residual.

### ID para cancelar un aviso

Mientras el aviso está activo o pausado, abre **Smart LED Manager →
Configuración → Diagnóstico** y pulsa **Descargar diagnóstico**. En el
JSON local, busca el nombre del aviso dentro de `runtime.requests`
y copia el valor completo de `request_id` de su solicitud. También
puedes buscar `smart_led_manager:notice:` en el archivo. Selecciona
**Herramientas para desarrolladores → Acciones → Smart LED Manager:
Cancelar solicitud** y pega ese valor en el campo de identificador.

En D42-08, la definición guardada tenía el ID
`16df0188de3c4772bb7c77def6566b11`. La ejecución
activa tenía el `request_id`
`smart_led_manager:notice:16df0188de3c4772bb7c77def6566b11`.
**Cancelar solicitud** actúa sobre la ejecución y conserva la
definición guardada.

## D42-09 · Pausa, reanudación y caducidad de avisos

**Antes y entidades.** Luz D42 con Base P20 y sin reglas D42
activas. Usa un cronómetro sencillo. Guarda desde
**Iluminación inteligente → Notificaciones → Crear aviso** los
tres avisos bajos y altos adicionales. Todos usan efecto Fija,
transición 0 y brillo moderado. El rojo P90 ya existe.

| Aviso | Prioridad | Duración | Comportamiento |
| --- | ---: | ---: | --- |
| Ámbar real D42 · `#FF8800`, 30 % | 70 | 8 s | Continuar contando el tiempo |
| Ámbar pausa D42 · `#FF8800`, 30 % | 70 | 10 s | Pausar y continuar después, 1 minuto adicional, casilla de pausa por indisponibilidad desmarcada para estos recorridos |
| Aviso rojo D42 · `#FF0000`, 50 % | 90 | 10 s | Continuar contando el tiempo |
| Cobertura D42 · `#8000FF`, 25 % | 95 | 80 s | Continuar contando el tiempo |

1. **Tiempo real.** Ejecuta Ámbar real en t=0. Ejecuta Rojo hacia
   t=2 s. Al terminar el rojo hacia t=12 s la tira vuelve a Base.
   Ámbar vence hacia t=8 s aunque esté enmascarado. Comprueba que
   no reaparece. En esta prueba y en las siguientes usa
   **Probar en las luces** o **Acciones → Ejecutar aviso guardado**
   y toma el inicio al confirmar el envío.
2. **Pausa antes de mostrarse.** Ejecuta Rojo en t=0 y Ámbar pausa
   en t≈2 s. El ámbar debe conservar casi los 10 s lógicos
   mientras Rojo gana. Tras vencer Rojo, debe verse ámbar y luego
   Base. Actualiza **Ejecuciones temporales por luz** para ver
   el saldo y el estado pausado.
3. **Interrupciones consecutivas.** Ejecuta Ámbar pausa en t=0,
   Rojo en t≈3 s. Ámbar conserva unos 7 s. Cuando termine Rojo,
   espera unos 2 s de ámbar y ejecuta Rojo otra vez. Al terminar
   debe quedar cerca de 5 s de ámbar, con el mismo límite absoluto.
   Registra los tiempos reales de lanzamiento. Si necesitas
   manejar una sola pestaña, deja abiertos los avisos guardados
   antes de comenzar.
4. **Cancelación.** Mientras Ámbar pausa esté enmascarado, copia
   el [`request_id` completo](#id-para-cancelar-un-aviso) y cancélalo con
   **Acciones → Cancelar solicitud**. Al terminar Rojo debe
   volver Base directamente. La ejecución ámbar desaparece.
5. **Caducidad absoluta.** Ejecuta Cobertura y, un segundo después,
   Ámbar pausa. A los **70 s desde que activaste Ámbar pausa**,
   el ámbar debe caducar por completo aunque conserve saldo.
   Cuando termine Cobertura (80 s desde su propio inicio), debe
   volver Base. Comprueba **Caducidad absoluta** y la ausencia
   de reaparición.

**Aprueba** si la tira muestra el ganador vigente, el saldo cambia
con la política programada y los avisos cancelados o vencidos no
reaparecen. Los segundos de estos pasos describen el reloj lógico.
Anota aparte la demora visible y de ZHA. Las variantes con
indisponibilidad real se observan solo si se puede hacer D42-11
con seguridad. Cancela los avisos que queden y deja Base.
[Capturas de avisos y diagnóstico D.2](design/d2-evidence/README.md).

## D42-10 · Control manual y atribución física

**Antes y entidades.** Luz D42, Base P20, Cine P60, aviso P90.
En la barra lateral abre **Smart LED Manager**, elige la tarjeta
**Configuración** y entra en **Prioridades**. En la sección **Control
manual**, abre «¿Qué ocurre cuando alguien cambia una luz
manualmente?». Anota la política habitual y empieza en **Solo mediante
una acción manual explícita** (`service_only`). Pulsa **Guardar**
si cambiaste la opción y espera la confirmación. Revisa antes
si ya está vigente un control manual habitual sobre esa luz.
Si lo hay, acuerda cómo aislarlo y restaurarlo antes de usar la
acción de prueba, que trabaja con una solicitud estable por luz.

1. Activa Base. En **Herramientas para desarrolladores → Acciones →
   Smart LED Manager: Establecer control manual**, elige la luz
   D42, habilitado, P60, verde `[0, 255, 0]` y brillo 77.
   La solicitud manual gana frente a Base. Dispara el aviso
   P90. Debe ganar temporalmente y devolver el control al verde.
   Repite la acción manual con **Activado** desmarcado.
   Se elimina la intención manual y vuelve Base.
2. Desde el control nativo de la entidad de ZHA, cambia el color
   a rojo o apágala un momento. Observa el reporte nativo y si
   Base se reafirma. En Diagnóstico verifica que no aparece
   `manual:detected:<entidad>`. Repite con un cambio interno de
   Base a Cine. Anota las órdenes internas y reportes posteriores.
   Si los contextos están disponibles, registra únicamente si
   coinciden, faltan o son ambiguos. Evita inferir su origen por
   el color o la hora de un único reporte.
3. Solo tras un recorrido estable, selecciona **Respetar cambios
   detectados durante 15 minutos** (`temporary`) en la misma
   sección y pulsa **Guardar**. Espera la confirmación del guardado
   y a que la integración esté disponible. Activa Base. Cambia la luz desde HA
   a verde 30 %. Si el cambio se atribuye a una intervención
   externa y genera una solicitud manual, confirma P60 y
   vencimiento de 15 minutos desde el último cambio detectado.
   Lanza un aviso P90 para verificar el arbitraje y después deja
   reposar hasta vencer sin más cambios directos. Observa si Base
   recupera el control. Si no se crea la solicitud o un reporte
   posterior reinicia el plazo, regístralo con sus tiempos.
4. Si la atribución anterior es estable, limpia la solicitud
   temporal, elige **Respetar cambios manuales detectados**
   (`respect`), guarda y repite con Base P20 y un cambio directo a
   morado 30 %. Si se crea la solicitud persistente, anota
   su ID y prueba **Recargar** desde la entrada. Si coincide con
   tu ventana de mantenimiento, reinicia Core desde
   **Configuración → Sistema → icono de encendido → Reiniciar Home
   Assistant** y confirma el mismo ID y su intención vigente.
   Si no se puede reiniciar en esta ronda, registra esa parte
   como pendiente. Comprueba que el coordinador anterior
   no genera detecciones tardías ni órdenes repetidas.
5. Desactiva el control manual explícito para la luz D42 para
   retirar ambas variantes manuales y vuelve a **Solo mediante
   una acción manual explícita**. Guarda y comprueba que Base vuelve
   a ganar y Diagnóstico queda libre de solicitudes manuales D42.

**Aprueba** cada política en su alcance observado si se conserva
el arbitraje, la duración o persistencia esperada y las órdenes
internas no generan un bucle de detecciones. Si los reportes
físicos llegan sin contexto y no se puede atribuir su origen,
conserva esa variante como pendiente o no reproducible. Para
esta ronda, usa exclusivamente controles de Home Assistant.

## D42-11 · Indisponibilidad, recuperación y fallo D1-05

**Antes y entidades.** Luz D42 comprobada desde ZHA, con medio de
desconexión habitual y seguro del **controlador individual**. En
**Smart LED Manager → Configuración → Recuperación** registra
el perfil y las esperas reales. Usa **Recuperar al reconectar**
habilitado para probar la resincronización. Anota
**Comprobar respuesta de la luz** y su tiempo adicional si está
habilitado. El perfil Equilibrado tiene ocho reintentos en
5, 5, 10, 20, 40, 60, 60 y 60 s programados. Los tiempos de
llamada y confirmación se suman según las condiciones reales.

Para interpretar el resultado, registra por separado el estado que ZHA
publica en **Estados**, el fallo de envío en los registros, la recuperación
de la intención en **Diagnóstico** y lo que hace la tira. Una orden
puede fallar mientras ZHA sigue mostrando `on` u `off`. El retorno de
alimentación puede permitir aplicar la intención retenida aunque nunca
hubiera una transición a `unavailable`. **Comprobar respuesta de la
luz**, cuando está habilitado, compara el estado que reporta Home
Assistant con la intención aplicada. La respuesta física se anota
mediante observación.

1. Abre **Herramientas para desarrolladores → Estados** para
   controlar disponibilidad, **Diagnóstico** para ver ganadora,
   recuperaciones y avisos, y **Configuración → Sistema →
   Registros** para ZHA y Smart LED Manager. Activa Base azul
   y anota el resultado físico y reportado. Usa únicamente el
   medio normal de interrumpir su alimentación. Registra la
   hora, la tira apagada y el estado que aún publica ZHA.
2. **D1-05, ventana todavía disponible.** Si el controlador está
   realmente apagado y ZHA aún muestra `on` o `off`, activa
   Cine morado P60 una vez. Comprueba la hora de envío y si
   se registra un fallo real de servicio, espera agotada o error
   ZHA con la entidad todavía disponible al despachar.
   Una orden sin cambio equivalente puede deduplicarse, por
   eso se pide un color distinto. Si se observa fallo, registra
   el error, el ganador retenido y los reintentos. Si ZHA ya
   indica `unavailable` o no hay error comprobable, ese intento
   queda como **No reproducible** o **Pendiente** para D1-05.
   La evidencia histórica de inyección se conserva por separado.
3. **Recuperación tras indisponibilidad.** Si ZHA marca de forma
   natural `unavailable`, anota cuándo ocurrió. Activa Apagado
   con la tira sin alimentación. En Diagnóstico confirma
   Apagado como ganador vigente e intención retenida. Restablece
   la alimentación. Observa primero el estado inicial del
   controlador y luego el resultado al volver a estar disponible.
   La tira debe estabilizarse apagada y el morado anterior no debe
   reproducirse. Si ZHA no marca indisponibilidad dentro de tu
   ventana segura de prueba, restablece la alimentación y deja
   pendiente esta variante. Conserva la configuración de
   disponibilidad de la red.
4. Tras estabilizar y solo si es seguro repetir un ciclo,
   comienza con Apagado, desconecta del mismo modo y cambia a
   Cine con la tira desconectada. Si quieres cubrir el vencimiento,
   ejecuta Rojo en tiempo real y espera a que sus 10 s terminen
   antes de alimentar. Se espera Cine vigente en la reconexión,
   sin rojo vencido. Para cubrir cancelación, puedes cancelar
   por ID un aviso aún vigente antes de restablecer la alimentación.
   En cada etapa copia disponibilidad, hora de órdenes, errores,
   ganador, intentos y tiempo de estabilización.
5. Si ya acreditaste la transición a no disponible y regreso,
   puedes comparar una vez **Recuperar al reconectar** deshabilitado.
   Sin otra orden, el retorno de disponibilidad por sí
   mismo no solicita resincronización por ese ajuste. Los fallos
   de envío y sus reintentos se observan por separado. Si la
   verificación de estados se usa, registra **Sin confirmar**
   si la comparación del estado reportado no confirma la intención.
   Consigna el fallo de llamada por separado, si ocurrió.
   Restaura el ajuste original y confirma el control nativo.
6. Para la variante de D.2, aprovecha los ciclos ya previstos
   si ZHA se vuelve no disponible. Usa un aviso de 10 s con
   **Pausar y continuar después**, límite adicional 1 minuto y,
   en una de las ejecuciones, **Pausar también si la luz no
   está disponible**. Si coincide con ese momento, lánzalo
   mientras ZHA indica no disponible y conserva saldo y plazo.
   La pausa conserva el saldo hasta que vuelve la luz, dentro
   del límite absoluto. En la ejecución comparable sin la
   casilla, el tiempo sigue consumiéndose si el aviso es el
   ganador. Si no puedes observar dos ejecuciones seguras,
   registra las variantes faltantes.

**Aprueba** la recuperación probada si se aplica el ganador actual,
se descartan solicitudes obsoletas y las recuperaciones y órdenes
pendientes terminan. Cada variante de apagado, encendido o aviso
caducado debe tener su evidencia. **D1-05 requiere el error real y
la disponibilidad aparente al despachar**. Si faltó una de las dos
pruebas, conserva su estado separado. La energía se restablece al
terminar el caso. No cambies firmware ni desconectes el coordinador.

## D42-12 · Reinicio, recarga, persistencia y diagnóstico

**Antes y entidades.** Luz D42 disponible, Base, Cine y Apagado,
Presencia D42 habilitada, ayudante Presencia, parámetros de
Prioridades y Recuperación anotados. Crea en **Notificaciones**
«Reinicio D42», rojo a 30 %, P90, 60 s en tiempo real y único
destino D42. Acuerda el momento de reiniciar Core.

1. Enciende Presencia y selecciona Cine. Comprueba que verde P40
   queda enmascarado. Ejecuta «Reinicio D42». Antes de que venza,
   recarga desde **Configuración → Dispositivos y servicios →
   Smart LED Manager → menú de la entrada → Recargar**. El aviso
   transitorio debe terminar y Cine recuperarse. Comprueba panel,
   cinco secciones, modo, regla, preferencias y Diagnóstico.
   Libera Cine y comprueba que la regla habilitada se reevaluó con
   el ayudante todavía encendido. Desactiva Presencia al terminar.
2. Selecciona Cine, ejecuta de nuevo «Reinicio D42» y, con aviso
   aún activo, usa **Configuración → Sistema → icono de encendido →
   Reiniciar Home Assistant**. Esto reinicia Core. Al regresar,
   espera que la entrada cargue y la luz se estabilice. Verifica
   Cine físicamente, definiciones de avisos, estado de las reglas,
   prioridad, recuperación, panel y ausencia de la ejecución roja.
   [Recarga y reinicio en Home Assistant](https://www.home-assistant.io/common-tasks/general/restarting/).
3. Elige Apagado, deja que la tira se apague y repite **Reiniciar
   Home Assistant**. Debe recuperarse Apagado como solicitud activa.
   En ambos arranques confirma que termina el trabajo anterior y
   que el panel y sus diagnósticos vuelven a responder. Si quedó
   por comprobar una solicitud manual persistente de D42-10,
   verifica su ID en un recorrido separado con Base a P20 y
   retírala inmediatamente después.
4. **Recarga compatible opcional.** Ejecuta «Reinicio D42» de nuevo
   y guarda en el panel un cambio inocuo en otra definición de
   prueba. Anota si se conserva el plazo original del aviso
   durante la recarga de opciones. Una recarga iniciada al
   aplicar una revisión compatible puede conservar la ejecución
   vigente. La recarga manual del paso 1 la termina.
5. Si D42-11 ya produjo un ciclo de alimentación del controlador,
   anota lo que viste al encenderse, antes y después de cualquier
   orden registrada. Distingue el arranque propio del controlador,
   reiniciar Core y reiniciar todo HAOS. Conserva en laboratorio
   el antecedente de eliminación o corrupción de almacenamiento.

**Aprueba** si los modos y preferencias sobreviven, las reglas
habilitadas se reevalúan, la interfaz responde y el trabajo
transitorio sigue el comportamiento correspondiente. Anota la
observación física con ganador y hora de estabilización.
Termina con la [limpieza y reversión](haos-d42-preparation.md#limpieza-y-reversión).
