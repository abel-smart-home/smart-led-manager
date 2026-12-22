# D.4.5-R.1 · Liberación manual detectada al activar un modo

## Alcance y diagnóstico

El candidato físico `2a530a0814b6e6efb33f54078d75a0d322bd133c` cerró
D.4.4.1. Abel inició D.4.5 el 15/12/2026 a las 14:20
(America/Tijuana). El seguimiento comunicado el 21/12/2026 a las
13:33 acredita 143 h 13 min transcurridas y uso activo aparentemente
correcto. Al cambiar manualmente una tira, su solicitud detectada de
prioridad 60 retenía el control bajo `respect` incluso al volver a
solicitar un modo de menor prioridad por voz.

La nueva casilla es opcional, desactivada de inicio. El coordinador
retira las solicitudes detectadas de las luces autorizadas del modo
en la misma mutación que selecciona el modo. Volver a solicitar el modo
vigente conserva su solicitud y retira únicamente el control detectado.
El guardado confirmado usa el almacenamiento existente. La detección
posterior sigue funcionando; los eventos manuales encolados antes de
la activación quedan invalidados para sus luces. El motor, las
prioridades, los IDs de entidad y la recuperación Zigbee se conservan.

## Comprobaciones automatizadas

| Caso | Cobertura |
| --- | --- |
| MR-01 | Preferencia ausente, desactivada y política temporal. |
| MR-02 | Panel, selector, interruptor ya encendido, acciones, script y activación repetida. |
| MR-03 | Luces de otras zonas y luces ajenas al modo de la misma zona; manual explícito, regla y aviso existentes. Desactivación de modo. |
| MR-04 | Mutación única, ganador final, reactivación sin órdenes duplicadas, detección encolada y reintento tras fallo de guardado. |
| MR-05 | Persistencia y recarga en Core, nuevo cambio manual y restauración automática. |
| MR-06 | Configuraciones anteriores, guardado confirmado, validación de tipo, traducciones, navegación y teclado en Chromium. |

La CI ordinaria conserva su matriz de Core, Ruff y cobertura Python,
pruebas frontend, Chromium, `browser_update`, Hassfest y HACS. El
entorno local Windows superó Ruff, 85 pruebas Python focalizadas, 48
pruebas frontend y el recorrido Chromium con servicios simulados. La
ejecución completa de pytest con cobertura se delega a los runners
Linux porque el complemento de pruebas de Home Assistant requiere
`fcntl`, que no está disponible en Windows.

La primera ejecución ordinaria de `2e918eb` encontró dos incidencias.
Las fixtures de pytest fallaron antes de las pruebas al instalar
`habluetooth 10.0.1`, sin `recover_adapter`. El
[job aprobado del 15/12](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49659718082/job/152954690828)
usó `9.0.0`, por lo que esa versión queda fijada sólo para el entorno
de pruebas. Chromium reportó un desbordamiento en Prioridades durante
la captura posterior a marcar la casilla con el teclado. Se conserva
el foco, se limita el ancho del texto y se espera la disposición tras
redimensionar. El recorrido local verifica el foco y el ancho en las
cuatro combinaciones de tamaño y tema.
[CI de rama inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/50915201651) ·
[CI del PR inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/50915213382).

El artefacto `ha-core-panel-c26` añade las capturas de la casilla marcada
y desmarcada en escritorio (1280 × 900) y móvil (390 × 844), temas
claro y oscuro. Deben compararse con
[Prioridades aprobada](design/reference/19-prioridades.png) y las
capturas [de escritorio](design/c26-evidence/desktop-priorities.png)
y [móvil](design/c26-evidence/mobile-priorities.png). Se conserva la
disposición existente y se añade la casilla bajo la política manual,
visible al seleccionar respetar cambios manuales.

## Resultado físico definitivo sobre `ff5408c`

Abel confirmó 4/4 casos y el funcionamiento excelente al alternar modos
predefinidos y control manual, con las automatizaciones conservadas.
La observación de usabilidad queda atendida satisfactoriamente. La fecha
y hora de cada caso y los registros individuales no fueron aportados.
Se conserva a continuación el procedimiento original con su resultado.

Conserva un respaldo de Home Assistant. Descomprime el ZIP del candidato
y actualiza únicamente `custom_components/smart_led_manager` en la
configuración de HAOS. Reinicia Core y refresca el navegador. Conserva
la entrada, los datos de `.storage`, las entidades y la exposición de
Matter Hub. En **Smart LED Manager → Configuración → Prioridades**
selecciona **Respetar cambios manuales detectados** y activa
**Liberar control manual detectado al activar un modo**. Guarda y
comprueba que se conserva al reabrir Prioridades.

| Caso | Acción y resultado esperado | Estado |
| --- | --- | --- |
| VF-MR-01 | Activa un modo mediante Alexa, cambia manualmente color o brillo de la tira y solicita otro modo por voz. El nuevo modo recupera el control de sus luces cuando gana por prioridad. | Aprobada por Abel |
| VF-MR-02 | Cambia manualmente la tira y solicita por Alexa el mismo modo que ya estaba seleccionado. Si Core recibe la activación, debe recuperar el control. Si no sucede, registra si la orden de activación llegó a Core (el interruptor puede estar ya encendido); una orden nativa equivalente permite distinguir el comportamiento de la integración del reenvío del puente. | Aprobada por Abel |
| VF-MR-03 | Desactiva y guarda la opción. Cambia la tira manualmente y solicita un modo de menor prioridad. Debe respetarse el cambio. Vuelve a activar y guardar la opción. | Aprobada por Abel |
| VF-MR-04 | Tras haber liberado el manual detectado, recarga la integración o reinicia Core. Comprueba que la preferencia sigue activa, que no reaparece la solicitud retirada y que el uso habitual continúa correctamente. | Aprobada por Abel |

Registra el SHA instalado, Core, fecha y hora local, resultado de cada
caso y cualquier incidencia. Si una regla, aviso o manual explícito gana
por prioridad, debe conservar su control. La opción actúa cuando la orden
llega a Home Assistant; el reenvío de una orden repetida depende de la
exposición de Alexa/Matter.

## Evaluación de estabilidad

El propietario confirmó el uso habitual y aprobó las cuatro comprobaciones.
El cambio voluntario reutiliza el arbitraje y la persistencia existentes.
D.4.5 y D.4.5-R.1 quedan cerradas con evidencias atribuidas a sus SHA
respectivos. D.4.3 sigue aplazada, D42-11 parcial y F4-06 no reproducida.
D.4.6 está autorizada. [Consolidación](haos-d46-consolidacion.md).
