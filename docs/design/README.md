# Referencia oficial propuesta para C.2
**Objetivo:** crear una integración que facilite usar las tiras LED inteligentes, no una integración que requiera estudiar cómo programar automatizaciones para poder utilizarlas.

Orden de referencia: políticas vigentes de AGENTS.md y seguridad del backend > decisiones aprobadas y requisitos de UX > prototipo HTML v1.0 > capturas generadas. Si discrepan, documentar el conflicto y solicitar decisión; no improvisar. El HTML es una maqueta autónoma con datos ficticios en memoria. No copiar su almacenamiento, lógica de simulación ni DOM como arquitectura de producción. La interfaz de HA usará su estado autenticado y backend real.

- [Sistema visual](design-system.md)
- [Navegación](navigation.md)
- [Requisitos UX](ux-requirements.md)
- [Decisiones y pendientes](design-decisions.md)
- [Correspondencia técnica](backend-mapping.md)
- [Aceptación](acceptance-criteria.md)
- [Prototipo](prototypes/Smart_LED_Manager_prototipo_v1.0.html)
- [Capturas](reference/README.md)
- [Contrato y referencias aprobadas de D.3](d3-reference/README.md)
- [Evidencia y comparación del componente instalado en D.3](d3-evidence/README.md)
- [Contrato y referencias aprobadas de D.3.1](d31-reference/README.md)
- [Capturas y comparación de D.3.1 en Core](d31-evidence/README.md)
- [Comparación visual de C.2.2](c22-evidence/README.md)
- [Comparación visual de C.2.3](c23-evidence/README.md)
- [Comparación visual de C.2.4](c24-evidence/README.md)
- [Comparación visual de C.2.5](c25-evidence/README.md)
- [Comparación integral de C.2.6](c26-evidence/README.md)
- [Comparación de los ajustes finales de C.2.6](c26-final-evidence/README.md)
- [Revisión de estados por dominio y Kitchen Window](c26-state-evidence/README.md)
- [Referencias y diseño aprobado de Recuperación D.1](d1-reference/README.md)
- [Comparación de Recuperación D.1 instalada en Core](d1-evidence/README.md)
- [Contrato, maqueta e imágenes originales de D.2](d2-reference/README.md)
- [Comparación de D.2 instalada en Core](d2-evidence/README.md)
- [Diseño y plan aprobados de D.4.4.1](d441-usability/README.md)

## Registro documental de D.4.4.1

Abel aprobó UX-01 a UX-04 y el plan de 25 casos. El HTML y las
28 capturas corresponden a una maqueta local. Se conservaron intactos
los 36 archivos de diseño del paquete. Los resultados de la maqueta
no cuentan como pruebas en Home Assistant.
[Contrato](d441-usability/diseno_aprobado.md) ·
[Plan de aceptación](d441-usability/acceptance-criteria.md) ·
[Índice de capturas](d441-usability/reference/README.md).

**Diferencia de foco tras confirmar la eliminación.** En la maqueta
local, al eliminar Cine desde el listado, el foco inicial sí estaba
en **Cancelar**. Tras confirmar y desaparecer la tarjeta, el foco
quedó en el documento (`body`). El contrato pide devolver el foco
al origen o al siguiente control lógico si se elimina el origen.
Abel eligió registrar el paquete intacto con esta nota. El contrato
prevalece y la comprobación de foco de **D441-21** queda pendiente.
Las capturas REF-D441-10 y 11 muestran el diálogo abierto.

La investigación D.4.4.1-A se completó dentro del alcance ejecutado y
Abel aprobó sus once decisiones el 8 de diciembre de 2026. El contrato
técnico conserva las condiciones de validación de la edición porcentual,
aprueba la recarga normal de los selectores en los entornos comprobados
y registra la futura ruta administrativa. En el cierre de A, la
implementación y los 25 casos integrales seguían pendientes.
[Índice de cierre](d441-usability/research/closure.md) ·
[Contrato técnico aprobado](d441-usability/research/approved-technical-contract.md).

El propietario cerró definitivamente **B.1** con 10 de 10 pruebas
físicas y validación visual sobre `a19c02e`. Cerró definitivamente
**B.2** sobre `a9d9b3e` con 12 de 12 casos, dos comprobaciones
complementarias y validación visual en HAOS VirtualBox, Core
2026.12.2. La autorización siguiente cubre exclusivamente **B.3**.
[Cierre de B.1](d441-usability/b1-evidence/owner-results.md) ·
[Cierre de B.2](d441-usability/b2-evidence/owner-results.md).

El propietario cerró **B.3** con diez pruebas funcionales aprobadas
en HAOS VirtualBox, Core 2026.12.2, y validación visual en PC.
Aceptó temporalmente OBS-NAV-01 en móvil y la asignó a B.5.
[Cierre de B.3](d441-usability/b3-evidence/owner-results.md).

El propietario cerró **B.4** sobre `cd11efd` con 12 de 12 casos y
validación visual en HAOS VirtualBox, Core 2026.12.2. Autorizó **B.5**
para selectores, consolidación visual, OBS-NAV-01 y protección de borradores.
[Cierre de B.4](d441-usability/b4-evidence/owner-results.md).
[Selectores, navegación y borradores de B.5](d441-usability/b5-evidence/README.md).

El propietario cerró **B.5** sobre `dab1c5e` y **OBS-NAV-01** con
12 de 12 casos, validación visual, Chrome móvil y Companion App
en Core 2026.12.2. B queda consolidada con 56 de 56 casos en sus
cinco candidatos. El propietario cerró la intervención independiente
de CI, aceptó sus riesgos residuales y autorizó C sobre `dab1c5e`.
[Cierre de B.5](d441-usability/b5-evidence/owner-results.md) ·
[Consolidación de B](d441-usability/b-closure.md) ·
[Cierre de CI](d441-usability/ci-evidence/owner-approval.md) ·
[Matriz y recorrido de C](d441-usability/c-evidence/README.md).
