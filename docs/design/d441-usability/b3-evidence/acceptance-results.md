# Comprobaciones parciales de B.3

El alcance de este registro es técnico y de laboratorio con Demo.
La validación integral D441-01 a D441-25 conserva 0 de 25 casos y
sus variantes físicas siguen pendientes.

| Caso | Evidencia prevista en las pruebas de B.3 |
| --- | --- |
| D441-01 | Liberación explícita y repetición, intención vigente, Store y ausencia de un ganador intermedio. |
| D441-02 | Liberación detectada y coexistencia con control solicitado en una luz. |
| D441-03 | Aviso ad hoc prioritario, vencimiento conservado, vuelta a Apagada si resulta ganadora y ausencia de ganador. |
| D441-04 | Tres luces en el laboratorio, aislamiento, IDs similares y rechazo mediante sesiones WebSocket autenticadas. |
| D441-05 | Fallo inyectado de Store, reparación deliberada, revisión obsoleta y etiquetas traducidas. |
| D441-22 y D441-23 | Comparación de Diagnóstico en cuatro combinaciones, foco y teclado. |
| D441-24 | Configuración recargada, persistencia y revisión del coordinador. |
| D441-25 | Pruebas locales y validadores de la rama. |

Las pruebas del Store usan un directorio temporal y una inyección
controlada en su escritura atómica. Las pruebas de navegador usan
las entidades Demo del contenedor oficial. REF-D441-12 se ejerce
con un conflicto real de revisión, registrando que se preservó el
manual creado por otra acción. El fallo de Store tiene su propia
prueba y resultado. En la pantalla instalada se conservan el tema,
la navegación y la descarga nativa. La tarjeta añade el ID literal
y las zonas conocidas, y el detalle técnico se agrupa en secciones
desplegables. La interfaz excluye los mandos de la maqueta.

La matriz de referencia ejecuta Core 2026.11.0, 2026.11.2 y 2026.11.3.
Las capturas corresponden al navegador sobre Core 2026.11.3 cuando
finaliza el recorrido. Las pruebas locales de Windows acompañan esa
matriz con la limitación de `fcntl` del complemento de pytest.
Core 2026.12.0 y 2026.12.2 conservan sus evidencias de etapas
anteriores. CI-01, CI-02 y CI-03 mantienen su seguimiento
independiente. [Investigación de CI](../research/ci-investigation.md).

### Primera ejecución de B.3

En `94eba1447f96c8a08f4468e08291cdc683719e1a` pasaron la matriz
Python y Ruff, el frontend y los validadores. Chromium completó los
recorridos anteriores, incluido B.2, y agotó la espera de la primera
liberación por teclado de B.3 en push y PR. La prueba de B.3 pasó a
comprobar explícitamente el foco y a usar la pulsación de espacio que
emplea el recorrido de teclado existente. También registra el estado
real del botón, del diagnóstico y del motor ante un fallo.
[Chromium push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48867857171/job/150275962611) ·
[Chromium PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48867869123/job/150276000926).

La revisión siguiente pasó localmente Ruff, 331 pruebas Python y
170 subpruebas, con 3 omitidas y 81,06 % de cobertura con ramas
habilitadas en Windows, y 33 pruebas frontend. Python usó Home
Assistant 2026.11.2 y excluyó las pruebas integradas con dependencia
de `fcntl`. La matriz Linux ejecuta también ese módulo.

En `05ca4906412a0385eca9ba34057a37136d61ba22` Chromium confirmó la
liberación y el foco. La aserción posterior de la prueba falló porque
seguía ganando `slm_b2_automation_notify`, creado por B.2 en la misma
instancia Demo. El recorrido de B.3 se prepara retirando únicamente
los IDs de fixtures de B.2 y comprueba el ganador de partida.
[Trabajo Chromium](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48868827463/job/150279446709).

En `75a5b853f6617947991e7eda6332b80e50814636` Chromium completó el
recorrido en push y PR. Pasaron 379 pruebas por versión de Core con
87,53 % de cobertura con ramas habilitadas y 33 pruebas frontend.
La primera inspección de las 17 capturas mostró que el desplazamiento
centrado en el título dejaba algunos botones y mensajes fuera de la
vista móvil. Se ajustó el encuadre y se verificó la visibilidad de ese
control o mensaje antes de tomar cada captura, con el mismo árbol del
componente.
[CI push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48869485850) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48869493464) ·
[Primer artefacto visual de B.3](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48869485850/artifacts/16567171918).

La revisión visual posterior detectó que una confirmación de
liberación podía seguir visible después de actualizar el diagnóstico
con un manual posterior. La confirmación queda vinculada a la
revisión que se liberó. Una relectura que muestra una revisión nueva
retira la confirmación anterior y conserva el estado vigente.

Las primeras capturas también mostraron un contraste de texto de
2,90:1 en la confirmación del tema claro. El aviso de Diagnóstico usa
el color de texto principal del tema y conserva el color semántico en
el borde y fondo. La prueba instalada verifica el color de texto del
mensaje en ambos temas.

### Candidato aprobado por el propietario

En `482bd52` pasaron las cuatro ejecuciones finales, con 379 pruebas
Python por Core 2026.11.0, 2026.11.2 y 2026.11.3, 87,53 % de cobertura
total con ramas habilitadas y 36 pruebas frontend. El artefacto de Core
2026.11.3 incluye 19 capturas instaladas. Se conservan las comprobaciones
de aislamiento, revisión, entrega, OBS-B3-01 y OBS-B3-02. Las inyecciones
de fallos y reaperturas de Store son pruebas controladas.
[CI push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48886156689) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48886166304) ·
[Validadores push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48886156708) ·
[Validadores PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48886166335) ·
[Artefacto visual](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48886156689/artifacts/16573189091).

El propietario confirmó el reinicio completo en HAOS VirtualBox,
Core 2026.12.2, dentro de sus diez casos. Aprobó la experiencia visual
en PC y aceptó temporalmente OBS-NAV-01 en móvil. La validación física
y CI-01, CI-02 y CI-03 conservan su seguimiento.
[Resultados definitivos](owner-results.md).

### Corrección de auditoría de Actividad reciente

Las pruebas de frontend comprueban ambos orígenes manuales en español
e inglés, los nombres coincidentes con las cadenas técnicas, los IDs
históricos y los registros de temporización. Chromium genera ambos
orígenes y dos avisos de nombre coincidente en Core y coteja el
diagnóstico original con el texto y las capturas de Actividad reciente.

El primer candidato `d4c64e9` registró un tiempo de arranque agotado
antes de abrir Chromium en el PR. En el push, Core rechazó el primer
aviso de prueba con HTTP 400 porque el fixture omitía el campo
obligatorio `rgb_color`. La preparación del recorrido se corrigió
sin cambiar la traducción ni retirar aserciones.
[Chromium push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48885365535/job/150337612781) ·
[Chromium PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48885382466/job/150337671898).
