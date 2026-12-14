# Comparación de la confirmación original y ajustada

La [maqueta original](referencia/confirmacion-propuesta-original.html) se conserva byte por byte. Su SHA-256 es `4fd17182306bcb92f2137b9417ee3012a09803904fb6d7551625855b8d635dc6`. La [maqueta ajustada](confirmacion-propuesta.html) conserva tarjeta, navegación, jerarquía, colores y disposición adaptable. El encabezado de demostración permite elegir estado, idioma y si existe un borrador.

| Configuración | Original | Ajustada |
| --- | --- | --- |
| Escritorio claro, 1280 × 900 | [Captura original](evidence/mock-desktop.png) | [Revisión aplicada, sin borrador](evidence/mock-revised-desktop.png) |
| Móvil oscuro, 390 × 844 | [Captura original](evidence/mock-mobile.png) | [Revisión aplicada, con borrador](evidence/mock-revised-mobile.png) |

- **Mensaje.** «Guardado sin confirmar» identifica la persistencia desconocida. Cuando falta la correlación con el recibo se informa «Resultado incierto». El escenario de éxito durable se retiró de la maqueta ajustada. La advertencia indica qué puede ocurrir con scripts y automatizaciones que referencian el modo.
- **Salida.** Cerrar aparece sin borrador. Con un borrador modificado se puede conservar. También se puede descartar deliberadamente si la eliminación se ha aplicado. Escape conserva el borrador. El control de consulta vuelve a estar disponible tras cerrar.
- **Teclado e idioma.** El ejemplo devuelve foco al control lógico de la maqueta y distingue estado de alerta. En Chromium se comprobó la anchura sin desbordamiento, el texto ES/EN, el foco, Escape, la salida durante la espera, y la diferencia entre conservar y descartar.

Son capturas de una maqueta local con datos de ejemplo. La comparación en el diálogo real de Home Assistant, la validación con lector de pantalla y el foco entre modos reales pertenecen a R.2. [Contrato](contrato-propuesto.md) · [Plan de revalidación](alcance-pruebas.md).
