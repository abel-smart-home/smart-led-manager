# Hoja de ruta

La hoja de ruta mantiene todo el alcance aprobado para `0.1.0`; distribuirlo en incrementos no lo elimina. Una casilla solo se marca cuando existe implementación y evidencia de prueba.

## `0.1.0-alpha.1` — base utilizable

- [x] Motor puro: prioridades, desempates, actualización enmascarada, vencimiento y cancelación por destino.
- [x] Adaptador RGB según capacidades, deduplicación y rate limit por entidad.
- [x] Config flow para luces autorizadas y options flow para reglas de estado/numéricas.
- [x] Acciones de activación, cancelación, notificación, escena y control manual explícito.
- [x] Persistencia versionada de solicitudes persistentes y recuperación.
- [x] Animaciones iniciales fija, parpadeo y pulsación con cancelación.
- [x] Diagnóstico, sensor de motor e historial acotado.
- [x] Recuperación acotada tras indisponibilidad o fallo de envío con estado
  ZHA obsoleto, con espera progresiva, invalidación de caché y cancelación de
  intención obsoleta.
- [x] Traducciones inglés/español, documentación, CI y validadores Marketplace.
- [x] Pruebas automatizadas del criterio de aceptación de alpha.1.
- [ ] Ejecución física documentada por el propietario en HAOS con GLEDOPTO/ZHA.

## `0.1.0-alpha.2` — zonas y modos persistentes

- [x] Zonas no superpuestas sobre la lista explícita de luces administradas.
- [x] Catálogo gráfico de modos con prioridad, estilo y animación inicial.
- [x] Selección exclusiva y reemplazo atómico por zona, sin estado intermedio.
- [x] Persistencia y reconciliación de selección contra definiciones vigentes.
- [x] Un `select` por zona e interruptores opcionales por modo.
- [x] Acciones de activar, desactivar y establecer modo de zona.
- [x] Compatibilidad de carga con entradas y Store de alpha.1 sin migración de
  esquema.
