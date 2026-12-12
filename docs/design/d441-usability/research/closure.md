# Cierre documental de D.4.4.1-A

El 8 de diciembre de 2026, Abel, propietario de Smart LED Manager, aprobó la
auditoría externa, los resultados dentro del alcance ejecutado y las once
decisiones técnicas con sus condiciones, sin observaciones adicionales.

Los documentos iniciales de esta carpeta son el registro histórico de la
investigación. El [contrato técnico aprobado](approved-technical-contract.md)
resuelve posteriormente sus decisiones pendientes y prevalece sobre cualquier
recomendación preliminar contradictoria de la
[matriz](decision-matrix.md) o la [propuesta](proposed-implementation-scope.md).
Siguen vigentes [AGENTS.md](../../../../AGENTS.md) y el
[contrato visual](../diseno_aprobado.md).

## Trazabilidad

| Referencia | Identificación |
| --- | --- |
| Base documental | `97b2966db31b9d3e722c73f9dfd01810bb730435` |
| Candidato funcional | `ea39287f7a8f508966c4c48f68470ad6b024684e`, versión `0.1.0-alpha.3` |
| Árbol del componente | `b08444002901c99b6df291627f42675ba8b7fa19` |
| ZIP auditado `Smart_LED_Manager_D441-A_Investigacion.zip` | 740.951 bytes, 42 archivos y 41 huellas. SHA-256 `b1f8f44d663fc50353d56b0291542d393fd24f369b4cbf6bacd797c3a18f8287` |
| Contrato aprobado | SHA-256 `6abad48112ddcb255525e192b42df3a728a137c635c6a56df007b0a6f271191b` |
| ZIP instalable vigente `Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip` | 47 archivos coincidentes con Git. SHA-256 `016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da` |

La revisión externa verificó CRC, huellas y tamaños del ZIP, así como la
reconstrucción de los 36 archivos mediante el diff del paquete. Se incorporan
las versiones auditadas, con dos generalizaciones de privacidad aprobadas
respecto a los originales locales conservados. Las 36 referencias históricas
del paquete de diseño mantienen sus huellas. El
[manifiesto nuevo del repositorio](SHA256SUMS.txt) permite verificar las
36 referencias de investigación y el contrato. El ZIP conserva su propio
manifiesto original.

## Decisiones aprobadas

| ID | Decisión y condición aplicable |
| --- | --- |
| DEC-D441-01 | Ruta administrativa para liberar ambas solicitudes manuales de una luz administrada, con destino literal autorizado y sin recarga de ConfigEntry. |
| DEC-D441-02 | Operación conjunta bajo el bloqueo existente, confirmación de persistencia y lógica interna compartida con el servicio histórico. |
| DEC-D441-03 | Glosario ES/EN que distingue intención conservada, entrega y coincidencia del estado reportado por Home Assistant. |
| DEC-D441-04 | Redondeo determinista y conservación del valor raw si el porcentaje final coincide con el inicial. |
| DEC-D441-05 | Investigar edición porcentual explícita sin perder precisión en formularios nativos. Cualquier excepción exige evidencia y aprobación específica. |
| DEC-D441-06 | Contrato candidato de `brightness_pct` entero de 1 a 100, mutuamente excluyente con `brightness` explícito y con compatibilidad histórica sujeta a validación. Ante incompatibilidad, detener esa parte y solicitar decisión. |
| DEC-D441-07 | Recarga normal como procedimiento soportado de actualización de selectores, nivel C, en los entornos comprobados. |
| DEC-D441-08 | Documentar recarga normal u otra pestaña tras proteger borradores. |
| DEC-D441-09 | Traspaso acotado de avisos guardados y ad hoc compatibles, con sus vencimientos y temporización, sin ampliar la persistencia tras reiniciar Core. |
| DEC-D441-10 | Diálogo compartido, foco inicial en Cancelar y foco en el siguiente control lógico tras confirmar el borrado. |
| DEC-D441-11 | Instrumentación y correcciones de CI justificadas por evidencia como intervención independiente, sujeta a autorización expresa posterior. |

## Resultados de investigación y límites

