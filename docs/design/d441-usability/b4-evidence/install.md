# B.4 en laboratorio

`cd11efd` es el candidato intermedio aprobado en laboratorio. El tamaño,
el SHA-256 y el alcance validado constan en el [registro del propietario](owner-results.md).

Usa una instancia aislada con luces Demo. Antes de actualizar, crea y
verifica un respaldo de Home Assistant que incluya la configuración.
Guarda también la carpeta del componente y el [ZIP aprobado de B.3](../b3-evidence/owner-results.md).

1. Coteja el SHA exacto y el SHA-256 del instalador B.4 que acompañan la
   entrega. Detén Core y sustituye la carpeta completa
   `/config/custom_components/smart_led_manager`. Conserva la ConfigEntry,
   el Store y las configuraciones de scripts y automatizaciones.
2. Inicia Core y verifica los modos y selecciones. Usa modos de prueba
   para comprobar Cancelar, Escape, foco, eliminación y avisos
   prioritarios. Si aparece un error, consulta **Ajustes → Sistema →
   Registros** y descarga el diagnóstico desde el panel.
3. Para volver a B.3, detén Core y sustituye la carpeta por el contenido
   del ZIP `482bd52`. Los modos borrados siguen ausentes al reinstalar B.3.
   Para recuperar sus definiciones, selecciones o entidades, restaura la
   copia de Home Assistant anterior a las pruebas.
4. Si vuelves a B.1 o `ea39287`, revisa también los scripts y
   automatizaciones que utilicen `brightness_pct`. Restaura sus
   versiones compatibles desde la copia cuando corresponda.
