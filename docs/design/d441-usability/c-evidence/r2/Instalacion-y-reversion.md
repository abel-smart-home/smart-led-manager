# Instalación de revisión en HAOS VirtualBox

Usa este candidato para la auditoría en una VM de pruebas. SHA completo `e18bdc14735d52d5b8c6e1c6687395e2400c071c`. Árbol del componente `7921a73f24dad8ee8c368c8529464283af7fa0a6`. La versión visible sigue siendo `0.1.0-alpha.3`.

Usa el archivo ya entregado `Smart_LED_Manager_0.1.0-alpha.3_C.2-R.2_e18bdc1.zip`. Su verificación se publica como [integridad y CRC por archivo](integridad-instalador.json).

- SHA-256 del ZIP `c0d5b9475a64cdc8041c1b4193d1423cf03958e391609867826f3df7d905378a`
- CRC-32 del ZIP `ac31fd24`
- Tamaño `548203` bytes
- 48 archivos verificados contra Git

## Instalación

1. En la VM de pruebas, crea y descarga un respaldo de Home Assistant. Conserva también fuera de `custom_components` una copia de la carpeta actual `smart_led_manager` y el ZIP de la versión anterior. [Documentación de copias de seguridad](https://www.home-assistant.io/common-tasks/general/#backups).
2. Comprueba el SHA-256 del ZIP en Windows con `Get-FileHash -Algorithm SHA256 .\Smart_LED_Manager_0.1.0-alpha.3_C.2-R.2_e18bdc1.zip`. Extrae el ZIP.
3. En la carpeta de configuración de Home Assistant, sustituye la carpeta completa `custom_components/smart_led_manager` por la del ZIP. Conserva `.storage`, la entrada de integración, tus scripts, automatizaciones y el resto de la configuración.
4. Reinicia **Home Assistant Core** para que cargue los archivos del candidato. En Smart LED Manager, comprueba que siguen tus modos, zonas, reglas y avisos. La recarga normal de la página basta para volver a abrir el editor.
5. Crea un modo de prueba en una zona Demo. Comprueba que Cancelar conserva el modo y que la eliminación confirmada muestra «Modo retirado de la configuración actual» y «Guardado permanente sin confirmar por Home Assistant». El aviso permite seguir utilizando el panel de inmediato. Para verificar la persistencia durante la auditoría, reinicia Core aparte y comprueba que el modo de prueba continúa ausente.

Consulta **Ajustes → Sistema → Registros** si el editor no carga o si el resultado es incierto. Para este caso interesan las entradas de Smart LED Manager y cualquier error de Core al escribir `core.config_entries`. La inyección de errores se realizó en una VM desechable y no forma parte de la prueba del propietario.

## Reversión

1. Sustituye de nuevo `custom_components/smart_led_manager` por la copia previa o por la carpeta del instalador aprobado correspondiente. Si partes del candidato histórico de C, corresponde a `dab1c5e47c059128683573c060bcf80fa783e8ba`.
2. Reinicia Core y verifica el panel y el catálogo. La reversión del código conserva la configuración vigente. Si también necesitas recuperar los datos anteriores a una eliminación efectivamente persistida, usa la copia de seguridad que guardaste en el paso 1 y verifica los cambios posteriores antes de restaurarla.
