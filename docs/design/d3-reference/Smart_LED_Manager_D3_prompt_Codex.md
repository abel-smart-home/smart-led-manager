# Smart LED Manager — Implementar exclusivamente D.3

El propietario aprobó el diseño funcional/visual revisado v1.3.1, incluyendo guía desplegable para encontrar el modo en scripts y automatizaciones. La arquitectura elegida es HAOS → Smart LED Manager, no SLM → scripts. Consulta íntegramente el contrato `Smart_LED_Manager_D3_diseno_aprobado.md`; es normativo junto con la maqueta original. No interpretar la vista ilustrativa de script como un nuevo editor que debas programar.

## Estado y preparación
- Repositorio oficial: https://github.com/abel-smart-home/smart-led-manager
- Versión `0.1.0-alpha.3`, rama `feat/v0.1.0-alpha.3-c2`, PR #3 en borrador.
- SHA funcional D.2 aprobado: `c0fb1857a7d657bed50eec78931c3848e812bdb0`.
- Cierre documental: `ff1f3d7b9440d8899ff8b53b2aef8a093b1c866b`.
- Main verificado previamente: `a04e925b9fea426464742644943fd79bb4ed9550`.
- D.2 cerrado 10/10 casos y D2-05-A; D.1 9/10 con D1-05 no reproducible en VM y pendiente físico; mantener todos los registros.

Localiza los adjuntos o extrae el ZIP a un directorio accesible. No asumas que una ruta sandbox de ChatGPT existe en el equipo Windows. Verifica `SHA256SUMS_D3.txt` y archiva copias intactas de las diez referencias bajo `docs/design/d3-reference/`, con README y procedencia. Si falta un archivo, informa de cuál y pide ruta o adjunto antes de implementar. Consulta estado remoto, AGENTS.md, roadmap, arquitectura, backend-mapping, sistema visual, documentación y pruebas. Verifica base y ausencia de cambios ajenos; no destruir trabajo local. Registrar alcance revisado y la decisión de posponer momentáneos/ejecución inversa en roadmap.

## Implementación autorizada
1. Reutilizar acciones existentes activate_mode/deactivate_mode/set_zone_mode y la infraestructura de metadatos del selector run_notice. Selectores nativos por nombre y zona, valores ID estables, sin interruptor obligatorio. Mantener compatibilidad YAML y validación backend. Probar selección/liberación por zona; no agregar API nueva sin justificación/aprobación cuando haga falta. Comprobar actualización de metadatos y recarga de página del editor HA.
2. Modificar solamente la sección pertinente del editor de modos: «Control desde Home Assistant», guía desplegable con ruta real, nombre/zone guardados, instrucción de guardar y recargar editor, activación/desactivación, ejemplo instructivo compacto. Respetar diseño aprobado v1.3.1, conservar todos los controles existentes y Options Flow. La maqueta de editor de script es ilustración del editor nativo, no desarrollar otro panel, ni tocar frontend de HA.
3. Preservar switch persistente opcional e identificadores. Nombres naturales, sugerencia con zona, aliases compatibles con registro de HA, conservar personalizaciones. Verificar precedencia, evitar duplicados de alias en una misma entidad, documentar límites del puente y no automatizar exposición a Matter Hub. Si APIs soportadas no permiten alguno de los detalles, presentar limitación y propuesta compatible antes de adoptar cambios destructivos o ampliar API.
4. Garantizar que las acciones llaman al mismo motor. El script de HA termina sin desactivar el modo. Avisos D.2 y reconexión D.1 no repiten el script. No modificar prioridad, semántica de selección ni políticas D.1/D.2. No introducir callbacks de scripts externos.
5. Implementar D3-01 a D3-09 con pruebas automatizadas donde corresponda, y documentar D3-10 para Matter Hub/Alexa real. No declarar aprobaciones físicas a partir de Demo/CI. Usar pruebas existentes más nuevas, no reducir cobertura ni retirar casos sin justificar. Mantener 294 pruebas por Core y 21 frontend como base; ejecutar Ruff, pytest con cobertura ramas, frontend, Chromium, browser_update, Hassfest, HACS/Marketplace en Core 2026.11.0/.2/.3. Comprobar caché y reversión D.2→D.3→D.2→D.3 en mismo perfil. Comparar capturas reales con referencias, explicar diferencias necesarias por UI nativa.

## Entregables
- SHA funcional exacto y ZIP instalable de la carpeta del componente (verificar archivos contra Git y SHA-256); versión sin cambio.
- Guía práctica de respaldo, instalación, D3-01 a D3-10 paso a paso (distinguir laboratorio, simulación y hardware), diagnóstico y reversión exacta a D.2.
- Evidencias visuales reales de escritorio claro y móvil oscuro; guía abierta/cerrada, switch opcional, acciones nativas en scripts y automatizaciones, catálogos y aliases cuando aplicables. Comparativa frente a las seis capturas y HTML.
- Informe de CI de SHA instalable y HEAD documental, número de pruebas por versión Core, cobertura con ramas, frontend, incidencias y correcciones, inventario de cambios y pendientes. Mantener PR #3 actualizado y en borrador, conservar D1-05, M-06 y parciales M-10/M-15/M-17, restantes pendientes Zigbee/ZHA/Matter Hub/Alexa.
- Actualizar documentación, roadmap y changelog para indicar D.3 implementado y pendiente de validación del propietario; nunca declarar aprobado funcional/visualmente antes de que el propietario lo pruebe.

## Restricciones
No modificar main; no fusionar/cerrar PR #3; no publicar releases/etiquetas; no eliminar ramas; no cambiar versión; no implementar D.4, beta.1 ni futuras ampliaciones. No programar interruptores momentáneos propios, exposición automática al puente, scripts externos llamados desde SLM, control de luces tradicionales en el motor ni editor de scripts. No alterar arbitrariamente las pantallas aprobadas ni los IDs existentes. No crear coordinadores/motores/catálogos paralelos. Detenerse después de D.3 y entregar para validación práctica y visual. Si existe bloqueo técnico que impide respetar el contrato, informar antes de sustituir la funcionalidad.

Principio permanente: facilitar el uso de tiras LED inteligentes sin exigir estudiar cómo programar automatizaciones. Para ambientes completos, HAOS hace la lógica y llama una sola vez a cada modo; el motor se ocupa de la tira.
