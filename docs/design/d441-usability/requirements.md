# Requisitos D.4.4.1 — diseño aprobado; implementación no autorizada

Sustituye el estado preliminar de la propuesta, conservando su origen y trazabilidad. El propietario aprobó UX-01 a UX-04 y los 25 casos el 7/12/2026 sin observaciones. Véase [contrato completo](diseno_aprobado.md), [base preliminar original](https://github.com/abel-smart-home/smart-led-manager/blob/861a3dccbf9b017cd157288ab4b05805c95fc6ca/docs/design/d441-usability/requirements.md) y [resultados físicos](../../haos-d44-owner-results.md).

| ID | Requisito obligatorio de diseño | Aceptación |
|---|---|---|
| UX-01 | Liberación individual explícita/detectada, incluso bajo aviso; permiso, reevaluación, estado confirmado, error y etiquetas claras; sin YAML ni pérdida de diagnóstico técnico. Origen: control residual morado de causa indeterminada. | D441-01–05 |
| UX-02 | Brillo gráfico 1–100% cuando encendido, Apagada separada, conservar brillo si admitido; preservar raw sin edición, unidades, vista previa, inventario total y retrocompatibilidad. Origen: campos 1–255. | D441-06–12 |
| UX-03 | Investigar catálogo y metadatos vs navegador, alta/renombrado/baja, IDs y variantes de recarga. Mejor nivel soportado, sin modificar frontend HA. Origen: Ctrl+F5 observado. | D441-13–16 |
| UX-04 | Eliminar desde tarjeta y editor, confirmación modo/zona, dependencias, revisión, conservación de otros destinos y aviso; estado backend confirmado. | D441-17–21 |
| REG | UI escritorio/móvil claro/oscuro, navegación, accesibilidad, persistencia, HAOS, prioridades y voz. | D441-22–25 |

Pendientes de decisión técnica: solución UX-03 y nivel final; contrato de parámetro alternativo porcentual en acciones (si viable); precisión de restauración en edición nativa; cualquier nueva operación de escritura administrativa. Presentar investigación y decisiones antes de implementar cambios de API o esquema. No ampliar alcance por la existencia de una maqueta. No iniciar D.4.5 hasta aprobar candidato actualizado. Ningún requisito aquí equivale a una prueba ejecutada.
