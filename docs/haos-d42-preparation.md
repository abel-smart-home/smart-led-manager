# Preparación para la validación física individual D.4.2

El propietario aprobó el plan D.4 el 4 de diciembre de 2026. Esta guía
prepara el trabajo en Raspberry Pi 5, Home Assistant OS, ZHA, coordinador
Sonoff Zigbee y GLEDOPTO GL-C-007P. Solo se iniciará D.4.2 cuando el
propietario autorice la etapa y apruebe el SHA que se instalará.

## Antes de instalar

1. En **Configuración → Sistema → Información** apunta las versiones de
   Core, Supervisor y HAOS. Apunta la versión instalada de Smart LED
   Manager y de su SHA si consta en la entrega.
2. En **Configuración → Dispositivos y servicios → ZHA** apunta el modelo
   exacto y el firmware informado del coordinador Sonoff. En la ficha
   del GLEDOPTO apunta firmware, modos de color y funciones que publica
   Home Assistant. Confirma que la tira de prueba es
   `light.gledopto_gl_c_007p`. Registra «no informado» para los datos
   que la instalación no muestre.
3. Crea y descarga un respaldo completo en **Configuración → Sistema →
   Copias de seguridad**. Guarda el archivo de recuperación si está
   cifrado. Conserva también el ZIP exacto del componente instalado y
   la copia de configuración compatible de esa revisión. Identifica
   ambas con fecha, versión y SHA.
4. En Smart LED Manager guarda el Diagnóstico y apunta las luces
   autorizadas, zonas, modos seleccionados, nombres y aliases, reglas,
   avisos, ajustes de Recuperación y scripts utilizados. Conserva la
   configuración existente si contiene otras luces. Si hace falta
   una configuración de pruebas separada, prepara un entorno respaldado
   antes de cambiar la lista de destinos.

## Instalar el candidato que se apruebe

El candidato de D.4.1 que espera revisión es
`ea39287f7a8f508966c4c48f68470ad6b024684e`. La entrega identifica su
ZIP y su huella. [Seguimiento de publicación](release.md#candidato-de-estabilización-d41).

1. Comprueba el SHA y el SHA-256 del ZIP aprobado para D.4.2.
   Detén Core y sustituye la carpeta completa
   `/config/custom_components/smart_led_manager`. Arranca Core y
   abre el panel Smart LED Manager con una cuenta administradora.
2. En **Configuración → Luces administradas**, autoriza explícitamente
   solo `light.gledopto_gl_c_007p` en el entorno de prueba. Conserva
   las demás luces fuera de las operaciones de esta ronda. Si una zona
   o regla existente impide reducir la lista, usa una configuración de
   prueba separada y conserva el respaldo anterior.
3. Conserva los ajustes predeterminados del candidato al iniciar el
   recorrido. Usa una sola zona de prueba, un modo Encendida de brillo
   moderado y un modo Apagada. Comprueba el estado visual y el estado
   que publica ZHA. Apunta el intervalo de comunicación, la transición
   y las opciones de recuperación realmente configuradas.
4. Comprueba que se cargan las cinco tarjetas, que ambas selecciones
   funcionan y que apagar la tira desde el modo equivale al estado
   `off` reportado por Home Assistant. En Diagnóstico comprueba el
   ganador y la ausencia de órdenes pendientes después de estabilizarse.

## Evidencia y criterios de parada

- Registra fecha y hora, SHA, versiones, caso, paso, ganador lógico,
  estado reportado y lo que viste en la tira. Para comprobar recuperación
  registra los tiempos de Home Assistant y si observaste una actuación
  física, incluyendo cualquier diferencia entre ambos.
- Guarda **Smart LED Manager → Configuración → Diagnóstico**, las trazas
  de automatizaciones o scripts y las líneas relevantes de
  **Configuración → Sistema → Registros** de Smart LED Manager y ZHA.
  Elimina credenciales y datos privados antes de compartir capturas o
  registros.
- Detén el caso si se acciona un destino distinto, si la tira responde
  de forma inesperada o persistente, si el panel o Core se bloquean, si
  el respaldo deja de estar disponible o si el equipo físico muestra una
  condición anómala. Conserva la evidencia antes de repetir o reiniciar.

## Reversión

Detén Core y restaura juntos el componente y la configuración del
respaldo que corresponde a ese SHA. Inicia Core, comprueba la
ConfigEntry, ZHA, las luces, los modos, las reglas y los avisos. D.3
desconoce Apagada y puede reinterpretar su definición como un
encendido. Si el respaldo anterior es D.3, usa su copia de
configuración y su componente juntos.
[Reversión compatible en la guía D.3.1](haos-d31-checks.md#reversión-segura-a-d3).

La validación se limita a la instalación física individual después de
su autorización. El inventario indica en qué etapa se verificarán las
pruebas con un segundo controlador, voz y estabilidad prolongada.
[Pendientes consolidados](haos-test-plan.md#comprobaciones-para-d4).
