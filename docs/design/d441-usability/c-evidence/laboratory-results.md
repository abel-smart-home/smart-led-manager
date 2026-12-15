# Laboratorio de C · Home Assistant instalado

Se ejecutaron dos entornos distintos con el componente de
`dab1c5e`. El job ordinario de Chromium usó contenedores oficiales
Core 2026.11.3 y 2026.12.2. La sonda complementaria se ejecutó en
**HAOS 18.4, Supervisor 2026.12.2 y Core 2026.12.2**, VirtualBox
7.2.0, Chrome 158.0.8127.109. La VM nueva arrancó desde la imagen
OVA oficial, SHA-256
`e46c3b9bcf437ff56e5905b29e92ebaef4a50dac376eb8d919c29fbcea33b7be`.
Se usó NAT, acceso por loopback, cuenta de prueba y navegador
desechable. Luces Demo `light.bed_light` y `light.ceiling_lights`
autorizadas en zonas separadas, `light.kitchen_lights` ajena.
No se usaron dispositivos, configuraciones ni respaldos del
propietario. [Instalación oficial en Windows](https://www.home-assistant.io/installation/windows/).

| Prueba nueva en HAOS | Resultado acreditado |
| --- | --- |
| D441-24 · Base, actualización, reversión, retorno | `ea39287 → dab1c5e → ea39287 → dab1c5e`, mismo perfil y ConfigEntry. Se compararon catálogo de zonas y modos, IDs, los seis raw, selecciones en dos zonas, preferencias y un script guardado. El mismo hash de snapshot y los bytes correctos de cada entrada frontend se confirmaron en las cuatro etapas |
| D441-10 · Seis raw | 1, 2, 127, 128, 254 y 255 intactos tras dos guardados de nombre por modo en el panel y otro reinicio de Core. La repetición completa en formulario nativo queda pendiente |
| D441-01/03/04 · Manuales y aislamiento | Base P20 ganó tras liberar manual P60. Se conservaron activación y vencimiento del ad hoc P90 y recuperó el ganador vigente al vencer. La solicitud de B y el estado de C coincidieron con el inicio |
| D441-13 · Alta con editor abierto | Dos pestañas en una sesión. El modo nuevo figura en los metadatos de las tres acciones, queda ausente del selector abierto y reabierto, aparece tras F5. Nivel C con script guardado intacto |
| D441-14 · Renombre | Renombre de zona y modo actualizó las tres etiquetas oficiales. El script conservó configuración e ID y ejecutó el modo original |
| D441-23 · Cajón estable | Se abrió la barra nativa y se capturó después de su animación en 390 × 844 oscuro. El enlace Mapa estaba presente |

[Trayectoria y manuales](evidence/haos-lifecycle.json) ·
[Seis raw](evidence/haos-raw.json) ·
[Alta en selector](evidence/haos-selector.json) ·
[Menú móvil](evidence/native-drawer-stable.png).

El respaldo de configuración y persistencia de la VM se creó con
Core detenido. Se comprobó el índice de `.storage/core.config_entries`
y se restauró su copia antes de arrancar otra vez en `ea39287`.
TAR de 8 323 584 bytes y SHA-256
`58a2c1aabfdc4e2731f2ea6c79ef7d670e7d3500c3e1f3041298128433430fd6`. Se conserva
la constancia y las huellas. La copia contenía credenciales de
laboratorio y permaneció en el disco desechable.
[Verificación de respaldo](evidence/respaldo-laboratorio.png).

La VM se apagó de forma ordenada. Se desregistró y se retiraron
su disco y la carpeta temporal. El servidor local de fixtures
se detuvo y ambos puertos quedaron cerrados. Las cinco máquinas
preexistentes se conservaron.
[Ciclo de vida](evidence/lab-lifecycle.json).

## Incidencias de preparación e instrumento

- HAOS recién instalado servía Core en el puerto 80 y redirigía
  el puerto anterior. El NAT inicialmente apuntaba a 8123. Se
  corrigió el destino dentro de la VM de laboratorio.
- La creación inicial de TAR comprimido falló por falta de
  `gzip`. Se conservó el intento y se verificó TAR sin compresión.
  La primera selección de fixtures exigía dos luces RGB. Demo
  solo requería una RGB y otra luz diferenciada. Se esperó al
  inventario completo de tres luces antes de iniciar.
- En un intento de reversión el instrumento confundió el estado
  HTTP de onboarding con la parada del transporte. Navegó antes
  de que concluyera el reinicio. Se observaron cinco
  `ERR_CONNECTION_RESET` del chunk nativo
  `frontend_latest/58234.0628d550753cd777.js` y después una
  excepción de importación. La repetición esperó dos fallos de
  transporte, el retorno de la misma ConfigEntry y el documento
  correcto. La trayectoria pasó sin esos errores. El hallazgo
  caracteriza esta sonda local. La atribución histórica remota
  de CI-01 conserva su clasificación aceptada.
- El primer recorrido de edición raw leyó el catálogo antes del
  guardado confirmado y devolvió una excepción `Object` de
  DevTools. La variante aislada posterior esperó el regreso a la
  lista, la revisión aplicada y el nombre persistido. Pasaron
  todos los valores y los 12 guardados, con reinicio posterior.
- La sonda reside fuera de las pruebas oficiales y usa solamente
  una instancia desechable con el nombre, UUID y puerto
  verificados. El workflow, sus aserciones y el componente se
  conservan. [Sonda](probes/haos-integral.mjs).

El laboratorio no acredita entrega física, emisiones Zigbee,
voz por Alexa ni el comportamiento del puente real. El inventario
completo, la recarga nativa de todas las mutaciones en .11.0,
.11.2 y .12.0, las pruebas físicas y las demás variantes
pendientes se identifican en la matriz. [Matriz de C](acceptance-matrix.md).
