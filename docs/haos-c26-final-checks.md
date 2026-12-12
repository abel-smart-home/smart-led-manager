# Probar los ajustes finales de C.2.6 en VirtualBox

Esta guía conserva los seis casos aprobados en el SHA indicado. Para la
corrección de Kitchen Window, sigue la
[comprobación corta de selectores](haos-c26-state-checks.md).

Usa tu copia de laboratorio con Core 2026.11.3. La versión sigue siendo
`0.1.0-alpha.3`. Instala el SHA
`20912ce42f62552068a4ebf5cd2367c416acabed`.
[Descargar el ZIP de este SHA](https://github.com/abel-smart-home/smart-led-manager/archive/20912ce42f62552068a4ebf5cd2367c416acabed.zip).

En **Ajustes → Sistema → Copias de seguridad**, crea y descarga una copia
completa. Guarda también la carpeta anterior de
`custom_components/smart_led_manager`. Desde la consola de VirtualBox,
usa `core stop`, reemplaza esa carpeta por la del ZIP y usa `core start`.
Conserva la entrada, los ajustes de Home Assistant y el navegador habitual
con su caché. Para volver al SHA validado repón la carpeta anterior con
Core detenido. La copia completa permite restaurar también la configuración
anterior. [Pasos de instalación y recuperación](haos-c26-checks.md#preparar-la-copia).

## Casos de esta revisión

| Caso | Qué hacer y qué observar |
| --- | --- |
| UX-01 · Acceso directo | Desde **Iluminación inteligente → Regla avanzada**, confirma que se abre el editor de **Regla continua** y empieza con una condición. Guarda una regla de prueba deshabilitada, espera **Configuración guardada** y vuelve a abrirla desde **Mis automatizaciones**. Comprueba que una regla de sólo horario sigue abriendo **Horarios**. |
| UX-02 · Simulación | Combina una condición de puerta con una negación o un grupo «Al menos una». Pulsa **Simular las condiciones** con el valor actual y después con un valor de prueba. Comprueba que cambia el resultado de pantalla y que las luces Demo siguen igual. |
| UX-03 · Estados | Elige una puerta y comprueba **Abierta/Cerrada**. Prueba presencia o movimiento y un ayudante Lista desplegable con tus propias opciones. Al cambiar a una entidad con opciones incompatibles, el selector pide elegir de nuevo. Reabre una regla guardada y comprueba que conserva el valor. Una entidad sin lista completa ofrece **Valor personalizado**. |
| UX-04 · Disparador | Crea una regla de evento. Selecciona **Cambio de estado**, deja anterior y nuevo en **Cualquier estado** y comprueba que ambos se pueden elegir o limpiar. Prueba también un nombre propio de evento del bus. Dispara primero sin condiciones y después con una de presencia. [C-15](haos-block-c-walkthrough.md#c-15--bus-entidad-de-evento-y-descarte-irreversible). |
| UX-05 · Navegación | Desde un borrador usa **Inicio**. Al continuar, verifica que se conserva el borrador y vuelve el foco. Cambia un campo y descártalo. Repite con **Volver**. Prueba el selector con Tab y flechas en escritorio claro y revisa el formulario en móvil oscuro. |
| UX-06 · Autorización y caché | Previsualiza un grupo que incluya una luz realmente fuera de **Luces administradas**. Debe rechazarse. Recarga con **Ctrl + R** y comprueba que siguen visibles las cinco tarjetas y que la regla guardada vuelve a abrir. [C-06](haos-block-c-walkthrough.md#c-06--grupos-transparentes-e-inseguros). |

Los resultados de estos seis casos se conservan en el
[registro de los ajustes](haos-test-plan.md#validación-de-los-ajustes-finales-de-c26-en-virtualbox).
Los **29/29** casos y las **6/6** comprobaciones de actualización se conservan en su
[registro histórico](haos-test-plan.md#cierre-de-c26-en-virtualbox).
M-06 sigue pendiente con dos controladores Zigbee reales. Los avisos
temporales activos finalizan si se recarga la integración. El selector
nativo de avisos requiere recargar su página tras cambiar el catálogo.

Si falla algo, registra el SHA y el caso. Consulta **F12 → Consola** y
**Ajustes → Sistema → Registros**, filtrando por `smart_led_manager`.
