# Aceptación de D.4.1 en laboratorio

La base aprobada es D.3.1, SHA `f49def6ca81fae05d1a665a49a5f3fc57580bb96`.
El componente aprobado por el propietario tiene SHA
`ea39287f7a8f508966c4c48f68470ad6b024684e`, versión `0.1.0-alpha.3`.
Usa `Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip`. Contiene los 47
archivos del componente y su SHA-256 es
`016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da`.
[Manifiesto de huellas por archivo](../SHA256SUMS_D41.txt).
El trabajo con archivos alterados se limita a copias de una VM aislada
con Core 2026.11.3 y luces Demo. [Auditoría](d41-audit.md).

**Aceptación cerrada el 6 de diciembre de 2026.** El propietario
aprobó 10 de 10 casos y la validación visual en HAOS VirtualBox
con Core 2026.12.0. Cinco casos se aprobaron en práctica y cinco
mediante revisión de evidencias.
[Resultados definitivos](haos-test-plan.md#cierre-definitivo-del-propietario-en-d41).

## Comprobaciones de Codex

| Caso | Preparación y pasos | Resultado y evidencia esperados |
| --- | --- | --- |
| D41-01 · Integridad | Cotejar remoto, PR, SHA funcional, HEAD documental, árbol Git y cada archivo del ZIP aprobado. Conservar SHA y copia compatible. | El árbol de partida coincide con lo aprobado y el PR permanece abierto en borrador. El manifiesto del ZIP conserva `0.1.0-alpha.3`. |
| D41-02 · Ciclo de vida | Esperar una respuesta WebSocket mientras se cancela un envío por reconexión o descarga. Interrumpir una animación y recargar durante un aviso. Forzar un fallo de registro del panel. Para cada política manual optativa, controlar el arranque de las detecciones y el bloqueo de mutación durante la descarga. | El WebSocket termina con respuesta o error controlado. El coordinador libera sus tareas. Las detecciones pendientes quedan descartadas y las operaciones ya admitidas terminan antes de cargar el sucesor. |
| D41-03 · Entity Registry | Crear el modo con interruptor. Guardar `mode_id`, `unique_id`, `entity_id`, nombre y aliases. Personalizar en Home Assistant, deshabilitar y volver a habilitar. Activar, guardar un script con la acción nativa de Smart LED Manager, eliminar el modo y reiniciar. Repetir con el mismo nombre y con un modo sin interruptor. | Se conserva identidad al deshabilitar. Tras eliminar, desaparecen la fila activa y la solicitud. El modo nuevo recibe otro ID estable y otro `unique_id`. La acción nativa del script retiene el ID anterior y falla de forma controlada. |
| D41-04 · Destinos | Administrar solo dos Demo y dejar una tercera fuera. Enviar destinos inexistentes, ajenos, de otros dominios y de otras zonas al backend. Enviar grupo anidado, duplicados, grupo con miembro ajeno y ciclo. Probar flujos nativos y cambio de membresía. Revisar también el catálogo alterado y solicitudes inválidas con las pruebas de persistencia. | Servicios, administración WebSocket y flujos nativos protegen la lista. El grupo autorizado se deduplica y un grupo inseguro se rechaza. La luz ajena queda intacta. |
| D41-05 · Store | En una copia aislada, probar archivo ausente, vacío, ilegible por sintaxis, truncado, envoltorio incompatible y una lista mixta. En la suite, interrumpir el reemplazo del archivo temporal después de escribirlo. Repetir mediante la acción nativa y comprobar la lectura después de reiniciar. | Core conserva el JSON con sintaxis dañada para recuperación. El envoltorio incompatible da un error controlado. La restauración filtra registros dañados o no autorizados. Si falla la escritura, la acción da un error, el archivo anterior queda intacto y un reintento explícito puede confirmar el guardado. |
| D41-06 · Instalación limpia | Arrancar con configuración nueva, instalar el ZIP, añadir la integración y dos Demo. Probar teclado, cinco tarjetas, dos zonas, Encendida, Apagada, ayudante, aviso, script nativo, prioridad y retorno al apagado. Cerrar el panel antes de quitar la entrada desde Integraciones. Reiniciar, recargar, eliminar y reinstalar. | El catálogo limpio empieza vacío y la reinstalación obtiene otra ConfigEntry, sin modos ni reglas anteriores. Los errores esperados aparecen de forma controlada. |
| D41-07 · Actualización y reversión | Registrar luces, zonas, reglas, modos seleccionados, IDs, interruptores, personalizaciones, scripts, avisos, recuperación y preferencias del panel antes de instalar el candidato. Repetir desde alpha.2 histórica cuando la revisión funcione en el Core de laboratorio. Para revertir, restaurar juntos componente y configuración compatible. | El candidato conserva los datos válidos y los identificadores. Las pruebas con versiones históricas tienen evidencia propia. El ensayo D.3 usa copias compatibles separadas porque D.3 desconoce Apagada. |
| D41-08 · Estabilidad | Alternar Encendida, Apagada, Parpadeo y Pulso, con avisos de prioridad mayor y menor. Enmascarar, reanudar y dejar caducar absolutamente un aviso. Recargar durante animaciones, simular indisponibilidad y probar recuperación activa e inactiva y verificación de reportes. Mantener una segunda zona encendida. | Se conservan los límites, las órdenes obsoletas desaparecen, el panel responde y la segunda zona permanece independiente. El registro indica órdenes, intervalo, recargas, tareas y errores. |
| D41-09 · CI y revisión visual | Ejecutar la matriz Linux, Ruff, pytest con ramas, frontend, Chromium, `browser_update`, Hassfest y HACS/Marketplace. Abrir escritorio claro y móvil oscuro, comparar tarjetas y editor con las referencias aprobadas, y comprobar el foco de teclado. | Los registros enlazan los trabajos y su métrica. Las capturas corresponden al Core y revisión indicados. |
| D41-10 · Pendientes | Revisar el inventario histórico y asignar cada comprobación a su etapa. Preparar respaldo, instalación, diagnóstico, reversión y criterios de parada para la tira física. | El propietario recibe la guía de D.4.2. Las pruebas físicas, externas y de 72 horas conservan sus estados hasta que se autorice su ejecución. |

## Equivalencias con la solicitud

La sección 14 de la solicitud archivada enumera diez identificadores
explícitos. La tabla conserva esos diez y da una fila propia a cada
comprobación transversal pedida en la revisión. Las filas adicionales
referencian el alcance comprobable sin asignar IDs históricos nuevos.

| Caso de origen | Evidencia y expediente actual | Comprobación pendiente o parcial |
| --- | --- | --- |
| D41-01 · Integridad de la base aprobada e inventario | D41-01 y manifiesto del ZIP actual | Aprobada en práctica |
| D41-02 · Ciclo de vida, concurrencia, cancelación y recarga | D41-02 y OBS-D41-01 | La atribución de cambios físicos sigue en el plan histórico |
| D41-03 · M-10 y Entity Registry | D41-03 y recorrido de scripts con ID estable | Aprobada en práctica. Un script que apunta a un `entity_id` reutilizado tiene la semántica nativa de Home Assistant |
| D41-04 · M-15 y autorización de destinos | D41-04 y laboratorio de Demo, flujos, servicios y WebSocket | Aprobada por evidencia de laboratorio. Las variantes físicas históricas conservan su etapa |
| D41-05 · Almacenamiento corrupto y recuperación | D41-05 y laboratorio de cuarentena y restauración | La inyección de fallos queda acreditada técnicamente |
| D41-06 · Instalación limpia | D41-06 y OBS-D41-03, instalación directa del ZIP final | Aprobada por evidencia |
| D41-07 · Actualización y reversión compatible | D41-07, migración histórica alpha.2 y reversión con copias compatibles | La matriz completa de migraciones históricas corresponde a RC |
| D41-08 · Estabilidad y regresiones en VirtualBox | D41-08, prioridades Demo y CI | La prueba prolongada de 72 horas corresponde a D.4.5 |
| D41-09 · Matriz completa de CI y revisión visual de regresión | D41-09, CI de Linux y evidencias visuales | Validación visual del propietario aprobada |
| D41-10 · Consolidación de pendientes y preparación de la instalación física | D41-10, inventario por etapa y guía de D.4.2 | Autorización independiente antes de iniciar D.4.2 |
| Escritura interrumpida, solicitada en OBS-D41-04 | D41-05, reemplazo atómico y respuesta de la acción | Fallo inyectado y verificado, sin corte físico de energía |
| Eliminación normal y simultánea, solicitada en OBS-D41-02 | D41-06, D41-F06 y evidencia separada por ruta | Incidencia del frontend nativo conservada en el historial |

## Recorrido práctico del propietario con dos luces Demo

### Preparar la VM

1. Usa una VM de pruebas con Core `2026.11.3`. Crea y descarga una copia
   de seguridad desde **Configuración → Sistema → Copias de seguridad**.
   Guarda aparte la carpeta anterior de Smart LED Manager, junto con
   la configuración que le corresponda.
2. Comprueba la huella del ZIP, descomprímelo y sustituye la carpeta
   completa `/config/custom_components/smart_led_manager`. Reinicia
   Core. En **Dispositivos y servicios**, añade Smart LED Manager si la
   VM todavía tiene el catálogo vacío y autoriza únicamente dos luces
   Demo RGB. Si ya hay una ConfigEntry de pruebas, ábrela y conserva su
   configuración. Usa nombres de prueba distintos de los existentes.
3. Abre el panel y verifica las cinco secciones. Pulsa Tab para confirmar
   que ves el foco. Elige una luz como **Sala** y otra como **Cocina**.
   Abre los controles nativos de ambas en Home Assistant para ver su
   estado y color durante el recorrido.

### Crear los ejemplos

| Elemento | Valores de prueba |
| --- | --- |
| Zonas y ayudante | En **Zonas**, crea «Sala D41» y «Cocina D41», con una luz Demo cada una. En **Configuración → Dispositivos y servicios → Ayudantes**, crea un **Interruptor** llamado «Presencia D41». Déjalo apagado. |
| Cine D41 | En **Modos de iluminación**, crea un modo Encendida para Sala. Usa azul `#0050FF`, brillo 35 %, efecto fijo y prioridad 60 en **Opciones avanzadas**. |
| Apagado D41 | Crea otro modo de Sala. Selecciona **Estado de la iluminación → Apagada** y prioridad 60. |
| Cocina D41 | Crea un modo Encendida para Cocina con blanco cálido `#FFCE80`, brillo 25 %, efecto fijo y prioridad 60. Actívalo y déjalo seleccionado. |
| Presencia verde D41 | En **Iluminación inteligente**, crea una regla continua en el editor avanzado. Usa la condición **Estado**, el interruptor «Presencia D41» y el estado **Encendido**. Selecciona solo Sala, verde `#00B446`, brillo 45 % y prioridad 40. Déjala habilitada. |
| Aviso rojo D41 | En **Iluminación inteligente → Notificaciones**, crea un aviso para Sala, rojo `#FF1E00`, brillo 80 %, efecto fijo, 8 segundos y prioridad 90. Usa **Continuar contando el tiempo**, con permiso para encender la luz apagada. |

Guarda cada elemento y espera la confirmación. Para comprobar el
descarte, cambia el nombre de Cine temporalmente, pulsa **Inicio**,
descarta el borrador y vuelve al modo. Debe conservar su nombre guardado.

### Ejecutar y registrar

1. **Prioridades.** Enciende «Presencia D41». Sala debe pasar a verde.
   Activa «Cine D41» y comprueba que pasa a azul. Activa «Apagado D41».
   Sala debe apagarse, con la regla verde aún activa y enmascarada.
2. **Aviso temporal.** En el aviso guardado pulsa **Probar en las luces**
   y confirma. Sala debe encenderse en rojo durante unos 8 segundos y
   volver a apagarse. Cocina debe conservar su luz cálida en todo
   momento. Si necesitas más tiempo para observar, repite con un aviso
   de 15 segundos y anota ese cambio.
3. **Recarga y reinicio.** En **Dispositivos y servicios → Smart LED Manager**,
   recarga la integración y vuelve al panel. Reinicia Core desde
   **Configuración → Sistema** y vuelve a abrir el panel. Verifica cinco
   secciones, la selección Apagado en Sala, el modo de Cocina y las
   definiciones de la regla y el aviso. Ejecuta el aviso otra vez y
   comprueba el regreso a apagado.

4. **Eliminación normal y reinstalación, solo en una VM desechable.**
   Sal del panel Smart LED Manager. Abre **Configuración → Dispositivos y
   servicios → Smart LED Manager → ⋮ → Eliminar** y confirma. Verifica
   que la barra lateral pierde la entrada y que puedes volver a Inicio
   e Integraciones. En **Entidades**, comprueba las entidades de prueba
   de Smart LED Manager. Añade nuevamente la integración con las mismas
   dos luces y comprueba que el catálogo aparece vacío y se muestran
   las cinco secciones.
5. **Criterio de aprobación.** Registra fecha, Core, SHA y resultado de
   cada paso. Comprueba el ganador en **Configuración → Diagnóstico** del
   panel y, si falla algo, guarda esa vista, los registros de Core y
   el primer error de la consola del navegador. Aprueba el recorrido
   cuando los estados y las selecciones coincidan con lo esperado.
   Después elimina los elementos «D41» de prueba y el ayudante, o
   restaura la copia de la VM. Conserva el componente y la configuración
   compatibles juntos si necesitas revertir.

Cuando una luz Demo queda en **Sin modo**, Core puede devolverle sus
valores iniciales al arrancar. Un modo **Apagada** que sigue vigente se
recupera como solicitud de apagado. Ambos recorridos se verificaron
por separado en Core 2026.12.0.
[Resultado de los reinicios](haos-test-plan.md#reinicio-de-luces-demo-en-core-2026120).

### Casos revisables por evidencias

Revisa integridad, concurrencia, M-10, M-15, Store, reversión y CI en el
informe antes de aprobarlos. La prueba de escritura y las manipulaciones
de JSON ya tienen evidencia de Codex. Para M-10, un script que usa
**Activar modo de iluminación** guarda el `mode_id` estable. Si borras
ese modo, esa acción informa que ya no existe. Un script que llama
directamente a `switch.turn_on` mediante un `entity_id` puede actuar
sobre otro interruptor si Home Assistant reutiliza esa cadena. Si
quieres repetir una operación de registro, usa exclusivamente los
modos temporales de la VM.

[Registro de pruebas](haos-test-plan.md#resultados-técnicos-de-d41) ·
[Preparación física para D.4.2](haos-d42-preparation.md).