- [x] Pruebas automatizadas de los casos M-01 a M-20 aplicables al software.
- [ ] Validación consolidada **parcial en hardware físico**. M-10 y M-15
  quedaron aprobados en su alcance de laboratorio durante D.4.1. M-17
  está acreditado en las variantes individuales ejecutadas en D.4.2.
  Las variantes sin evidencia siguen abiertas. M-06 requiere dos
  controladores Zigbee reales en D.4.3.
  [Inventario por origen de evidencia](haos-test-plan.md#comprobaciones-para-d4).

## `0.1.0-alpha.3` — destinos y disparadores completos

### Bloque A — dispositivos por zona

- [x] Un dispositivo virtual por zona bajo una sola integración, entrada y
  motor, con asociación opcional a un área y migración que conserva
  `unique_id`, `entity_id` y nombres personalizados.
- [x] Ciclo de vida selectivo del Entity Registry: elimina definiciones
  permanentes de la entrada correcta, conserva switches sólo ocultos y no
  ejecuta limpieza durante la descarga.
- [x] Nombres naturales mediante nombre de dispositivo y `has_entity_name`, sin
  aliases ni dependencias de servicios de voz.
- [x] Validación del propietario 8/8 en HAOS VirtualBox (A-01 a A-08) con
  `fa9ecd650485e27ee1f1f22654972a1c47379c17`, reportada el 23 de noviembre de
  2026. La repetición física Raspberry Pi/ZHA/GLEDOPTO y los nombres mediante
  Alexa/Matter siguen pendientes.

### Bloque B — administración de reglas

- [x] Alta, edición con `id` estable, duplicación con `id` nuevo y copia
  deshabilitada, activación/desactivación y eliminación de reglas.
- [x] Editor numérico multipaso con valor, unidad disponible, selector RGB,
  alta/baja, ordenamiento y validación mediante controles nativos.
- [x] Reconciliación por recarga: tareas/listeners antiguos cancelados y
  esperados, destinos reemplazados y reglas deshabilitadas/eliminadas sin
  intención tardía.
- [x] Compatibilidad de reglas alpha.1/alpha.2 sin migración de esquema y
  rechazo completo de cualquier catálogo con destinos no autorizados.
- [x] Validación manual del Bloque B reportada por el propietario: B-01 a B-10,
  10/10 en HAOS VirtualBox con `f8b9fc9`, el 23 de noviembre de 2026. No se
  atribuyen logs ni métricas no entregados.
- [ ] Repetición separada del Bloque B con Raspberry Pi/ZHA/GLEDOPTO.

### Bloque B.1 — editor gráfico especializado

- [x] Panel local de administrador mediante mecanismos oficiales de Home
  Assistant 2026.11, WebSocket autenticado y recursos incluidos sin compilación
  para el usuario.
- [x] Borrador visual de puntos, posiciones numéricas no uniformes, modos por
  interpolación/rangos y simulación exacta delegada a `core/color.py`.
- [x] Guardado mínimo con validación Python, destinos autorizados, conservación
  de `id`/campos y rechazo explícito de concurrencia obsoleta.
- [x] Editor nativo del Bloque B conservado como alternativa.
- [x] Centro de administración inicial, enlace desde Options Flow y visibilidad
  lateral persistente sin duplicar ruta ni backend.
- [x] Estabilidad del formulario ante actualizaciones globales, simulaciones
  concurrentes, valor vacío y ConfigEntry descargada.
- [x] B1-01 a B1-10 reportadas por el propietario como aprobadas, 10/10, en
  HAOS VirtualBox sobre `6ad79e0c3c388f714f08c727ba17f315807310a4`.
  Se conserva el incidente inicial `MappingProxyType`, la corrección manual en
  `9ba3b0c` y el endurecimiento posterior. A/B/B.1 suman 28/28 reportadas.
- [ ] Repetición física B1-05, B1-06, B1-07 y B1-10 en
  Raspberry Pi/ZHA/GLEDOPTO.

El Bloque B.1 cerró la superficie especializada. No absorbe el dashboard
operativo; el Bloque C amplía el mismo panel sin crear otro.

### Bloque C — reglas avanzadas

- [x] Áreas, etiquetas, grupos transparentes, zonas y “todas las
  administradas”, con expansión segura, acíclica y deduplicada.
- [x] Condiciones AND/OR/NOT, horarios locales, días y permanencia mínima.
- [x] Histéresis numérica y activación por encima/debajo/dentro/fuera,
  separadas del color fijo, interpolado o por rangos.
- [x] Triggers oficiales de Home Assistant para estado, bus, `event`,
  `input_button` y device triggers compatibles, con solicitud temporal única.
- [x] Panel unificado de reglas y backend compartido con Options Flow.
- [ ] C-01 a C-20 en HAOS VirtualBox y pruebas Zigbee señaladas por separado.

### Bloque C.1 — correcciones del panel y destinos

- [x] Mantener la ruta y el contexto de edición durante el guardado.
- [x] Selectores de origen, destinos, tiempo y disparadores, y constructor
  de condiciones. Usar el contrato común de reglas en los dos editores.
- [x] Volver a comprobar luces autorizadas, membresía de grupos y plazo de
  eventos antes de despachar. Reconstruir suscripciones al cambiar un grupo.
- [ ] Ejecutar el [recorrido de laboratorio](haos-block-c-walkthrough.md)
  con C.1 y repetir las variantes Zigbee indicadas en el plan.

### Bloque C.2 — administración y plantillas guiadas

El propietario aprobó adelantar a alpha.3 los módulos gráficos de beta.1
necesarios para el [prototipo v1.0](design/README.md). El objetivo es que las
tiras se puedan configurar y usar desde el centro de administración de Home
Assistant. Las etapas son internas a `0.1.0-alpha.3` y comparten una rama.

| Etapa | Alcance aprobado |
| --- | --- |
| C.2.0 | Consolidación documental y de Git. [Base y respaldo](design/consolidacion-c2.md). |
| C.2.1 | Estabilidad, guardado confirmado, recarga, concurrencia y borradores. P-01–P-06 aprobadas por el propietario en VirtualBox con `cf2f371353dc6321baaef67c0ca8858e6d564110`. [Resultado](haos-test-plan.md#resultado-de-c21-en-virtualbox). |
| C.2.2 | Centro de cinco secciones, luces administradas, zonas y modos. 10/10 pruebas funcionales aprobadas en HAOS. El propietario cerró la observación sobre el tamaño del inicio con la revisión C.2.3. [Registro](haos-test-plan.md#resultado-de-c22-en-virtualbox). |
| C.2.3 | Inicio compacto y plantillas de temperatura, humedad, energía, seguridad y presencia. R-01–R-12 y recorrido visual aprobados por el propietario en Core 2026.11.3. [Registro](haos-test-plan.md#resultado-de-c23-en-virtualbox). |
| C.2.4 | Catálogo de avisos por ID, horarios sin sensor y reglas por condiciones. El propietario aprobó 8/8 casos, la revisión visual y 2/2 comprobaciones reales adicionales. [Registro](haos-test-plan.md#resultado-de-c24-en-virtualbox). |
| C.2.5 | Configuración general y del motor, recuperación informativa, diagnóstico y acceso a Options Flow. El propietario aprobó 7/7 casos y la revisión visual en VirtualBox. [Registro](haos-test-plan.md#resultado-de-c25-en-virtualbox). |
| C.2.6 | Estabilización integral y corrección de caché. El propietario aprobó 29/29 casos y 6/6 comprobaciones de actualización con `9aead44`, y los seis casos UX y la revisión visual con `20912ce`. Se corrige la observación de Kitchen Window y se amplía la cobertura de estados. [Registro](haos-test-plan.md#validación-de-los-ajustes-finales-de-c26-en-virtualbox) · [Guía de selectores y ZIP](haos-c26-state-checks.md). |

En C.2.6 y D.1, la recarga al guardar o eliminar una definición finalizaba
los avisos temporales activos. D.2 incorpora el traspaso aprobado para
recargas compatibles. El selector nativo requiere recargar la página
del editor para ver las novedades del catálogo.
[Contrato y limitación](design/backend-mapping.md#selector-nativo-de-avisos).

El propietario cerró C.2.6 en HAOS VirtualBox. Las repeticiones físicas Zigbee
y las variantes de Alexa/Matter Hub tienen su registro en el
[plan HAOS](haos-test-plan.md).
Las animaciones multicolor avanzadas, secuencias personalizadas e iluminación
adaptativa permanecen en beta.1.

### Bloque D

- **D.1 cerrado funcional y visualmente en HAOS VirtualBox.** El
  propietario aprobó 9 de los 10 casos principales y las dos
  comprobaciones complementarias de D1-04. D1-05 fue no reproducible
  en VirtualBox y conserva su aprobación por inyección automatizada.
  La comprobación física de D1-05 quedó acreditada en D42-11.
  [Resultados de D.1](haos-test-plan.md#recuperación-d1-en-haos-virtualbox).
- **D.2 cerrado funcional y visualmente en HAOS VirtualBox.** El
  propietario aprobó los diez casos principales y la comprobación
  complementaria D2-05-A el 2 de diciembre de 2026, sin observaciones.
  Los avisos y las reglas de evento admiten pausa y reanudación por luz
  con caducidad absoluta. El tiempo real sigue siendo el valor
  predeterminado. El traspaso en memoria se limita a recargas de
  configuración compatibles.
  [Resultados](haos-test-plan.md#resultados-del-propietario-en-d2) ·
  [Procedimiento D2-05-A](haos-d2-checks.md#d2-05-a-con-dos-luces-demo).
- **D.3 cerrado funcional y visualmente en HAOS VirtualBox.** El propietario
  aprobó los nueve casos de laboratorio el 3 de diciembre de 2026 con Core
  2026.11.3. Los scripts y automatizaciones de Home Assistant eligen
  los modos por nombre y zona, incluso sin interruptor. El interruptor
  persistente es opcional y admite nombre y aliases, conservando los IDs.
  En su instalación, el propietario usa scripts independientes de HAOS
  llamados «a dormir», «modo pasion» y «luz ambiente». Matter Hub los expone
  y Alexa los reconoce como interruptores nativos. Al decir «Alexa» seguido
  del nombre, Alexa envía el encendido, Home Assistant ejecuta la secuencia
  y el interruptor vuelve automáticamente a apagado al finalizar. El
  propietario confirmó que este comportamiento funciona en su instalación.
  El diseño aprobado usa esa secuencia nativa. Los interruptores
  momentáneos propios y la ejecución inversa de scripts desde Smart LED
  Manager quedan fuera de D.3. [Contrato](design/d3-reference/README.md) ·
  [Resultados en HAOS](haos-test-plan.md#resultados-del-propietario-en-d3).
- **D.3.1 cerrado funcional y visualmente en HAOS VirtualBox.** El
  propietario aprobó los nueve casos principales de laboratorio y las 13
  comprobaciones del formulario el 4 de diciembre de 2026, con Core
  2026.11.3 y luces Demo. Las tres variantes de D31-05-A quedan aprobadas
  como parte de esa comprobación. La causa exacta del bloqueo original
  queda sin atribuir. [Cierre de D.3.1](haos-test-plan.md#resultados-definitivos-del-propietario-en-d31) ·
  [Guía y reversión compatible](haos-d31-checks.md).
- **D.4, plan aprobado el 4 de diciembre de 2026.** El propietario
  cerró D.4.1 y autorizó la ejecución individual de D.4.2. D.4.3 a
  D.4.6 conservan su autorización de inicio independiente.

| Etapa | Alcance aprobado |
| --- | --- |
| D.4.1 | Cerrada el 6 de diciembre de 2026. El propietario aprobó los diez casos y la validación visual en HAOS VirtualBox con Core 2026.12.0. Incluye M-10, M-15 y recuperación de almacenamiento en su alcance de laboratorio. [Auditoría](d41-audit.md) · [Resultados D41-01 a D41-10](haos-test-plan.md#cierre-definitivo-del-propietario-en-d41). |
| D.4.2 | Cerrada y aprobada definitivamente por el propietario. Doce casos sobre `ea39287`, once aprobados físicamente y D42-11 parcial. D1-05 acreditado y `unavailable` natural no reproducido. Cero fallos y cero defectos nuevos confirmados. El propietario confirmó las siete comprobaciones de restauración. [Resultados](haos-d42-owner-results.md) · [Variantes pendientes](haos-test-plan.md#propuesta-para-variantes-físicas-pendientes). |
| D.4.3 | **Aplazada por disponibilidad de hardware. No iniciada.** M-06 e independencia, arbitraje, destinos superpuestos, grupos, cambios de membresía, avisos simultáneos, recuperación, animaciones y limitación por luz con dos controladores Zigbee. [Plan de reanudación](haos-test-plan.md#reanudación-de-d43). |
| D.4.4 | **Cerrada y aprobada definitivamente por Abel.** Diez casos físicos, 69 de 69 comprobaciones y 10 de 10 confirmaciones de restauración con Matter Hub 2.1.0 y Alexa sobre `ea39287`. [Resultados](haos-d44-owner-results.md). |
| D.4.4.1 | **Cerrada y aprobada por Abel.** A y B conservan sus cierres, con 56/56 comprobaciones de B en sus cinco candidatos. C acredita 25/25 casos y 78/78 variantes en sus respectivos SHA. VF-01 a VF-10 aprobaron sobre `2a530a0` y cerraron OBS-D441-C-01. F1–F4 conservan su aprobación en `dab1c5e`. [Cierre definitivo](design/d441-usability/c-evidence/c3/aprobacion-propietario.md) · [Matriz de C](design/d441-usability/c-evidence/acceptance-matrix.md). |
| D.4.5 | **Cerrada por Abel.** Inicio 15/12/2026 a las 14:20 y seguimiento 21/12 a las 13:33 (America/Tijuana), 143 h 13 min sobre `2a530a0`. Inventario sin cambios, uso habitual, configuración conservada y restauración confirmados. Hitos sin registro específico permanecen no documentados. [Registro](haos-d45-resultados-plantilla.md). |
| D.4.5-R.1 | **Cerrada y aprobada por Abel.** VF-MR-01 a VF-MR-04, 4/4 sobre `ff5408c`. Preferencia opcional para liberar control manual detectado al activar un modo, observación de usabilidad resuelta. [Comprobaciones](haos-d45-mr-checks.md). |
| D.4.6 | **Consolidación documental y publicación preliminar autorizadas.** Componente aprobado congelado, distribución por repositorio personalizado y validación final focalizada de Marketplace. [Consolidación](haos-d46-consolidacion.md). |

C.2-R.2 corrige las confirmaciones del editor. D441-21/L03 conserva el fallo
histórico sobre `dab1c5e` y el resultado acreditado en `e18bdc1`. R.3 completó
las nueve variantes de laboratorio restantes. C.3 se limita al editor de modos
y mantiene `brightness: null`, la precisión raw y las confirmaciones de R.2.
[R.2](design/d441-usability/c-evidence/r2/Informe-auditoria.md) ·
[R.3](design/d441-usability/c-evidence/r3/README.md) ·
[Validación del propietario](design/d441-usability/c-evidence/c3/instalacion-y-validacion.md).

[Inventario consolidado por etapa](haos-test-plan.md#comprobaciones-para-d4).

### Mantenimiento posterior a alpha.3

El trabajo activo se limita al entorno de desarrollo, CI y documentación.
Core 2026.12.3 se incorpora a las pruebas automatizadas junto a las variantes
2026.11. Beta.1 permanece aplazada.
[Registro de mantenimiento y pendientes](mantenimiento-alpha3.md).

## `0.1.0` — primera versión estable

`0.1.0` promueve el alcance funcional de alpha.3 dentro de los entornos
acreditados. La [publicación](release.md) conserva las configuraciones y las
entidades de alpha.3. Los pendientes históricos continúan en el
[registro D.4.6](haos-d46-consolidacion.md).

## Después de `0.1.0`

Las siguientes mejoras quedan sin fecha ni versión asignadas.
Los planes anteriores de beta.1 y rc.1 sirven como referencia histórica.

### Módulos funcionales

- Ampliaciones de escenas y ambientes que excedan los modos representados en el prototipo v1.0.
- Alternancia multicolor, respiración, transiciones graduales y secuencias personalizadas accesibles.
- Entidades virtuales necesarias para control manual, dashboard y exposición opcional a Matter Hub/Alexa.
- Detección conservadora de cambios directos mediante `Context`, tolerancias y ventana anti-eco; políticas temporal/permanente/retorno automático.
- Iluminación adaptativa local sin dependencia obligatoria de otra integración.
- Rate limit global y estrategia explícita para grupos Zigbee/multicast.

### Estabilización y compatibilidad futuras

- Migraciones reales desde todas las pre-releases.
- Pruebas de carga, carreras, reinicio, descarga, actualización y datos corruptos.
- Matriz de versiones de Home Assistant compatible y mínimo revisado según API/pruebas.
- Plan HAOS ejecutado en varias tiras, habitaciones y desconexiones Zigbee.
- Revisión de accesibilidad, traducciones, seguridad, privacidad y documentación.
- Hassfest, HACS/Marketplace Action, Ruff, pytest y cobertura en verde.

- Dashboard operativo general sólo si las superficies nativas dejan necesidades
  adicionales justificadas. El editor especializado B.1 conserva su alcance.

### Tiras direccionables

| Estado | Alcance |
| --- | --- |
| Disponible en 0.1.0 | Arbitraje por entidad `light` autorizada y proyección de intenciones RGB sobre sus capacidades en Home Assistant. La instalación física aprobada en D.4.2 usó una tira RGB controlada por ZHA. |
| Previsto en la arquitectura | Un controlador futuro podrá traducir intenciones a destinos direccionables sin introducir protocolos ni píxeles en el motor de prioridades. Una entidad `light` expuesta por otra integración sigue el contrato genérico de Home Assistant. |
| Desarrollo futuro | Controladores específicos para WLED y ESPHome Addressable Light, tiras WS2812B, WS2815, SK6812 y otros dispositivos compatibles. Segmentos, píxeles individuales, efectos y señales simultáneas por segmento. Estas funciones aún no están implementadas. |
| Pruebas físicas | Aplazadas por el propietario. Quedan pendientes las pruebas con el hardware, controladores y destinos direccionables previstos. |

[Arquitectura](architecture.md) · [Requisitos](requirements.md).
