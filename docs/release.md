# Proceso de release

Este documento describe el camino; no autoriza ninguna acción. Fusionar a
`main`, crear una etiqueta, publicar una release o enviar el catálogo de
Marketplace requiere aprobación explícita del propietario.

## Primera versión estable 0.1.0

La base autorizada es el commit de mantenimiento
`25495e1a479ada7272fe883c526533e778340c3b`. La promoción conserva el
alcance funcional probado en alpha.3. Las declaraciones del manifest,
la constante y el proyecto Python coinciden en `0.1.0`.

1. Validar localmente la consistencia de versiones y revisar el diff del
   componente. Publicar el commit por avance rápido en `main` según la
   autorización específica de esta release.
2. Confirmar la CI del SHA definitivo en Core 2026.11.0, 2026.11.2,
   2026.11.3 y 2026.12.3. Comparar conteos y las dos métricas de cobertura
   con la [base de mantenimiento](mantenimiento-alpha3.md). Conservar los
   resultados de Chromium, `browser_update`, Hassfest, HACS y `pip check`.
3. Crear el tag anotado `0.1.0` sobre ese SHA. Preservar los tags
   `0.1.0-alpha.3` y `archive/ci-r1-ci-r2-2026-12`.
4. Generar el ZIP de instalación manual y comparar el SHA-256 de cada
   archivo del ZIP con los blobs del tag. Guardar la huella del ZIP en
   `SHA256SUMS.txt`.
5. Publicar **Smart LED Manager 0.1.0** como release estable Latest con
   sus notas y archivos. La pre-release alpha.3 conserva sus propios assets.
6. Verificar el repositorio personalizado y registrar la prueba de
   actualización en [Marketplace](marketplace-validacion.md).

Genera el ZIP desde el commit aprobado. El directorio de destino debe
estar fuera de la carpeta del componente.

```bash
git archive --format=zip --output=smart-led-manager-0.1.0.zip 0.1.0 custom_components/smart_led_manager
sha256sum smart-led-manager-0.1.0.zip > SHA256SUMS.txt
```

Marketplace usa el árbol del tag con `hacs.json`. El ZIP adjunto se
ofrece para instalación manual.

## Registro histórico de la publicación alpha.3 (D.4.6)

El propietario autorizó la fusión y publicación preliminar tras las
puertas de publicación. El candidato aprobado es `ff5408c`, árbol del
componente `958576722f12d94a2c0ebe91849cb991b1061e8d`. Comprueba la
identidad de los 48 archivos antes y después de fusionar.

1. Revisar los checks ordinarios del PR y la rama documental. Presentar al
   propietario cualquier check requerido que permanezca fallido.
2. Actualizar el PR #3, retirarlo de borrador y fusionar conservando los
   commits históricos y las ramas usadas para evidencias.
3. Confirmar `main`, el árbol del componente y la ausencia de conflicto
   de tag/release. Crear el tag exacto `0.1.0-alpha.3` y su GitHub
   pre-release, con notas y ZIP manual verificado contra Git y SHA-256.
4. Comprobar el enlace My Home Assistant, el contenido del tag y la
   [instalación focalizada por repositorio personalizado](marketplace-validacion.md).

[Matriz de consolidación y pendientes](haos-d46-consolidacion.md). Los
registros siguientes conservan las puertas y decisiones de las etapas
anteriores.

## Identidad de `0.1.0-alpha.3`

| Lugar | Valor |
|---|---|
| `manifest.json` y changelog | `0.1.0-alpha.3` |
| `pyproject.toml` (PEP 440) | `0.1.0a3` |
| Nombre de archivo opcional | `smart-led-manager-0.1.0-alpha.3.zip` |
| Release | Pre-release, nunca estable |

La etiqueta final debe usar la convención aprobada y comprobarse con HACS
Action/Marketplace. No crees una etiqueta aislada: Marketplace consume una
release de GitHub cuyo contenido corresponde al mismo commit y versión.

## Puertas históricas de alpha.3

