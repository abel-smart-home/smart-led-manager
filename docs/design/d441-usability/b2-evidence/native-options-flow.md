# Brillo en Options Flow

Los formularios nativos de modos y de reglas de estado, numéricas y de
evento usan los selectores oficiales `SelectSelector` y `NumberSelector`.
El campo porcentual es de 1 a 100, paso 1 y unidad %. La intención
se elige en el mismo paso. **Mantener configuración actual** conserva
el entero técnico. **Establecer un porcentaje** usa el campo de número
y devuelve el entero original si su porcentaje coincide. En modos,
**Conservar brillo de la luz** deja el brillo sin configurar.

La sugerencia del campo de número muestra el porcentaje actual, cuando
existe. Home Assistant incorpora el valor sugerido al borrador gráfico.
La intención explícita permite distinguir una sugerencia de una orden
de cambiar el brillo. El modo nuevo conserva el default sin brillo de
Options Flow. Una regla nueva conserva su default 255. Apagada sigue
siendo `turn_on: false`, con el brillo configurado reservado.
[Selectores oficiales](https://www.home-assistant.io/docs/blueprint/selectors/#number-selector) ·
[Inicialización del formulario](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-form/compute-initial-ha-form-data.ts).

Con raw 127 o 128 se muestra 50 %. Si un usuario ajusta otro campo o
vuelve a 50 %, se conserva el entero exacto. La conversión de lectura
es `max(1, (200 * raw + 255) // 510)`. La de escritura es
`(255 * pct + 50) // 100`. La utilidad Python se comparte con las
acciones. El JavaScript de B.1 conserva su implementación aprobada.

La revisión existente de opciones impide que un formulario obsoleto
interprete su porcentaje contra una definición ajena. Si la revisión
cambió, el flujo termina con el aviso de configuración modificada.
El guardado vuelve a comprobarla después de las validaciones asíncronas.
La duplicación conserva el raw salvo cambio explícito, crea el ID
histórico nuevo y deja la regla deshabilitada. En el editor numérico,
el brillo resuelto forma parte del mismo borrador de puntos. Cancelar
descarta el borrador y el guardado persiste ambos juntos.
[Guardado de Options Flow en Core](https://github.com/home-assistant/core/blob/2026.12.2/homeassistant/config_entries.py).

Los selectores nativos de duración, transición, ciclo e intervalo
muestran segundos cuando su valor se guarda en segundos. Los rangos,
pasos y defaults históricos y las unidades de sensores siguen vigentes.
