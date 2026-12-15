# Laboratorio B.3 — Instalar y revertir

Usa una instancia de laboratorio con dos luces Demo administradas y
una tercera fuera de la lista de Smart LED Manager. Conserva una
copia completa de Home Assistant y el [ZIP de B.2 aprobado](../b2-evidence/owner-results.md).

1. Verifica que el SHA completo y SHA-256 del ZIP de B.3 coincidan
   con el [candidato aprobado](owner-results.md). Detén Core y guarda la carpeta
   `/config/custom_components/smart_led_manager`.
2. Extrae el ZIP. Sustituye esa carpeta completa con la versión
   del ZIP. Conserva las configuraciones, la ConfigEntry y
   `.storage`. Inicia Core y abre Smart LED Manager.
3. En **Configuración → Diagnóstico**, activa un manual de prueba
   desde la acción nativa y usa **Liberar control manual** en la luz
   correspondiente. Comprueba el estado actualizado y la segunda
   luz. Consulta **Ajustes → Sistema → Registros** si hay un fallo.
   Descarga el diagnóstico desde el panel al solicitar soporte.
4. Para revertir, detén Core y reemplaza la carpeta por la del
   ZIP aprobado de B.2. Revisa los cambios de estado persistido
   introducidos durante las pruebas. Para volver al estado inicial
   completo, restaura la copia de laboratorio previa. Si se vuelve
   a B.1 o a `ea39287`, restaura también los scripts o
   automatizaciones que se hayan guardado con `brightness_pct`.