- [x] La rama alpha.3 parte del SHA alpha.2 verificado
      `a14d9afb465c698c0354d18892ecac3537d5f6b4`, no de `main`.
- [x] El Bloque B parte del HEAD aprobado del Bloque A
      `fa9ecd650485e27ee1f1f22654972a1c47379c17` y conserva sus cambios.
- [x] El Bloque B.1 parte exactamente del HEAD del Bloque B
      `f8b9fc9ec8dc0a31378bb50595d605a2c88a48fe`; el conjunto funcional del panel,
      la compatibilidad con runtime sin frontend, la cobertura frontend y el
      rechazo de campos numéricos vacíos quedan en
      `1d8926bcf8307a480d585174cfb7eb8550fb816a`.
- [x] El Bloque C parte del HEAD B.1
      `6ad79e0c3c388f714f08c727ba17f315807310a4`; la implementación inicial es
      `6ea6eca`, el endurecimiento de ciclo de vida `88862a5`, el seguimiento de
      grupos anidados `6a74106`, el ajuste de pruebas `8903be0` y el SHA
      funcional final, que conserva restauración, barra y gráfica B.1, es
      [`2b9c4dd453c71faf19b5a27d1346d9ef127f49d4`](https://github.com/abel-smart-home/smart-led-manager/commit/2b9c4dd453c71faf19b5a27d1346d9ef127f49d4).
      No cambia la versión, ConfigEntry ni Store.
- [x] `ruff format --check .` y `ruff check .` pasan localmente.
- [x] `pytest --cov` y la matriz Linux de Home Assistant `2026.11.0`/`2026.11.2`
      pasan para B.1: 157 pruebas y cobertura de ramas `87.21 %` en ambas
      variantes; el job frontend aprueba 6 pruebas Node.
- [x] El SHA funcional C `2b9c4dd` aprueba Ruff y 185 pruebas Python con
      cobertura de ramas `80.72 %` tanto en Home Assistant `2026.11.0` como en
      `2026.11.2`; el job frontend aprueba 6/6 pruebas Node.
- [x] Hassfest y HACS/Marketplace Action pasan sin exclusiones engañosas.
- [x] Manifest, Python, changelog y notas coinciden para alpha.3.
- [x] Traducciones `en`, `es` y `es-419` cubren flujos, entidades, acciones y
      excepciones, incluido el administrador y editor de reglas.
- [x] Instalación, actualización, recarga, descarga y recuperación se prueban.
      La eliminación completa de la entrada y la ausencia de archivos
      `smart_led_manager.*` se comprobaron en laboratorio HAOS; la evidencia
      física Raspberry/Zigbee se conserva separada.
- [x] El propietario aprobó 8/8 pruebas del Bloque A en HAOS VirtualBox con
      `fa9ecd650485e27ee1f1f22654972a1c47379c17`, reportadas el 23 de noviembre
      de 2026. No se atribuyen logs o métricas no entregados.
- [x] El propietario reportó B-01 a B-10, 10/10 en HAOS VirtualBox con
      `f8b9fc9`, el 23 de noviembre de 2026; no se atribuyen evidencias no
      entregadas.
- [x] El propietario reportó B1-01 a B1-10 aprobadas, 10/10, en HAOS VirtualBox
      con `6ad79e0c3c388f714f08c727ba17f315807310a4`. Se conserva el primer fallo
      `MappingProxyType`, su corrección manual en `9ba3b0c` y el endurecimiento
      posterior. A/B/B.1 suman 28/28 reportadas; no son resultados de Codex ni
      de CI.
- [ ] Se repiten B-02, B-04, B-07, B-08, B1-05, B1-06, B1-07 y B1-10 sobre el
      hardware físico señalado en el plan, además de los pendientes heredados.
- [ ] El propietario ejecuta C-01 a C-20. Ningún caso C se considera aprobado
      por compilación, pytest, CI, HAOS anterior o presencia del formulario.
- [x] El propietario confirmó con `8e21b28` que la entrada reclasificada aparece
      en **Integraciones** y que el perfil `es-419` muestra el Options Flow en
      español. No se atribuye una prueba independiente al perfil `es`.
- [x] Los interruptores de Cine/Lectura funcionaron mediante Matter Hub `2.0.60`
      y Alexa en el entorno registrado; esta evidencia no implica integración
      directa ni compatibilidad general con otros puentes o asistentes.
- [ ] Se revisan licencia, `THIRD_PARTY_NOTICES.md`, seguridad y privacidad.
- [ ] El propietario aprueba explícitamente la fusión y publicación.

Una comprobación que no pueda ejecutarse se registra como pendiente con su
motivo; no se sustituye por una afirmación de éxito.

El pytest completo no se marca como aprobado en Windows: la dependencia
`pytest-homeassistant` importa `fcntl`, disponible sólo en POSIX. Ruff, la
compilación sintáctica y las seis pruebas Node del modelo/panel sí se ejecutaron
localmente; la evidencia Python completa corresponde a la matriz Linux indicada
arriba. C.1 añade una prueba de navegador Chromium opcional en
`tests/frontend/browser-smoke.mjs`. Las pruebas de Node y de navegador con
backend simulado cubren el componente. El recorrido integrado de HAOS,
temas, teclado y táctil sigue en C-01 a C-20.

Para repetir la prueba, ejecuta `node tests/frontend/browser-smoke.mjs <ruta-al-navegador>`
desde el repositorio con Node 24 y una instalación de Edge o Chromium.

## Base física heredada de alpha.1

No se conoce un defecto bloqueante en los recorridos automatizados y físicos
ejecutados. R-01, R-02 y sus antecedentes de recuperación Zigbee quedaron
corregidos y repetidos satisfactoriamente; las advertencias controladas por
dispositivo sin respuesta siguen siendo normales y deben permanecer visibles.

Esos resultados protegen la base que alpha.2 debe conservar, pero no prueban
zonas, modos, selectores ni interruptores. Alpha.2 sólo puede llamarse
**candidata experimental para validación** después de sus comprobaciones
automatizadas; no está validada como versión regular ni autoriza Marketplace.
F-08 de alpha.1 sigue aprobada para `unknown` y `unavailable`; no debe volver a
marcarse pendiente.

Alpha.2 conserva validación física parcial reportada con `8e21b28`: prioridades,
reinicio de Core, recuperación Zigbee, selector/interruptores y exposición
Matter/Alexa funcionaron en Raspberry Pi/ZHA/GLEDOPTO. Las pruebas posteriores
de laboratorio HAOS cerraron M-16, los estados diagnósticos de M-18, la
recuperación semántica de M-19 y la actualización/reversión de M-20. M-06 sólo
se simuló con dos luces Demo y continúa pendiente con dos controladores Zigbee
reales. M-10, M-15 y M-17 permanecen parciales; la entidad residual de M-10 y
la corrupción sintáctica total no probada deben seguir visibles.

La publicación continúa bloqueada administrativamente hasta que el propietario
la autorice de forma explícita; este documento no concede esa autorización.

## Preparación del pull request

1. Actualiza desde el remoto sin reemplazar código más reciente.
2. Trabaja en una rama y ejecuta las puertas locales.
3. Abre un PR con resumen, riesgos, pruebas ejecutadas y pendientes.
4. Espera CI y corrige la causa de cualquier fallo.
5. Solicita revisión del propietario. No combines la aprobación técnica con la
   autorización de release.

## Publicación, sólo tras autorización

1. Fusionar el commit aprobado en `main`.
2. Verificar de nuevo el SHA y la versión en `main`.
3. Crear la etiqueta aprobada sobre ese SHA.
4. Crear una **pre-release** de GitHub con el changelog, requisitos, forma de
   actualización, limitaciones y registro de pruebas.
5. Verificar la instalación del artefacto publicado en una instancia limpia.
6. Sólo con una autorización adicional cuando corresponda, presentar el
   repositorio al catálogo de Marketplace con enlaces a hassfest y HACS Action
   exitosos.

## Reversión

Si la instalación publicada falla, marca el problema de forma visible, detén
la promoción y prepara un nuevo parche; no muevas ni reutilices silenciosamente
una etiqueta existente. Indica cómo volver a la versión anterior y qué datos de
Store/config entry requieren atención.

### Actualización manual segura desde alpha.2

1. Crea una copia de seguridad de Home Assistant y conserva una copia de la
   carpeta alpha.2.
2. Descarga o recarga Smart LED Manager para detener animaciones y tareas.
3. Sustituye únicamente `custom_components/smart_led_manager/` por el contenido
   alpha.3 del commit candidato y reinicia Core; no elimines la entrada.
4. Comprueba que luces, reglas, zonas, modos, selección, `entity_id` y nombres
   personalizados siguen presentes.
5. Abre **Configurar > Reglas inteligentes**, edita una regla sin cambiar su
   identidad y revisa el editor visual de puntos. Las copias empiezan
   deshabilitadas; no las actives hasta comprobar destinos y prioridad.
6. Con una cuenta administradora abre **Configurar > Centro de administración**
   y usa su enlace, la barra lateral o `/smart-led-manager-editor`. Decide si
   deseas mantener visible el acceso lateral. Simula antes de guardar y
   verifica que no se envíen órdenes físicas durante el borrador.
7. Asigna áreas desde **Configurar > Zonas** si lo deseas; no edites `.storage`
   ni registros internos.
8. Ejecuta primero B1-01 a B1-10 en VirtualBox y después el plan físico.

Alpha.3 migra el ConfigEntry de `1.1` a `1.2`, pero no cambia el Store. Volver
a alpha.2 requiere restaurar la copia de seguridad completa: una versión
anterior no está obligada a aceptar un `minor_version` futuro. Conserva la
copia hasta verificar las entidades, sus dispositivos y la recuperación.

Volver del Bloque B al código del Bloque A sin restaurar datos puede activar
copias o reglas que estaban deshabilitadas, porque el código anterior no conoce
`enabled`. La reversión segura es restaurar la copia de seguridad completa. Si
no existe, elimina antes todas las copias y reglas deshabilitadas desde Bloque B
y documenta una revisión manual; no se recomienda sustituir sólo el código.

Volver de B.1 al commit del Bloque B sí conserva el esquema y el formato de
puntos: detén Core, restaura la carpeta completa de `f8b9fc9` y reinicia. El
panel lateral desaparecerá y las reglas guardadas seguirán disponibles en el
editor nativo. Restaura la copia de seguridad si el objetivo es deshacer
también los cambios de puntos, porque sustituir código no revierte opciones.

### Actualización y reversión del Bloque C

1. Crea una copia completa y conserva la carpeta B.1.
2. Detén Core y sustituye la carpeta completa de la integración por la rama C;
   no elimines la entrada ni modifiques `.storage`.
3. Inicia Core y verifica primero luces autorizadas, zonas, modos, entidades y
   reglas heredadas. Después abre el catálogo unificado con un administrador.
4. Previsualiza destinos y simulaciones antes de guardar. Ejecuta C-01 a C-20
   en la instancia aislada y separa los casos que exigen Zigbee real.

El esquema de entrada y Store no aumenta, pero B.1 desconoce reglas de evento y
campos avanzados. Para revertir, deshabilita o elimina desde C las reglas que los
usen, detén Core y restaura la copia completa. Volver sólo al código B.1 no
deshace opciones y puede ignorar definiciones C; no se declara compatible como
reversión general sin esa limpieza o restauración.

Durante la etapa C se reservaron para el Bloque D la política configurable
de reintentos y verificación de estados, la pausa/reanudación temporal y
los aliases de voz.

### Validación de C.1

El SHA funcional es
[`85770cec7143c775dcc2a69853df2a9b0523b07c`](https://github.com/abel-smart-home/smart-led-manager/commit/85770cec7143c775dcc2a69853df2a9b0523b07c).
CI aprobó 228 pruebas por variante
en Home Assistant `2026.11.0` y `2026.11.2`, con cobertura global de
`85.13 %` y medición de ramas habilitada. `core/conditions.py` alcanzó
`95 %` y `modules/rules.py` alcanzó `82 %`. También aprobaron Ruff,
Hassfest, HACS/Marketplace y 9 pruebas Node. La prueba de navegador en Edge
con backend simulado pasó sobre ese SHA. C-01 a C-20 siguen pendientes.

Aplica los mismos pasos de actualización del Bloque C al pasar de
`1b3499c` a C.1. El cambio de formularios conserva la representación
persistente. El [recorrido detallado](haos-block-c-walkthrough.md) indica
cómo comprobar el catálogo, el estado de recarga y los destinos.

Durante el guardado, C.1 conserva la ruta en la recarga iniciada por su
listener de opciones. Una descarga directa de Core retira la ruta y
el siguiente arranque de la entrada la registra de nuevo. El callback
de descarga de Core no indica si Core volverá a cargar la misma entrada.

La [API de paneles personalizados](https://contributors.home-assistant.io/frontend/custom-ui/panel/)
entrega el objeto `hass` al componente. Las [interfaces de selectores](https://www.home-assistant.io/docs/blueprint/selectors/)
se ofrecen al Options Flow. El componente web local usa controles propios
y los catálogos de Home Assistant para funcionar desde una carga inicial
de la ruta. Los disparadores de dispositivo dependen de lo que publique
cada integración. Un formato avanzado sin controles equivalentes se conserva
en los datos de la regla.

### Cierre de D.1

El propietario completó la validación de D.1 en HAOS VirtualBox con Core
`2026.11.3` el 30 de noviembre de 2026, sobre el SHA
`2735c9765c7c2629b8fcabb5f201b087b52b25d8`. Aprobó 9 de los 10 casos
principales, las dos comprobaciones complementarias de D1-04 y la revisión
visual. D1-05 fue no reproducible en VirtualBox. Conserva la aprobación
automatizada y se verificará en hardware en D.4. M-06 sigue pendiente
con dos controladores Zigbee reales. M-10, M-15 y M-17 conservan su
estado parcial, junto con los pendientes históricos de Zigbee, ZHA,
Alexa y Matter Hub. [Registro de pruebas](haos-test-plan.md#recuperación-d1-en-haos-virtualbox).

### Cierre de D.2

El propietario aprobó los diez casos principales, D2-05-A dentro de
D2-05 y la revisión visual el 2 de diciembre de 2026 en HAOS VirtualBox con
Core `2026.11.3`. El SHA funcional aprobado es
`c0fb1857a7d657bed50eec78931c3848e812bdb0`, versión `0.1.0-alpha.3`.
El cierre quedó sin fallos, pendientes ordinarios ni observaciones
funcionales o visuales. Los casos de hardware conservan su registro
y sus estados.
[Registro de pruebas](haos-test-plan.md#resultados-del-propietario-en-d2) ·
[Procedimiento complementario](haos-d2-checks.md#d2-05-a-con-dos-luces-demo).

### Cierre de D.3.1

El propietario aprobó funcional y visualmente
[`f49def6ca81fae05d1a665a49a5f3fc57580bb96`](https://github.com/abel-smart-home/smart-led-manager/commit/f49def6ca81fae05d1a665a49a5f3fc57580bb96)
el 4 de diciembre de 2026 en HAOS VirtualBox con Core 2026.11.3 y luces
Demo. Pasaron los nueve casos principales de laboratorio, las 13
comprobaciones del formulario y las variantes de D31-05-A. La sesión
terminó sin fallos ni reinicios por bloqueo.

El artefacto válido para `0.1.0-alpha.3` sigue siendo el ZIP
`Smart_LED_Manager_0.1.0-alpha.3_D.3.1_f49def6.zip`, con 47 archivos
verificados contra Git y SHA-256
`702468e1b2e9d07b3c1781114ab6876bcd686731886de9f7d65c8b5e94faea11`.
Para volver a D.3, restaura juntos el componente y la configuración
compatible. D.3 puede interpretar una definición Apagada como orden de
encendido. [Guía de instalación y reversión](haos-d31-checks.md).

El [PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3)
sigue abierto en borrador en `feat/v0.1.0-alpha.3-c2`. La aprobación
cierra D.3.1 en laboratorio y mantiene el estado de publicación previo.
D.4 requiere un plan independiente aprobado por el propietario.
[Resultados del propietario](haos-test-plan.md#resultados-definitivos-del-propietario-en-d31) ·
[Inventario para D.4](haos-test-plan.md#comprobaciones-para-d4).

### Candidato de estabilización D.4.1

El SHA funcional aprobado es
[`ea39287f7a8f508966c4c48f68470ad6b024684e`](https://github.com/abel-smart-home/smart-led-manager/commit/ea39287f7a8f508966c4c48f68470ad6b024684e),
con versión `0.1.0-alpha.3`. El ZIP
`Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip` contiene 47 archivos
verificados byte por byte contra Git. Su SHA-256 es
`016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da`.
El árbol del componente es `b08444002901c99b6df291627f42675ba8b7fa19`.
Se conserva D.3.1 como base recuperable y `51256f5` como antecedente
de la primera entrega técnica de D.4.1.
[Manifiesto del ZIP y de sus archivos](../SHA256SUMS_D41.txt).

El propietario cerró D.4.1 el 6 de diciembre de 2026 con diez casos y
validación visual aprobados en HAOS VirtualBox con Core 2026.12.0.
El PR #3 sigue abierto en borrador. La fusión, el etiquetado,
la release y el envío al catálogo conservan su autorización independiente.
[Auditoría](d41-audit.md) · [Aceptación D.4.1](haos-d41-checks.md) ·
[Guía de preparación D.4.2](haos-d42-preparation.md).

### Validación individual D.4.2

El propietario actualizó directamente desde alpha.2 y ejecutó doce
casos en Raspberry Pi 5 con Core 2026.12.0, Supervisor 2026.12.0,
HAOS 18.5, ZHA y una tira RGB. Once casos se aprobaron físicamente
y D42-11 se aprobó parcialmente. D1-05 quedó acreditado mediante
el fallo real de envío. M-17 queda cubierto en las variantes físicas
individuales ejecutadas. El propietario aprobó definitivamente la
consolidación y confirmó la restauración de la instalación. Las
variantes físicas no acreditadas conservan su estado documentado.

El candidato, el árbol del componente y el ZIP de D.4.1 siguen
vigentes para este recorrido. Las etapas D.4.3–D.4.6 mantienen su
autorización de inicio independiente.
[Resultados del propietario](haos-d42-owner-results.md) ·
[Trazabilidad física](haos-test-plan.md#trazabilidad-física-de-d42).

### Decisión de publicación tras D.4.2

Se mantiene `0.1.0-alpha.3` como candidato interno. Se aplaza la
publicación formal hasta completar o reclasificar expresamente
Matter Hub/Alexa, la estabilidad de 72 horas y la consolidación final.
D.4.3 queda aplazada por falta del segundo controlador Zigbee,
con su alcance de varios destinos registrado para retomar.

GitHub conserva `main` y la rama del PR #3 en borrador, sin etiquetas
ni releases. El manifest y el changelog identifican `0.1.0-alpha.3`,
pyproject usa `0.1.0a3` y HACS declara Core 2026.11.0 como mínimo.
La licencia es Apache-2.0, los avisos de terceros permanecen en el
repositorio y el manifest no declara dependencias de ejecución
adicionales. La revisión del contenido que se distribuya, permisos,
aviso de pre-release y artefacto final sigue formando parte de las
puertas de publicación. [Licencia](../LICENSE) ·
[Avisos de terceros](../THIRD_PARTY_NOTICES.md) ·
[Validación del catálogo](marketplace.md).

### Validación de voz D.4.4

El propietario reportó diez casos físicos aprobados en su alcance,
69 comprobaciones correctas y restauración confirmada sobre
`ea39287`, con Matter Hub 2.1.0 y Echo Show 8 de segunda generación.
Abel aprobó definitivamente D.4.4, la consolidación documental
`861a3dc` y el candidato vigente.
Los resultados precedentes de alpha.2 conservan su propio alcance.
[Resultados y limitaciones](haos-d44-owner-results.md).

El candidato, la versión y el ZIP conservan su identidad. La
publicación formal sigue aplazada. D.4.3 sigue aplazada. D.4.4.1-A
cerró la investigación en el alcance ejecutado, con once decisiones
aprobadas. Permanecen abiertas las causas de CI-01 y CI-02 y la causa
remota de CI-03. D.4.4.1-B.1 queda cerrada con 10 de 10 casos físicos
y validación visual en Core 2026.12.2. `a19c02e` es el candidato
intermedio aprobado físicamente. `a9d9b3e` queda aprobado para B.2
en HAOS VirtualBox, Core 2026.12.2, con 12 de 12 casos, dos
comprobaciones complementarias y validación visual. `ea39287`
conserva su instalador como respaldo aprobado. B.3 queda cerrada sobre
`482bd52` con 10 de 10 casos en HAOS VirtualBox, Core 2026.12.2 y
validación visual en PC. OBS-NAV-01 se aceptó temporalmente y queda en
B.5. B.4 quedó cerrada sobre `cd11efd`, con 12 de 12 casos en HAOS VirtualBox,
Core 2026.12.2, y validación visual. El propietario cerró B.5 y
OBS-NAV-01 sobre `dab1c5e` con 12 de 12 casos, validación visual,
Chrome móvil y Companion App. B queda consolidada con 56 de 56
casos en sus cinco candidatos. El 12 de diciembre de 2026 el
propietario cerró la intervención independiente de CI y aceptó
sus riesgos residuales. Autorizó C con el componente congelado
en el árbol de B.5. [Aprobación de CI](design/d441-usability/ci-evidence/owner-approval.md).
[Validación de B.3](design/d441-usability/b3-evidence/owner-results.md) ·
[Validación de B.4](design/d441-usability/b4-evidence/owner-results.md) ·
[Consolidación de B](design/d441-usability/b-closure.md).
C parte de 0 de 25 casos integrales con el mismo instalador de B.5.
La validación posterior documenta 4 de 25 casos completos y 21
parciales en sus entornos, con recorrido físico y aprobación
integral pendientes. [Evidencias de C](design/d441-usability/c-evidence/README.md).
[Validación de B.1](design/d441-usability/b1-evidence/owner-results.md) ·
[Validación de B.2](design/d441-usability/b2-evidence/owner-results.md).
D.4.5 comenzó el 15/12/2026 a las 14:20 (America/Tijuana). El seguimiento
del 21/12 a las 13:33, con 143 h 13 min de uso sobre `2a530a0`, registró
una limitación de usabilidad que motivó D.4.5-R.1. El propietario aprobó
las cuatro pruebas físicas sobre `ff5408c`, confirmó el funcionamiento
habitual y cerró ambas etapas. D.4.6 y la publicación preliminar están
autorizadas.
[Registro y validación focalizada](haos-d45-mr-checks.md).
[Diseño D.4.4.1](design/d441-usability/README.md) ·
[Cierre y contrato técnico D.4.4.1-A](design/d441-usability/research/closure.md) ·
[Seguimiento CI](design/d44-evidence/README.md#seguimiento-de-browser_update-de-la-consolidación-d44).

## Alcance posterior a `0.1.0`

Las ampliaciones de funciones y las comprobaciones físicas pendientes quedan
en la [hoja de ruta](roadmap.md). La autorización de esta release corresponde
al alcance acreditado, con las limitaciones de [D.4.6](haos-d46-consolidacion.md).