- **UX-01.** El recorrido Demo liberó las solicitudes explícita y detectada
  en una sola luz, conservó el aviso prioritario y el control de la otra luz,
  rechazó destinos sin autorización y confirmó persistencia tras recarga.
  En proceso, las cancelaciones independientes permitieron una reactivación
  intercalada y divergencia RAM/Store al inyectar fallos en la primera o la
  segunda escritura. El servicio público aceptó en proceso el contexto de un
  usuario de solo lectura. La invocación carecía de sesión HTTP autenticada
  real, por lo que no demuestra explotación por esa vía. La futura operación
  administrativa conjunta deberá revisar permisos y destino bajo bloqueo,
  reevaluar la intención y confirmar la persistencia con lógica compartida.
  [Informe](ux01-manual-release.md) · [Recorrido Demo](evidence/container-manual-2026.11.0.json).
- **UX-02.** Se conservaron `1`, `2`, `127`, `128`, `254`, `255` y
  nulo en formularios raw. `127` y `128` se muestran como 50 % y cada valor
  conserva su identidad si el porcentaje final coincide con el inicial. El
  contrato distingue mantener el brillo configurado, establecer un nuevo
  porcentaje, conservar el brillo de la luz y el modo Apagada. La interfaz
  nativa porcentual sigue por comprobar. La alternativa `brightness_pct`
  rechaza cero y valores inválidos, mantiene el comportamiento histórico de
  cada acción cuando faltan ambas claves y conserva el valor predeterminado
  de `notify`. Queda por verificar la compatibilidad con scripts y
  automatizaciones existentes. [Informe](ux02-brightness-contract.md).
- **UX-03.** La recarga normal actualizó el selector en 28 de 28 observaciones.
  Otra pestaña del mismo perfil también recibió los datos actuales. Reabrir
  la acción o el editor conservó la etiqueta antigua en cuatro pruebas
  complementarias de renombrado. Esas cuatro pruebas cubren el renombrado
  representativo. Se mantienen publicación oficial de metadatos, etiquetas
  Nombre — Zona, IDs y referencias estables de scripts y automatizaciones,
  sin re-registro artificial de servicios. El nivel C queda aprobado para
  los entornos de la tabla. El comportamiento de Ctrl+F5 en la instalación
  física del propietario sigue por comprobar. [Informe](ux03-selector-results.md).
- **UX-04.** El borrado retiró la selección del modo eliminado y conservó
  otras solicitudes y el vencimiento del aviso guardado compatible. El
  aviso ad hoc `notify` se perdió al recargar. El traspaso acotado aprobado
  para ambos tipos queda pendiente de implementación. La maqueta dejaba el
  foco en el documento al confirmar el borrado. Prevalece el criterio del
  contrato y **D441-21** sigue pendiente. [Informe](ux04-mode-deletion.md) ·
  [Evidencia de foco](evidence/prototype-focus-dialog.png).

| Core | Entorno de UX-03 | Recarga normal | Evidencia de reapertura |
| --- | --- | --- | --- |
| 2026.11.0 | Contenedor oficial | [7/7](evidence/container-selector-2026.11.0.json) | [Renombrado](evidence/container-selector-2026.11.0-reopen.json) |
| 2026.11.2 | Contenedor oficial | [7/7](evidence/container-selector-2026.11.2.json) | [Renombrado](evidence/container-selector-2026.11.2-reopen.json) |
| 2026.11.3 | Contenedor oficial | [7/7](evidence/container-selector-2026.11.3.json) | [Renombrado](evidence/container-selector-2026.11.3-reopen.json) |
| 2026.12.0 | HAOS VirtualBox | [7/7](evidence/haos-selector-2026.12.0.json) | [Renombrado](evidence/haos-selector-2026.12.0-reopen.json) |

## Pruebas y seguimiento de CI

- En A pasaron Ruff y 21 pruebas frontend. Pytest parcial en Windows registró
  294 aprobadas, 3 omitidas y 80,42 % de cobertura de ramas. La ausencia de
  `fcntl` limitó la ejecución oficial de integración en Windows.
  [Detalle de entornos y pruebas](evidence/README.md).
- **CI-01.** Fallos en importaciones dinámicas nativas de Home Assistant.
  Causa abierta. **CI-02.** Tiempo de espera agotado en el arranque de
  Chromium. Causa abierta. **CI-03.** Se reprodujo localmente el mensaje de
  DevTools en 2 de 2 intentos durante navegación con el target aún vivo.
  La causa en GitHub Actions sigue abierta. El trabajo `browser` falló en
  el push de `97b2966d` y su repetición histórica. El PR pasó.
  [Investigación y ejecuciones](ci-investigation.md) · [Trazas](evidence/cdp-local.json).
