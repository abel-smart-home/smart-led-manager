# Referencia D.4.4.1 — Usabilidad y simplificación de controles

**Estado:** objetivos, propuestas visuales y plan de 25 casos aprobados por Abel, 7 de diciembre de 2026. Implementación NO autorizada. D.4.4 cerrada por el propietario; registro remoto pendiente de Codex. Este paquete consolida lo aprobado; sus detalles de maquetación y criterios derivados son referencias de trabajo, no nuevas autorizaciones funcionales.

- [Contrato de diseño](diseno_aprobado.md) · [Requisitos](requirements.md)
- [Prototipo autónomo](prototipo_D441.html) · [Capturas e índice](reference/README.md)
- [Correspondencia técnica](backend-mapping.md) · [Investigación de selectores](selector-investigation.md)
- [25 casos de aceptación](acceptance-criteria.md)

Abrir el HTML localmente en Chrome/Edge/Firefox; elegir escenario en el menú superior, tema o simulación de error. No necesita servidor, conexión ni credenciales. No instalarlo en HA; no es código de producción. Las vistas de contexto no sustituyen las pantallas vigentes; los formularios muestran fragmentos representativos, no todos los campos existentes. Las capturas proceden de esta maqueta, no de HAOS. El selector nativo es una ilustración, no una solución probada.

## Base y jerarquía
Repositorio: https://github.com/abel-smart-home/smart-led-manager. Rama `feat/v0.1.0-alpha.3-c2`, PR #3 borrador, HEAD revisado `861a3dccbf9b017cd157288ab4b05805c95fc6ca`, main `a04e925b9fea426464742644943fd79bb4ed9550`. Candidato físico `ea39287f7a8f508966c4c48f68470ad6b024684e`, árbol `b08444002901c99b6df291627f42675ba8b7fa19`, versión `0.1.0-alpha.3`.

Orden: AGENTS.md y seguridad/backend > contratos y decisiones aprobadas > HTML y capturas > decisiones de implementación. Mantener referencias anteriores en pantallas no afectadas. Consultar el HEAD real antes de trabajar. No reemplazar cambios posteriores. Si hay conflicto o detalle no resuelto, documentar y solicitar decisión; no improvisar.

Fuentes: [requisitos originales](https://github.com/abel-smart-home/smart-led-manager/blob/861a3dccbf9b017cd157288ab4b05805c95fc6ca/docs/design/d441-usability/requirements.md), [sistema visual](https://github.com/abel-smart-home/smart-led-manager/blob/861a3dccbf9b017cd157288ab4b05805c95fc6ca/docs/design/design-system.md), [resultados D.4.4](https://github.com/abel-smart-home/smart-led-manager/blob/861a3dccbf9b017cd157288ab4b05805c95fc6ca/docs/haos-d44-owner-results.md), revisión y aprobación del propietario en el chat del proyecto. No se modificó GitHub ni se ejecutaron pruebas del candidato en HAOS para generar este paquete.
