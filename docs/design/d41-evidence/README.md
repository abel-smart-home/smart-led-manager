# Evidencias de D.4.1

| Ejecución | Entorno y revisión | Registro |
| --- | --- | --- |
| Instalación limpia, M-10 y primera ronda de M-15 | HAOS 18.4 VirtualBox, Core 2026.11.3, ZIP aprobado D.3.1 `f49def6ca81fae05d1a665a49a5f3fc57580bb96` | [Resultados de VirtualBox](virtualbox.json) |
| Actualización desde D.3.1, M-15 nativo, recuperación y Store | Misma VM aislada, candidato `51256f5d3ad8d696c85be5972f0da5e6f8863486` | [Resultados de VirtualBox](virtualbox.json) |
| Alpha.2 → D.4.1 → alpha.2 → D.4.1 | Segunda VM independiente, configuración creada en alpha.2 `a14d9afb465c698c0354d18892ecac3537d5f6b4` y respaldos completos de cada revisión | [Ciclo de migración y reversión](alpha2-migration.json) |
| Actualización de recursos y reversión D.3 | Core 2026.11.3, Chromium con el mismo perfil y restauración de copias compatibles | [Registro del navegador](upgrade.json) · [Artefacto de CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402115939/artifacts/15878890443) |

Los IDs, nombres y aliases de los registros se generaron en la VM
independiente. Las entidades de luz son Demo. El registro incluye la
excepción de `frontend_latest` observada al eliminar la ConfigEntry
mientras el panel seguía abierto y conserva el resultado de
reinstalación.

El recorrido de Store conservó los casos ya completados al reanudar
los reinicios. La fase mixta se corrigió en el guion de laboratorio
para usar un objeto de metadatos válido, porque los diagnósticos
enmascaran los metadatos en su exportación. La comprobación final
registró tres archivos `.corrupt.*` y restauró las dos selecciones
de la copia sana. El guion histórico de alpha.2 usó los campos de
su propio Options Flow. El registro final conserva los cuatro
arranques válidos del ciclo de migración.

## Comparación visual

Las capturas de CI son del candidato en Core 2026.11.3. Los tamaños de
referencia son 1280 × 900 en claro y 390 × 844 en oscuro. Se conservan
la jerarquía de cinco tarjetas y el editor Apagada, incluida la
explicación de prioridades y la vista previa sin halo. La revisión
móvil de VirtualBox muestra el centro de administración después de
actualizar, con las mismas cinco tarjetas. El foco se comprobó con
teclado en la instalación limpia. [Referencias D.3.1](../d31-reference/README.md) ·
[Capturas anteriores](../d31-evidence/README.md).

| Vista | Escritorio claro | Móvil oscuro |
| --- | --- | --- |
| Centro de administración en CI | [Captura](desktop-home.png) | [Captura](mobile-home.png) |
| Editor Apagada en CI | [Captura](desktop-d31-mode-off.png) | [Captura](mobile-d31-mode-off.png) |
| Centro del candidato en VirtualBox | | [Captura](virtualbox-movil.png) |

El ZIP de las capturas de CI se verificó con SHA-256
`f5972bc027063502208c1f7c8cee625af973e459c85d25f5fe3f2677e2c3e184`.
La huella del ZIP de la regresión de caché es
`9cbdcd630e3d73a0ce88d08017545301d6d4db60f58d167995b430e5669d0acc`.
[Artefacto de las capturas](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47402115939/artifacts/15877526429).

## Instalación directa del candidato revisado

La revisión `ea39287f7a8f508966c4c48f68470ad6b024684e` se instaló
desde el ZIP cotejado contra Git. En un clon separado con HAOS 18.4
y Core 2026.11.3 se comprobó la huella del ZIP y se extrajo allí,
con un directorio de configuración vacío y las luces Demo. Esta
configuración se estrenó con D.4.1. La migración desde D.3.1 conserva
su registro anterior.

| Comprobación | Evidencia |
| --- | --- |
| Instalación, modo Encendida, modo Apagada, regla, aviso y persistencia tras reiniciar Core | [Registro del candidato](candidate-clean-install.json) |
| Confirmación nativa al eliminar desde Dispositivos y servicios | [Captura de la confirmación](candidate-native-removal.png) |
| Cinco secciones tras reinstalar con catálogo vacío | [Captura del panel reinstalado](candidate-clean-panel.png) |

La eliminación normal retiró la entrada, el panel lateral y las
entidades activas del componente. La navegación a Vista general e
Integraciones funcionó en el mismo perfil al reabrir su sesión de
automatización. El navegador no registró excepciones durante la
eliminación normal. En una repetición separada, un DELETE por API con
el panel todavía abierto reprodujo el error de `_panel_custom` en
`frontend_latest`. Core eliminó correctamente ambas entradas.

## Cierre del 6 de diciembre de 2026

El propietario aprobó diez casos y la revisión visual en HAOS
VirtualBox con Core 2026.12.0. La comprobación aislada de Codex en
esa misma versión reprodujo el arranque nativo de Demo con la
ConfigEntry deshabilitada y verificó por separado la recuperación
de dos modos persistentes.
[Resultados del propietario](../../haos-test-plan.md#cierre-definitivo-del-propietario-en-d41) ·
[Evidencia de los reinicios](demo-restart-d41.json).

Después de guardar estas evidencias, se retiraron `SLM-D41-Lab`,
`SLM-D41-Migration` y `SLM-D41-CleanReview`. Cada clon tenía un
solo disco propio, sin discos descendientes ni instantáneas. Se
confirmó la retirada del registro de las tres máquinas y de sus tres
discos. El espacio libre medido en la unidad C aumentó
28 111 716 352 bytes (26,18 GiB). Se conservaron las cinco
máquinas preexistentes y el laboratorio D.3.1 con sus instantáneas
compatibles `d3-compatible` y `d31-compatible`. Los ZIP y las
evidencias publicadas se conservaron.
