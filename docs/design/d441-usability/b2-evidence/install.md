# Instalar y revertir B.2 en laboratorio

Utiliza una instancia de prueba y luces Demo. Conserva una copia de
Home Assistant y el instalador aprobado de B.1 antes de cambiar Core.

1. Detén Core y guarda la carpeta `/config/custom_components/smart_led_manager`.
2. Extrae el ZIP de laboratorio `Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.2_a9d9b3e.zip`.
   Reemplaza la carpeta completa del componente. Mantén la
   ConfigEntry y `.storage` para comprobar la compatibilidad del catálogo.
3. Inicia Core. Abre las opciones de Smart LED Manager y comprueba los
   modos y reglas. Las acciones existentes conservan su brillo técnico.
4. Para volver a B.1, restaura la carpeta correspondiente al ZIP
   `Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.1_a19c02e.zip` con Core
   detenido. Si se guardaron acciones de laboratorio con
   `brightness_pct`, restaura también las automatizaciones y scripts
   de la copia inicial antes de iniciar Core.

La copia de B.1 debe tener SHA-256
`500efb2a7a8fb1215d0425239b4bcaada6d18d3a18b5ad0d6e0413313299d043`.
B.2 es el candidato aprobado en HAOS VirtualBox. El propietario
mantiene su instalación física de B.1. [SHA y verificación](owner-results.md).
