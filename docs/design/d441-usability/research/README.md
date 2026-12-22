# D.4.4.1-A · Investigación y preparación técnica

**Estado para revisión**. Investigación del candidato `ea39287f7a8f508966c4c48f68470ad6b024684e`, con base documental `97b2966db31b9d3e722c73f9dfd01810bb730435`. Los 25 casos de aceptación siguen pendientes y las conclusiones técnicas requieren decisión del propietario.

| Comprobación | Resultado principal |
|---|---|
| [Base e integridad](technical-audit.md) | Árbol funcional, versión, ZIP y referencias cotejados. Paquete local de investigación sin cambio de candidato. |
| [UX-01 · Liberación manual](ux01-manual-release.md) | Liberación individual y bajo aviso confirmada en proceso. Permiso insuficiente para usar el servicio tal cual desde el panel administrativo. Los fallos en primera o segunda escritura causan divergencia RAM/Store. |
| [UX-02 · Brillo](ux02-brightness-contract.md) | Inventario y compatibilidad del backend, conversión exacta y límite de formularios. 127 y 128 comparten 50 %; se deben mantener distintos al editar otra cosa. |
| [UX-03 · Selectores](ux03-selector-results.md) | Core publica opciones vigentes al consultar, sin emitir eventos de registro de servicios. Una recarga normal fue suficiente en las 28 observaciones, siete por cada Core. |
| [UX-04 · Eliminación](ux04-mode-deletion.md) | Ruta de borrado por ID/revisión reutilizable con una salvedad importante de recarga. La sonda preservó el aviso guardado compatible y perdió el `notify` ad hoc. La maqueta deja foco en BODY al confirmar borrado. |
| [CI-01, CI-02 y CI-03](ci-investigation.md) | Evidencia histórica conservada. Reproducción local sintética del mensaje de DevTools manteniendo vivo el target. Las causas en CI siguen abiertas. |
| [Decisiones DEC-D441-01–11](decision-matrix.md) | Opciones, recomendaciones, riesgos, compatibilidad y casos vinculados. |
| [Propuesta D.4.4.1-B](proposed-implementation-scope.md) | Orden y cambios mínimos, pruebas y reversión. |
| [Evidencias y límites](evidence/README.md) | Entornos, trazas, capturas y pruebas realmente ejecutadas. |

Las sondas se ejecutan fuera del componente y las pruebas oficiales. No se inició B, C ni otra fase. Los pendientes físicos se conservan. Mantener esta carpeta como propuesta local hasta que el propietario autorice su registro documental.
