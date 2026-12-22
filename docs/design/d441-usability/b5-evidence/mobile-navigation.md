# Menú de Home Assistant y borradores

El control común abre la barra lateral real mediante `hass-toggle-menu`
desde el panel personalizado. Se muestra con `narrow` o cuando Home
Assistant tiene la barra lateral en `always_hidden`. Si la aplicación ya
provee su barra lateral o usa modo quiosco, respeta ese contexto.
**Volver** e **Inicio** mantienen sus destinos dentro de Smart LED Manager.

Se inspeccionaron Core 2026.11.0, .2, .3, 2026.12.0 y .2 con los frontend
20261028.4, .6, .8 y 20261125.4, .5 respectivamente. El frontend nativo
registra sus propios editores en un módulo interno que no se expone al
panel personalizado. Se utiliza la API de navegación del navegador
para las salidas cancelables de la misma página. Tras una decisión del
usuario, el contenedor de paneles de Home Assistant recibe el destino
original. Para Atrás y Adelante se conserva el destino de historial
cuando el navegador permite identificarlo.
[Paneles personalizados](https://contributors.home-assistant.io/frontend/custom-ui/panel/) ·
[Enrutamiento](https://contributors.home-assistant.io/frontend/architecture/routing-and-panels/) ·
[Evento de navegación](https://developer.mozilla.org/en-US/docs/Web/API/Navigation/navigate_event).

El diálogo existente permite seguir editando, descartar o guardar y
salir. Guardar y salir espera la revisión aplicada y el recibo. Si el
navegador no permite cancelar la navegación interna, el panel conserva
el borrador y los recibos pendientes en memoria hasta regresar a la misma
página de Home Assistant. Cuando una operación ya se envió, la navegación
permite regresar a comprobar su recibo. La sesión está acotada al documento,
origen, usuario administrador, conexión y ConfigEntry. Un cambio de identidad
limpia el estado anterior. Las mutaciones enviadas se reconcilian con su ID.

F5 y otras salidas de documento usan el aviso nativo del navegador cuando
está disponible. Recargar después de aceptar ese aviso, cerrar la aplicación
o perder la página elimina el contexto en memoria. Los editores nativos
de scripts y automatizaciones mantienen sus propias protecciones.
