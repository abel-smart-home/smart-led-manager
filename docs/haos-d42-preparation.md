# Preparación de D.4.2 en HAOS con una tira física

El propietario autorizó D.4.2 sobre la revisión aprobada en D.4.1.
El recorrido se ejecutó en Raspberry Pi 5 con HAOS y ZHA, coordinador
Sonoff MG24 Plus y controlador GLEDOPTO GL-C-007P con una tira RGB
conectada. El inventario, la actualización desde alpha.2 y las
comprobaciones de restauración que faltan por confirmar están en la
[ficha del propietario](haos-d42-owner-results.md).
El propietario opera y observa la instalación. Codex prepara la
guía, contrasta el código y analiza las evidencias que se compartan.
ChatGPT revisa el alcance y las conclusiones.

## Instalador aprobado

| Dato | Valor |
| --- | --- |
| Versión | `0.1.0-alpha.3` |
| SHA funcional | `ea39287f7a8f508966c4c48f68470ad6b024684e` |
| Árbol del componente | `b08444002901c99b6df291627f42675ba8b7fa19` |
| Archivo | `Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip` |
| SHA-256 del ZIP | `016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da` |
| Contenido | 47 archivos bajo `custom_components/smart_led_manager`, cotejados contra Git |

[Manifiesto SHA-256](../SHA256SUMS_D41.txt) ·
[Publicación de D.4.1](release.md#candidato-de-estabilización-d41).

## Respaldo y preparación

1. En **Configuración → Sistema → Copias de seguridad**, elige
   **Crear copia de seguridad ahora → Copia manual**. Incluye la
   configuración completa de Home Assistant y los datos, carpetas y
   aplicaciones que necesites para recuperar el funcionamiento habitual.
   Pon a la copia un nombre como «Antes de D42» y espera su finalización.
2. Abre los detalles de la copia y descárgala a otro equipo. Comprueba
   que figura completa, que el fichero existe y que puedes volver a
   localizarlo. Conserva allí también el kit de emergencia si la copia
   está cifrada. Registra en la ficha que dispones de ambos. Las claves
   y el fichero de copia quedan bajo tu control. La comprobación de
   disponibilidad del respaldo se hace sin restaurarlo sobre una
   instalación en uso. [Copias y restauración en Home Assistant](https://www.home-assistant.io/common-tasks/general/backups/).
3. Si Smart LED Manager ya está instalado, guarda también su carpeta
   completa `/config/custom_components/smart_led_manager` fuera de
   `custom_components`. Relaciona esa carpeta, el respaldo compatible,
   la fecha y el SHA anterior si lo conoces. Desde **Smart LED Manager →
   Configuración → Diagnóstico**, descarga una copia y apunta luces,
   zonas, modos seleccionados, reglas, avisos y preferencias.
4. En la ficha de la luz de **ZHA**, confirma el identificador real.
   `light.gledopto_gl_c_007p` es el previsto. En
   **Herramientas para desarrolladores → Estados** consulta los
   atributos publicados. Anota qué canales están conectados según
   tu instalación y registra «no informado» para datos desconocidos.
   [Información y diagnóstico de ZHA](https://www.home-assistant.io/integrations/zha/#reporting-issues).
5. Anota qué automatizaciones, scripts y controles externos pueden
   ordenar sobre esa luz. Pausa temporalmente solo los que puedan
   interferir. Conserva su estado previo para devolverlo al final.
   Alexa y Matter Hub se anotan como posibles interferencias.
6. Abre la luz física desde la ficha de ZHA. Comprueba encendido,
   apagado y un brillo medio desde sus controles nativos y verifica
   lo que ves. Si ya falla el control nativo, guarda la evidencia y
   detén D42-01 antes de instalar o cambiar opciones.
7. Confirma que el instalador local tiene la huella indicada. En
   Windows, desde la carpeta del ZIP puedes usar:

   ```powershell
   Get-FileHash -Algorithm SHA256 -LiteralPath 'Smart_LED_Manager_0.1.0-alpha.3_D.4.1_ea39287.zip'
   ```

Si la entrada existente autoriza otras luces, revisa antes del
recorrido qué reglas y zonas las usan. Si restringir la entrada
retiraría destinos de uso habitual o deja definiciones inválidas,
pausa D42-01 y acuerda con el propietario cómo aislar la prueba con
respaldo. Se utiliza una sola ConfigEntry y se elige la luz confirmada
en cada acción, zona, regla y aviso. Los grupos, áreas y la opción
**Todas las luces administradas** quedan fuera de esta ronda.

## Instalación nueva o actualización

1. Descomprime el ZIP en tu equipo. Confirma que la carpeta
   `custom_components/smart_led_manager` contiene `manifest.json`,
   los módulos, `frontend` y `translations`. Programa la intervención
   en un momento en que se pueda detener Core.
2. Usa el método local de archivos que ya tengas disponible y una
   vía de control de HAOS que funcione con Core detenido, como la
   consola local. Detén Core con `ha core stop`. Si ya hay una
   carpeta del componente, conserva la copia del paso anterior y
   aparta la carpeta vieja. Coloca la carpeta **completa** del ZIP
   en `/config/custom_components/smart_led_manager`. Comprueba que
   `manifest.json` queda directamente dentro de esa carpeta y
   arranca Core con `ha core start`. Conserva la ConfigEntry y los
   archivos de configuración de Home Assistant.
   [Consola local de HAOS](https://www.home-assistant.io/common-tasks/os/#home-assistant-via-the-command-line).
3. **Instalación nueva.** En **Configuración → Dispositivos y servicios →
   Integraciones → Añadir integración**, busca **Smart LED Manager**.
   Selecciona únicamente la luz GLEDOPTO confirmada y termina el alta.
   **Actualización.** Abre la entrada ya existente y confirma que carga.
   Comprueba que conserva zonas, modos, reglas, avisos y ajustes previos.
   Entra en **Smart LED Manager → Luces administradas** y confirma
   la autorización prevista antes de enviar órdenes.
4. Verifica que hay una única entrada de Smart LED Manager y que el
   panel muestra **Luces administradas**, **Zonas**, **Modos de
   iluminación**, **Iluminación inteligente** y **Configuración**.
   Descarga el diagnóstico inicial. En **Configuración → Sistema →
   Registros**, revisa si aparecieron errores de Smart LED Manager o
   ZHA a partir del arranque. Continúa con el
   [recorrido D42-01 a D42-12](haos-d42-checks.md).

## Evidencia y criterios de parada

- Usa la [plantilla de resultados](haos-d42-owner-results.md) para
  registrar cada paso. La evidencia física es lo que viste en la
  tira. El ganador lógico, las llamadas de Home Assistant y lo que
  reporta ZHA se anotan por separado.
- Descarga **Smart LED Manager → Configuración → Diagnóstico**
  y conserva las líneas relevantes de **Configuración → Sistema →
  Registros**. Si se necesita diagnóstico ZHA, pide el del dispositivo
  y comparte solo los campos pertinentes. Retira credenciales, claves
  y datos domésticos de cualquier copia que vayas a compartir.
- Para el caso afectado si responde otra luz, hay un bucle, se
  bloquea Core o el panel, ZHA pierde estabilidad, hay un síntoma
  eléctrico o térmico anómalo, se afecta otro dispositivo o no
  puedes garantizar la reversión. Guarda la evidencia antes de
  repetir o reiniciar, si es seguro.
- Usa solo el medio habitual y seguro de apagar la alimentación
  del controlador para D42-11. Evita conexiones energizadas,
  conductores, cortocircuitos, desemparejar, restablecer ZHA,
  modificar firmware, apagar el coordinador o interrumpir la red.
  La corrupción de archivos y la eliminación de la ConfigEntry
  conservan sus pruebas de laboratorio.

## Limpieza y reversión

1. Apaga los ayudantes de prueba que disparan reglas. Deshabilita
   las reglas D42 y cancela los avisos vigentes con
   **Herramientas para desarrolladores → Acciones → Smart LED Manager:
   Cancelar solicitud** y el ID exacto que aparece en el diagnóstico
   descargado. Cancela también las solicitudes de acción D42 usadas
   en la guía. Si usaste control manual explícito o detectado, desactívalo
   para la luz de prueba. Libera el modo de la zona D42 con **Sin modo**.
2. Restaura los ajustes anteriores de **Prioridades**, **Control manual**
   y **Recuperación**. Recupera la selección habitual, si existía.
   Retira solo las reglas, avisos, modos, zona, ayudantes y script que
   creaste para D42. Devuelve a su estado original los controles
   externos que pausaste.
3. Verifica que ZHA y el control habitual de la luz funcionan, que el
   panel abre y que no queda ninguna solicitud D42. Registra la hora,
   el resultado y cualquier ajuste que requiera revisión.
4. Para retroceder a una revisión anterior, usa el respaldo compatible
   con esa revisión. Restaura la configuración y su componente juntos.
   Si la carpeta del componente no está en el respaldo que restauras,
   usa la copia conservada del mismo SHA y colócala completa con Core
   detenido. D.3 desconoce la semántica de **Apagada**. Para volver a
   D.3 utiliza su configuración compatible y su componente como un par.
   Verifica después Core, ZHA, la entrada y el control habitual.
   [Restaurar un respaldo](https://www.home-assistant.io/common-tasks/general/backups/#restoring-a-backup) ·
   [Reversión a D.3](haos-d31-checks.md#reversión-segura-a-d3).
