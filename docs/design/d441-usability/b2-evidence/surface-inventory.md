# Inventario anterior a B.2

La base documental `195bc91` conserva el componente de `a19c02e`.
El [contrato aprobado](../research/approved-technical-contract.md)
aplica DEC-D441-04 a 06. El panel B.1 queda fuera del cambio.

| Superficie | Contrato en la base | Cambio previsto |
| --- | --- | --- |
| Crear modo | Brillo 1–255 opcional, sin brillo al omitirlo. El panel nuevo usa 128 por su contrato propio. | Intención explícita y porcentaje sugerido si hay valor. |
| Editar modo | Brillo 1–255 sugerido por la definición, admite omitir. `turn_on` distingue Apagada. | Conservar raw, establecer porcentaje o conservar brillo de la luz. Mantener ID, zona y metadatos de interruptor. |
| Crear, editar y duplicar regla de estado | Campo de 1 a 255 con 255 histórico cuando se omite. | Dos intenciones, raw preservado cuando coincide el porcentaje y por omisión. |
| Crear, editar y duplicar regla numérica | Campo de 1 a 255, default 255. Fija se guarda en un paso, los puntos usan borrador interno. | Convertir al entrar en el borrador y conservar ese valor al editar puntos. Cancelar descarta todo el borrador. |
| Crear, editar y duplicar regla de evento | Campo 1–255, default 255. Conserva duración y temporización D.2. | Mismas intenciones que las otras reglas. |
| Acciones activate, notify, set_scene y set_manual_override | Brillo técnico con coerción histórica. `notify` usa 255 en schema y metadatos. | Campo alternativo opcional, exclusión mutua y default histórico después de validar presencia. |
| Acciones de catálogo y avisos, continua y plantillas | Usan sus definiciones o el panel. | Mantener formularios, catálogo y selectores existentes. |
| Traducciones | Tres archivos en translations. No hay `strings.json` en esta integración personalizada. | Igualar inglés, español y español latinoamericano. |

Las rutas nativas comprueban la revisión de las opciones al guardar.
Los valores vigentes pueden cambiar entre abrir y enviar el formulario.
La revisión se verifica antes de interpretar la intención y se vuelve
a comprobar al guardar, incluido el paso final de puntos y la espera de
validación de un disparador. Los datos de edición nunca pasan al catálogo.

Los selectores oficiales de número y selección permiten presentar una
intención y un campo sugerido en el mismo paso. El selector compuesto
fue considerado. Su elección de ramas en botones puede ocupar más
ancho y el formulario necesita seguir mostrando el porcentaje actual.
Un campo opcional sugerido con una intención separada cubre ambos fines.
El código de `ha-service-control` inicializa defaults publicados en
acciones nuevas y utiliza controles de inclusión para campos opcionales.
Las dos claves de brillo quedarán opcionales y sin defaults publicados.
[Options Flow](https://contributors.home-assistant.io/core/integrations/options-flow/) ·
[Selectores oficiales](https://www.home-assistant.io/docs/blueprint/selectors/) ·
[Editor de acciones](https://github.com/home-assistant/frontend/blob/20261125.5/src/components/ha-service-control.ts).
