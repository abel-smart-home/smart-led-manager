# Instalar B.5 en un laboratorio aislado

El propietario aprobó `dab1c5e` en HAOS VirtualBox y celular. Es el
candidato intermedio de laboratorio, versión `0.1.0-alpha.3`.
[Identidad del ZIP y resultados](owner-results.md).

1. Haz un respaldo verificable de Home Assistant con su configuración y
   persistencia. Conserva el ZIP anterior `cd11efd`.
2. Coteja el SHA exacto y el SHA-256 del ZIP B.5 con el informe. Detén Core,
   reemplaza la carpeta completa `/config/custom_components/smart_led_manager`
   con la del archivo y vuelve a iniciar Core.
3. Comprueba que conservas los modos, zonas, avisos y preferencias. Prueba
   el menú lateral en una pantalla estrecha y las opciones del editor
   nativo desde una segunda pestaña si tienes un borrador.
4. Para volver a B.4, detén Core y sustituye la carpeta por la del ZIP
   `cd11efd`. Para recuperar definiciones, selecciones o entidades eliminadas
   durante pruebas, restaura el respaldo anterior de Home Assistant.
   Si vuelves a B.1 o `ea39287`, revisa también los scripts que usan
   `brightness_pct`.

[Candidato B.4 aprobado](../b4-evidence/owner-results.md).
