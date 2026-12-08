# Auditoría técnica e integridad

## Base comprobada

| Elemento | Valor |
|---|---|
| Raíz | Checkout de Smart LED Manager |
| Rama | `feat/v0.1.0-alpha.3-c2` |
| HEAD documental inicial y final | `97b2966db31b9d3e722c73f9dfd01810bb730435` |
| Main local/remoto | `a04e925b9fea426464742644943fd79bb4ed9550` |
| PR | [#3 abierto en borrador](https://github.com/abel-smart-home/smart-led-manager/pull/3) |
| Candidato | `ea39287f7a8f508966c4c48f68470ad6b024684e` |
| Árbol funcional compartido | `b08444002901c99b6df291627f42675ba8b7fa19` |
| Versión en manifest | `0.1.0-alpha.3` |
| ZIP original | `Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip`, 47 archivos comparados con Git |
| SHA-256 del ZIP | `016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da` |
| Diseño | 36 referencias de trabajo, 28 PNG y HTML `339c494bbdeb65df961aa8cb7144a8fba7317d5b60e9f59a0aa93416812e6d5a` |

El trabajo inicial estaba limpio. Se consultaron las referencias remotas por Git y el estado del PR por API. El informe y las evidencias se prepararon como archivos nuevos locales en `research/`; no hay cambios preparados para commit. La comprobación final vuelve a comparar los blobs de todas las referencias, manifiesto, árbol del candidato y ZIP. [Referencias registradas](../README.md) · [Estado del componente](../../../../custom_components/smart_led_manager/manifest.json).

## Fuentes y límites aplicados

Se revisaron [AGENTS.md](../../../../AGENTS.md), [arquitectura](../../../architecture.md), [requisitos](../../../requirements.md), [roadmap](../../../roadmap.md), [plan HAOS](../../../haos-test-plan.md), [sistema visual](../../design-system.md), [navegación](../../navigation.md), [mapeo](../../backend-mapping.md), [contrato D.1](../../d1-reference/README.md), [D.2](../../d2-reference/Smart_LED_Manager_D2_diseno_aprobado.md), [D.3](../../d3-reference/Smart_LED_Manager_D3_diseno_aprobado.md), [D.3.1](../../d31-reference/Smart_LED_Manager_D31_diseno_funcional.md), [cierre D.4.4](../../d44-evidence/README.md) y [reporte del propietario](../../d44-evidence/owner-report.json). Para D.4.4.1 se usaron contrato, requisitos, mapeo, protocolo, 25 casos, HTML y el índice de capturas. Los originales no recibieron cambios. La discrepancia de foco ya conocida se confirmó sin reescribir la maqueta.

Se distingue una comprobación en Core in-process, una sesión web en HAOS de laboratorio, un resultado automático histórico y uno físico del propietario. Esta etapa no sustituye ninguno de los D441-01–25, ni las revisiones de Zigbee, Matter Hub y Alexa. Se conservan D.4.3 aplazada, D.4.5 condicionada al candidato y D.4.6 pendiente. No se envió código ni se revisaron permisos de terceros en instalaciones reales. No se modificó el PR.

## Trazabilidad y riesgos

- **UX-01.** El permiso del panel no protege la acción pública. Dos cancelaciones separadas crean estados parciales; medir Store y runtime, no inferir del color. [Investigación](ux01-manual-release.md)
- **UX-02.** El raw técnico pertenece al backend; no se pierde al leer o cambiar otros campos. Revisar especialmente opciones HA y la acción `notify` con default declarado dos veces. [Inventario](ux02-brightness-contract.md)
- **UX-03.** La descripción actual del servidor y la colección por conexión del frontend divergen. Se midió recarga normal suficiente en las cuatro versiones, y reapertura insuficiente en el renombre representativo de cada una. [Matriz](ux03-selector-results.md)
- **UX-04.** La referencia de tarjeta exige contexto explícito y foco. Cuidado con solicitudes temporales no transferibles si se reutiliza la recarga. [Investigación](ux04-mode-deletion.md)
- **CI.** Navegar puede invalidar la evaluación y conservar el target. Los motivos de los fallos oficiales siguen abiertos por separado. [Registros](ci-investigation.md)
