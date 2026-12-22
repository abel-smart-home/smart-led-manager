# Comparación visual de los ajustes finales de C.2.6

Capturas del panel instalado en Home Assistant Core 2026.11.3 en CI, con
entidades de prueba y en español. Escritorio claro a **1280×900** y móvil
oscuro a **390×844**. Las capturas anteriores pertenecen a la interfaz
que se conservó en `9aead44`, el SHA que aprobó el propietario en
VirtualBox. Las nuevas corresponden a `20912ce`.

## Acceso directo al editor

Las capturas muestran la misma condición de presencia y la misma luz de
prueba. La revisión final abre el editor completo en un solo paso y muestra
**Regla continua**. La estructura del editor permite AND, OR y NOT. Sigue
usando las acciones Inicio, Volver, Cancelar y Guardar.

| Entorno | Formulario anterior | Editor que abre Regla avanzada |
| --- | --- | --- |
| Escritorio claro | [Formulario simplificado](../c26-evidence/desktop-advanced.png) | [Editor completo](desktop-advanced.png) |
| Móvil oscuro | [Formulario simplificado](../c26-evidence/mobile-advanced.png) | [Editor completo](mobile-advanced.png) |

[Condición anidada en escritorio](desktop-advanced-conditions.png) ·
[Condición anidada en móvil](mobile-advanced-conditions.png) ·
[Referencia 16 del prototipo](../reference/16-avanzada.png).

## Selectores de estado

La plantilla Seguridad conserva sus secciones. El estado de la puerta
se muestra como **Abierta**. El editor completo usa el mismo selector
para estado esperado, condiciones y filtros anterior y nuevo. La
implementación anterior de esos filtros usaba un campo de texto con
sugerencias. [Control anterior](https://github.com/abel-smart-home/smart-led-manager/blob/9aead4411229496bea0133e9a6c55da9a4d243d2/custom_components/smart_led_manager/frontend/rule-controls.mjs#L183-L188).

| Entorno | Plantilla anterior | Plantilla actual | Filtros anterior y nuevo |
| --- | --- | --- | --- |
| Escritorio claro | [Seguridad](../c26-evidence/desktop-security.png) | [Seguridad](desktop-security.png) | [Cambio de estado](desktop-state-selectors.png) |
| Móvil oscuro | [Seguridad](../c26-evidence/mobile-security.png) | [Seguridad](mobile-security.png) | [Cambio de estado](mobile-state-selectors.png) |

La comprobación del propietario para esta revisión está en el
[recorrido corto de VirtualBox](../../haos-c26-final-checks.md).
[Las 62 capturas de CI](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46243648610/artifacts/15302524717).
