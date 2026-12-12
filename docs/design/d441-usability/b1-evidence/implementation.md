# Implementación, precisión y compatibilidad

`visual-editor-model.mjs` centraliza las conversiones. Para un raw entero
positivo se muestra `Math.max(1, Math.floor((200 * raw + 255) / 510))`.
Para un porcentaje nuevo se escribe `Math.floor((255 * pct + 50) / 100)`.
Se muestran 1 %, 1 %, 50 %, 50 %, 100 % y 100 % para 1, 2, 127, 128,
254 y 255. Al volver al porcentaje inicial se restaura el entero exacto.

`visual-editor-panel.mjs` usa el borrador y su referencia original para
resolver una edición. La referencia se renueva después de una recepción
confirmada y aplicada, conforme al flujo existente. Un rechazo o conflicto
conserva el borrador y la referencia. La reserva del último valor
configurado del modo vive en el editor. Al marcar **Conservar brillo** se
guarda allí ese entero y el borrador usa null. Al desmarcar se recupera la
reserva, o 255 si el modo no tenía valor recuperable. El deslizador se
inhabilita mientras se conserva el brillo. **Apagada** continúa usando
`turn_on` y oculta los controles de iluminación que no le aplican.

`rule-controls.mjs` comparte el deslizador, etiqueta accesible y valor
porcentual. Lo usan el formulario de modo en `admin-views.mjs`, las
plantillas y el editor completo en el panel, y los planes y avisos en
`plan-views.mjs`. El panel actualiza texto e intensidad sin sustituir el
control en cada movimiento. El valor ilustrativo de la vista de modo
sin brillo configurado existe únicamente en la vista. La demostración de
avisos en `timing-views.mjs` usa el porcentaje para representar intensidad,
y conserva el reloj manual y los estados de las luces simuladas.

Transición y duración del ciclo declaran segundos. Prioridad declara su
intervalo 0–100. Las unidades publicadas por sensores, los controles de
tiempo existentes y el intervalo de red mantienen sus contratos. La
simulación conserva sus efectos y sus datos temporales, y la descarga
técnica de diagnóstico conserva los enteros. El backend sigue
validando los mismos campos y el grafo de recursos conserva el
versionado de contenido existente.

El cambio de producción se limita a los seis módulos frontend anteriores.
Los tests de conversión viven en `tests/frontend/brightness.test.mjs`.
Las comprobaciones de borrador se añadieron a
`visual-editor-model.test.mjs`. El recorrido de laboratorio y captura
`ha-panel-brightness.mjs` usa el navegador y Core preparados por
`ha-browser.mjs`, conservando las aserciones existentes.
