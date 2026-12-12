# Avisos D.2 en Home Assistant Core

Capturas del componente instalado en Core 2026.11.3, con tema claro a
1280 × 900 y oscuro a 390 × 844. La maqueta aprobada muestra la página
completa. Las imágenes de Core muestran la misma vista en distintas
posiciones de desplazamiento.

| Pantalla | Escritorio claro | Móvil oscuro |
| --- | --- | --- |
| Maqueta aprobada v1.2 | [Referencia](../d2-reference/Smart_LED_Manager_D2_escritorio.png) | [Referencia](../d2-reference/Smart_LED_Manager_D2_movil.png) |
| Editor instalado | [Nombre, destinos y estilo](desktop-notice.png) | [Nombre, destinos y estilo](mobile-notice.png) |
| Comportamiento del aviso | [Política y espera](desktop-notice-behavior.png) | [Política y espera](mobile-notice-behavior.png) |
| Simulación de Sala y Cocina | [Reloj y acciones](desktop-notice-simulation.png) | [Reloj y acciones](mobile-notice-simulation.png) |
| Regla de evento | [Editor compatible](desktop-event-timing.png) | [Editor compatible](mobile-event-timing.png) |
| Diagnóstico | [Ejecuciones por luz](desktop-diagnostics-timing.png) | [Ejecuciones por luz](mobile-diagnostics-timing.png) |

## Comparación con la maqueta

- Se conserva el orden de nombre, destinos, estilo y duración. La tarjeta
  de comportamiento queda encima de la simulación. Los destinos de la
  instalación proceden de los selectores reales de zonas y luces. En la
  maqueta, Sala y Cocina ilustran el campo. La simulación conserva estos
  dos ejemplos y solo la simulación usa sus estados ficticios.
- La interfaz usa el tema, la tipografía, los controles y la barra lateral
  de Home Assistant. El texto de ayuda de la pausa por indisponibilidad
  queda bajo su casilla. Las dos luces aparecen en paralelo en escritorio
  y una debajo de otra en móvil. Las seis acciones conservan el orden de
  la maqueta y se agrupan en dos columnas en móvil.
- La captura del aviso es un borrador válido con datos de prueba, por eso
  **Guardar** está habilitado. El botón **Probar en las luces** aparece al
  abrir un aviso guardado, habilitado y sin cambios. El guardado del editor
  y la prueba real utilizan el flujo de confirmación existente.
- El editor de evento añade la tarjeta después de prioridad y duración
  y conserva los controles de disparador y condiciones. En el Options Flow
  nativo, el formulario muestra los selectores de política y espera y la
  casilla de indisponibilidad juntos. El validador aplica espera y pausa
  únicamente a la política de reanudación.
- Diagnóstico presenta el saldo del aviso por luz y su caducidad junto al
  estado lógico. El resultado de entrega de D.1 se muestra en su apartado
  de recuperación. Las capturas corresponden al entorno de prueba de Core.

Las diez capturas proceden del SHA instalable
`c0fb1857a7d657bed50eec78931c3848e812bdb0`.
[Artefacto de Chromium en Core](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46600363451/artifacts/15463477157).

El propietario aprobó la revisión visual el 2 de diciembre de 2026
en HAOS VirtualBox con Core `2026.11.3` y el mismo SHA, sin observaciones
adicionales. Las capturas de arriba corresponden a Chromium en Core de CI.
[Registro del propietario](../../haos-test-plan.md#resultados-del-propietario-en-d2).