- La base histórica del PR conserva 339 pruebas Python por versión de Core
  2026.11.0, 2026.11.2 y 2026.11.3, 86,90 % de ramas, 21 pruebas frontend y
  resultados aprobados de Ruff, Chromium, `browser_update`, Hassfest y
  HACS/Marketplace. Esas cifras corresponden a las ejecuciones de la base.
  [CI histórica del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999757448) ·
  [Validadores históricos](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999757382).
- La investigación usó procesos locales, contenedores oficiales, HAOS
  VirtualBox con luces Demo y la maqueta. No hubo comprobaciones físicas
  nuevas. Durante la retirada, la VM desechable dejó de responder a ACPI y
  requirió apagado forzado. El registro confirma su desregistro y retirada,
  con las cinco VM preexistentes y el respaldo conservados, según el informe.
  [Ciclo de vida del laboratorio](evidence/lab-lifecycle.json).

## Inventario de las 36 referencias de investigación

| Archivos | Referencias |
| --- | --- |
| 4 documentos generales | [Informe](README.md), [auditoría](technical-audit.md), [matriz preliminar](decision-matrix.md), [propuesta preliminar](proposed-implementation-scope.md) |
| 5 investigaciones | [UX-01](ux01-manual-release.md), [UX-02](ux02-brightness-contract.md), [UX-03](ux03-selector-results.md), [UX-04](ux04-mode-deletion.md), [CI](ci-investigation.md) |
| 6 registros generales y sondas | [Índice experimental](evidence/README.md), [historial CI](evidence/ci-history.json), [sesiones CDP](evidence/cdp-local.json), [retirada](evidence/lab-lifecycle.json), [sonda Core](evidence/core-probe.py), [sonda CDP](evidence/cdp-probe.mjs) |
| 4 registros en proceso | [2026.11.0](evidence/core-2026.11.0.json), [2026.11.2](evidence/core-2026.11.2.json), [2026.11.3](evidence/core-2026.11.3.json), [2026.12.0](evidence/core-2026.12.0.json) |
| 10 archivos de contenedores | [Manual Demo](evidence/container-manual-2026.11.0.json), 2026.11.0 [datos](evidence/container-selector-2026.11.0.json) [reapertura](evidence/container-selector-2026.11.0-reopen.json) [captura](evidence/container-selector-2026.11.0.png), 2026.11.2 [datos](evidence/container-selector-2026.11.2.json) [reapertura](evidence/container-selector-2026.11.2-reopen.json) [captura](evidence/container-selector-2026.11.2.png), 2026.11.3 [datos](evidence/container-selector-2026.11.3.json) [reapertura](evidence/container-selector-2026.11.3-reopen.json) [captura](evidence/container-selector-2026.11.3.png) |
| 6 archivos HAOS VirtualBox | [Datos](evidence/haos-selector-2026.12.0.json), [reapertura](evidence/haos-selector-2026.12.0-reopen.json), [captura](evidence/haos-selector-2026.12.0.png), intentos [1](evidence/haos-selector-2026.12.0-attempt1.json) [2](evidence/haos-selector-2026.12.0-attempt2.json) [3](evidence/haos-selector-2026.12.0-attempt3.json) |
| 1 captura de maqueta | [Foco del diálogo](evidence/prototype-focus-dialog.png) |

Las dos sondas se conservan como evidencia experimental, fuera del
componente distribuible, la suite oficial y los workflows.

## Estado de las etapas

- **D.4.4.1-A.** Investigación completada en el alcance ejecutado, revisada
  y aprobada por el propietario con las limitaciones documentadas.
- **D.4.4.1-B.** Implementación pendiente de autorización. Las condiciones
  sobre consistencia, formularios nativos y traspaso se mantienen vigentes.
- **D.4.4.1-C.** Validación pendiente de autorización. Hay 0 de 25 casos
  ejecutados sobre la futura implementación. [Plan D441-01 a D441-25](../acceptance-criteria.md).
- La intervención sobre CI requiere autorización independiente. D.4.4 sigue
  definitivamente cerrada (10/10 casos, 69/69 comprobaciones y 10/10
  restauraciones), incluida la diferencia del contador D44-05 y la limitación
  de `preferEntityAlias`. D.4.3 sigue aplazada por disponibilidad de hardware.
  Los pendientes físicos históricos conservan su clasificación. D.4.5 espera
  candidato actualizado y aprobado, y las 72 horas todavía no se han iniciado.
  [Resultados físicos D.4.4](../../../haos-d44-owner-results.md) ·
  [Plan de pruebas HAOS](../../../haos-test-plan.md) · [Hoja de ruta](../../../roadmap.md).
