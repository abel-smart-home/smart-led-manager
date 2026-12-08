# D.4.4.1 · Requisitos preliminares de usabilidad

Estas propuestas surgieron en la validación física de D.4.4. El
propietario aprobó las mejoras de UX-01 y UX-02 como objetivos,
reportó UX-03 para investigación y solicitó el acceso directo de
UX-04. **D.4.4.1 sigue pendiente de una revisión de diseño y de
autorización formal de alcance e implementación.** Los criterios
siguientes orientan esa revisión.
[Resultados físicos](../../haos-d44-owner-results.md) ·
[Hoja de ruta](../../roadmap.md).

El objetivo es que el propietario pueda configurar y operar las
tiras desde los controles gráficos. El diseño preservará **Luces
administradas**, **Zonas**, **Modos de iluminación**, **Iluminación
inteligente** y **Configuración**. Las mejoras se estudiarán dentro
de esas cinco secciones. Las maquetas definitivas, cambios de
navegación y decisiones de esquema se revisarán antes de implementar.

## UX-01 · Liberar control manual desde Diagnóstico

**Origen.** Durante la preparación del Grupo 2 la tira se quedó
morada y Diagnóstico mostró `Detected manual control light.gledopto_gl_c_007p`.
El propietario liberó la solicitud usando `smart_led_manager.set_manual_override`
con `enabled: false` para esta luz y pudo continuar. Una solicitud
residual de pruebas previas es una hipótesis. Su origen exacto y la
existencia de un defecto nuevo no se confirmaron.

**Requisito aprobado para diseño.** Incorporar **Liberar control
manual** en Diagnóstico con texto claro en español e inglés. La
operación actúa sobre el destino autorizado que la persona seleccione.
El diseño debe reutilizar la liberación existente y dejar que el
coordinador reevalúe la intención vigente.

**Criterios preliminares**

- La persona identifica la luz, el control manual vigente y el
  resultado desde Diagnóstico sin escribir YAML.
- La operación conserva los demás destinos, sus solicitudes y los
  ajustes de detección manual. Una solicitud enmascarada se libera
  únicamente para la luz elegida.
- Durante la operación se indica que está en curso. El resultado
  aparece tras confirmación del backend. Un rechazo, un guardado
  fallido o una recarga dan un mensaje comprensible y permiten revisar
  el estado real sin afirmar éxito.
- Probar una solicitud manual explícita y las detectadas que contempla
  el contrato actual, además de un aviso prioritario, destino no
  autorizado, operación repetida y fallo de persistencia.

## UX-02 · Brillo en porcentaje y unidades comprensibles

**Origen y aprobación.** El propietario aprobó presentar el brillo
como porcentaje de 0–100 % en las superficies gráficas aplicables.
Los modos ya muestran porcentajes en el panel, mientras otros
formularios como el editor avanzado de reglas aún exponen 1–255.

**Criterios preliminares**

- Inventariar el panel de modos, reglas sencillas y avanzadas,
  notificaciones, plantillas, previsualizaciones y el flujo nativo de
  opciones. Revisar además cómo se presentan las acciones en el
  editor nativo de Home Assistant y qué permite su API. Señalar por
  superficie el valor mostrado, el contrato técnico y el estado sin
  valor cuando se admita.
- Conservar los valores técnicos persistidos, las acciones YAML y la
  semántica del motor. Guardar un campo ajeno al brillo, reabrir varias
  veces o guardar sin modificar el brillo debe conservar el valor
  técnico exacto. Al cambiar el porcentaje, la conversión aprobada
  se aplica de forma consistente, con previsualización y validación.
- Diseñar y aprobar cómo se representa **0 %**. Hoy las definiciones
  de modos encendidos y reglas exigen 1–255, mientras el modelo
  interno admite otros casos. Distinguir cero, ausencia de valor
  y una intención de **Apagada**. Probar mínimos, máximos,
  valores intermedios que redondean al mismo porcentaje y guardados
  repetidos con datos anteriores.
- Revisar si otras unidades se pueden expresar con nombres claros
  sin cambiar el significado técnico. El alcance de cada parámetro
  y cualquier cambio de esquema quedan para aprobación de diseño.

## UX-03 · Actualizar selectores de modos

**Origen y estado.** El propietario reportó que el modo recién
creado apareció en el desplegable de scripts después de
**Ctrl + F5**. D.3 contemplaba recargar el editor. Falta localizar
dónde se queda desactualizado el catálogo. Esta observación es
una propuesta de investigación.

**Criterios preliminares**

- Reproducir la secuencia con editor abierto y recién abierto,
  guardado confirmado, navegación dentro de HA, recarga normal y
  Ctrl + F5. Registrar por separado el catálogo persistido, los
  metadatos que entrega HA y lo que muestra el selector.
- Revisar la actualización de metadatos de acciones que ya usa el
  repositorio y los mecanismos oficiales de Home Assistant en las
  versiones compatibles. Incluir otros selectores dinámicos
  relevantes, como zonas y avisos guardados, si comparten el recorrido.
  Las pruebas deben cubrir crear, renombrar y eliminar, conservando
  los IDs que usan las acciones existentes.
- Acordar la actualización que realmente pueda ofrecer la API y,
  si hace falta, documentar un procedimiento claro en HA. El
  diseño queda dentro de las APIs soportadas, con registro habitual
  de acciones y sin parches o interceptación global de servicios.
  [Acciones en integraciones](https://contributors.home-assistant.io/core/integrations/actions/) ·
  [API WebSocket de Home Assistant](https://contributors.home-assistant.io/core/internals/websocket-api/).

## UX-04 · Eliminar un modo desde su tarjeta

**Origen y estado.** El propietario solicitó añadir **Eliminar**
a la tarjeta de modo junto a **Activar/Desactivar** y **Editar**.
El editor ya ofrece un procedimiento de eliminación que debe
reutilizarse. Se revisará el diseño del acceso directo.

**Criterios preliminares**

- La confirmación identifica el nombre y zona del modo y advierte
  que scripts y automatizaciones pueden conservar referencias al
  identificador. Las rutinas de Alexa y las acciones externas se
  mantienen bajo control del propietario.
- Cancelar conserva catálogo, elección de modo y estado. Confirmar
  reutiliza la operación autorizada y las garantías actuales de
  guardado, identidad y arbitraje. Si el modo eliminado estaba
  seleccionado, el motor libera solo esa intención y reevalúa el
  ganador. Las demás selecciones conservan su estado.
- Confirmar el resultado cuando el backend acepte y persista el
  cambio. Cubrir modo activo, inactivo, enmascarado, cambios
  concurrentes, cancelación y error de guardado. Las dependencias
  externas permanecen disponibles para que el propietario las revise.

## Orden propuesto

Revisar el diseño y acordar las pruebas de UX-01 a UX-04. Si el
propietario autoriza D.4.4.1, se propone completarla y validar su
candidato antes de iniciar las **72 horas de D.4.5**. D.4.3 sigue
aplazada, y cada etapa futura conserva su autorización independiente.
