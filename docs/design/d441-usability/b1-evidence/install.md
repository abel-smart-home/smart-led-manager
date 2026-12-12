# Instalar y revertir B.1 en laboratorio

Use exclusivamente una instalación de laboratorio. Antes de probar,
cree un respaldo de Home Assistant y anote qué versión del complemento
está instalada. Conserve el archivo de instalación que está usando y
confirme que puede recuperar el respaldo.

1. Detenga Core y copie la carpeta actual
   `/config/custom_components/smart_led_manager` a un lugar de respaldo.
2. Extraiga el ZIP de B.1. Sustituya la carpeta completa
   `/config/custom_components/smart_led_manager` por la que lleva el
   ZIP. Conserve `configuration.yaml` y los archivos de `.storage`
   para preservar la entrada y su configuración.
3. Inicie Core. Abra el panel desde la misma barra lateral y con una
   recarga normal del navegador. Compruebe que siguen apareciendo sus
   zonas, modos y avisos. Use luces Demo y siga las
   [comprobaciones parciales](acceptance-results.md).
4. Para revertir, detenga Core, restaure la carpeta de componente del
   respaldo o la del instalador aprobado `ea39287` e inicie Core.
   Si también desea deshacer las ediciones del catálogo hechas durante
   la prueba, restaure el respaldo de Home Assistant creado al inicio.

El artefacto inicial de laboratorio
`Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.1_a19c02e.zip` corresponde
al candidato intermedio aprobado que ya utiliza el propietario.
Su SHA-256 es
`500efb2a7a8fb1215d0425239b4bcaada6d18d3a18b5ad0d6e0413313299d043`.
El respaldo aprobado anterior es
`Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip` con SHA-256
`016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da`.
