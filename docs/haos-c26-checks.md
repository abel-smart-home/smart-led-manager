# Instalar y validar Smart LED Manager C.2.6 en VirtualBox

Esta guía conserva el recorrido del SHA aprobado por el propietario.
Para probar las mejoras posteriores, usa la
[guía corta de la revisión final](haos-c26-final-checks.md).

Usa una copia de laboratorio con HAOS y Core 2026.11.3. La versión de la
integración sigue siendo **0.1.0-alpha.3**. Instala el SHA
`9aead4411229496bea0133e9a6c55da9a4d243d2`.
[Descargar el ZIP exacto](https://github.com/abel-smart-home/smart-led-manager/archive/9aead4411229496bea0133e9a6c55da9a4d243d2.zip).

## Preparar la copia

1. En **Ajustes → Sistema → Copias de seguridad**, crea una copia completa,
   descárgala a Windows y guarda el kit de emergencia si está cifrada.
   Guarda también una copia de `custom_components/smart_led_manager` en
   Windows. [Copias de seguridad de HAOS](https://www.home-assistant.io/common-tasks/os/#backup).
2. Descomprime el ZIP. En la consola de VirtualBox, en `ha >`, ejecuta
   `core stop`. Sustituye la carpeta completa
   `custom_components/smart_led_manager` por la del ZIP. Comprueba que
   contiene `manifest.json`, `frontend_assets.py`, `controllers/rgb.py` y
   `frontend/visual-editor-panel.mjs`. Conserva la entrada de la integración
   y deja `.storage` y `configuration.yaml` intactos. Ejecuta `core start` y
   recarga la página al volver Home Assistant.
3. Usa dos luces Demo a color, con una zona y un modo por luz. Si tienes
   una tercera luz Demo, déjala fuera de Luces administradas para comprobar
   las exclusiones. Prepara los ayudantes de puerta, presencia, alarma,
   temperatura y botón. [Preparación detallada](haos-block-c-walkthrough.md#preparación).

Para volver atrás, detén Core, repón la carpeta que guardaste y vuelve a
iniciarlo. Para recuperar también los datos anteriores, restaura la copia
completa. Haz C-01 con una copia que todavía tenga una configuración B.1.
Reserva otra copia aislada para la eliminación y reinstalación de C-20.
[Restaurar una copia](https://www.home-assistant.io/integrations/backup/#restoring-a-backup).

## Primero · Actualización con la caché existente

1. Para repetir el salto original, instala C.2.5 en la copia de laboratorio
   siguiendo el mismo procedimiento y abre el panel en tu perfil habitual de
   Chrome. Entra en una zona o una regla, anota su nombre, las luces
   administradas y una preferencia guardada. Conserva ese perfil, la misma
   dirección de Home Assistant y la caché durante toda la prueba.
   [ZIP de C.2.5](https://github.com/abel-smart-home/smart-led-manager/archive/e9ac4753680f03a541483ddab43277039bb0d39e.zip).
2. Instala el SHA corregido de arriba y vuelve a arrancar Core. Abre
   `/smart-led-manager-editor` desde la barra lateral en ese mismo Chrome.
   Debes ver cinco tarjetas. Abre cada una y comprueba Inicio y Volver.
   En Configuración cambia una preferencia y prueba **Continuar editando**,
   **Descartar cambios y salir** y **Guardar y salir** como se describe abajo.
   Anota el valor confirmado y revisa la zona, la regla y las luces anotadas.
3. Pulsa **Ctrl + R** y vuelve a abrir el panel. Repite el cambio de carpeta y
   reinicio para volver a C.2.5 y luego para instalar de nuevo la corrección.
   Tras cada paso comprueba que abre el panel y que la preferencia guardada,
   la zona, la regla y las luces se conservan. Para probar una instalación
   limpia, usa una segunda copia de laboratorio con una entrada de prueba.
4. Si el panel queda vacío, abre **F12 → Consola**. Anota el mensaje, el SHA,
   la versión de Core y la hora. En **Red**, busca `.mjs`. En la revisión
   corregida, los siete módulos usan el mismo prefijo
   `/api/smart_led_manager/frontend/<huella>/`. Si puedes, captura la consola y
   las rutas sin mostrar datos privados. Revisa también **Ajustes → Sistema →
   Registros** o `core logs` y busca `smart_led_manager`.

## Grupo 1 · Navegación, configuración y borradores

- **Inicio y Volver.** Abre Luces administradas, Zonas, Modos, Iluminación
  inteligente y Configuración. Revisa también los listados, formularios,
  plantillas, el catálogo de avisos, Energía y el editor compatible. En
  cada pantalla interior, Inicio a la derecha debe llevar a las cinco
  tarjetas. Volver a la izquierda debe llevar a su sección o listado.
  El navegador conserva `/smart-led-manager-editor`.
- **Borrador.** En el editor de una zona o regla cambia el nombre y pulsa
  Inicio. Prueba **Continuar editando** y comprueba que vuelven el foco a
  Inicio y el borrador al formulario. Prueba **Descartar cambios y salir**
  y revisa que el catálogo conserva el valor previo. Con otro cambio pulsa
  **Guardar y salir** y espera **Configuración guardada** en el centro.
  La prueba de conflicto desde dos sesiones está en C-19.
- **Preferencias.** Prueba General con y sin barra lateral, entra por
  **Configuración nativa → Centro de administración**, cambia una preferencia
  y verifica el valor en ambas superficies. Restablece y descarta en
  Prioridades. Abre Recuperación, ejecuta la demostración y comprueba que
  las luces Demo no cambian. Actualiza y descarga el diagnóstico. Repite
  los casos que elijas de [C.2.1](haos-c21-checks.md), [C.2.2](haos-c22-checks.md)
  y [C.2.5](haos-c25-checks.md) bajo el nuevo SHA.

## Grupos 2–5 · Casos C-01 a C-20

Los pasos detallados siguen en la guía del Bloque C. Para esta revisión,
instala el SHA C.2.6 indicado arriba. Abre **Iluminación inteligente → Mis
automatizaciones** para el catálogo y **Configuración → Diagnóstico** para
examinar las decisiones. Tras guardar, espera la confirmación y reabre el
registro si el formulario vuelve al catálogo. [Pasos detallados por caso](haos-block-c-walkthrough.md).

| Grupo | Casos que debes registrar por separado | Qué comprobar |
| --- | --- | --- |
| 2 · Identidad y destinos | C-01, C-02, C-03 y C-04 | Actualización desde B.1 en la copia, reglas heredadas, alta/edición/duplicado/baja y deduplicación de una luz incluida también por zona. Activa un modo distinto en cada zona y comprueba su independencia. |
| 2 · Límites de autorización | C-05, C-06, C-07 y C-08 | Área y etiqueta con exclusiones, grupo transparente y variantes inseguras, todas las administradas y selección vacía. Cambia la composición de un destino con la regla activa. |
| 3 · Condiciones y horarios | C-09, C-10 y C-11 | Probar AND/OR/NOT con una fuente inválida, horario diurno y nocturno con hora local, reinicio dentro del intervalo y permanencia cancelada o recalculada. |
| 3 · Sensores y valores límite | C-12 y C-13 | Umbrales exactos, colores en puntos/rangos e histéresis con lectura no disponible y recuperación. |
| 4 · Eventos | C-14, C-15 y C-16 | Botón, cambio de estado, evento de bus, entidad de evento y disparador que tu dispositivo publique. Si no tienes el disparador, registra esa variante como pendiente. |
| 4 · Avisos y prioridades | C-17 y C-18 | Repetición y vencimiento bajo una prioridad superior. Edita una regla activa enmascarada y confirma que al liberarla solo se aplica la intención vigente. |
| 5 · Concurrencia y limpieza | C-19 y C-20 | Dos sesiones, usuario sin permiso, simulaciones sin efectos, recarga y reinicio. En la copia aislada elimina y vuelve a instalar la integración. Comprueba que el catálogo nuevo empieza vacío y que no quedan tareas ni órdenes antiguas. |

Las variantes de calendario, borradores y filtros incompatibles se ejecutan
también en CI. Marca **Parcial** si la interfaz de HA o el equipo disponible
solo permite una parte. Para diagnósticos, compara **Ganadoras por luz**
con **Órdenes pendientes**, **Intenciones retenidas**, **Recuperaciones en
curso** y **Luces no disponibles**. Una intención puede quedar retenida con
cero órdenes pendientes.

## Grupo 6 · Casos U-01 a U-06

| Caso | Recorrido | Entorno |
| --- | --- | --- |
| U-01 | Crea, edita, guarda y descarta una configuración. Usa Inicio y Volver al menos una vez. | HAOS VirtualBox |
| U-02 | Crea Cine y Lectura. Alterna los modos de una zona mientras otra sigue con su propio modo. Si los expones por voz, repite la selección desde Alexa. | VirtualBox para zonas y selectores. Matter Hub y Alexa para la variante de voz. |
| U-03 | Simula la temperatura. Después cambia el sensor o el ayudante y observa los límites y la interpolación. | VirtualBox. Registra la comprobación en Zigbee aparte si usas una luz real. |
| U-04 | Crea un aviso y ejecuta la acción **Ejecutar aviso guardado** desde una automatización. Renómbralo, guarda, recarga la página del editor y comprueba la referencia. | VirtualBox. Usa una luz Zigbee para comprobar entrega física. |
| U-05 | Superpón aviso, regla y modo en una luz. Cambia la intención inferior durante el aviso. Al vencer debe volver la intención vigente. | VirtualBox para el arbitraje. Una luz Zigbee para el resultado físico. |
| U-06 | Reinicia con configuración guardada y un aviso temporal activo. Revisa catálogos, entidades, horario activo y ausencia del aviso anterior. | HAOS VirtualBox. Repite el resultado físico aparte si corresponde. |

Para regresiones de [C.2.3](haos-c23-checks.md) y [C.2.4](haos-c24-checks.md),
repite una plantilla numérica, una de estado con espera al finalizar, un
horario sin sensor y una regla por condiciones. En avisos, revisa simulación,
prueba explícita y recuperación de la intención vigente tras el vencimiento.

## Registro por entorno

| Entorno | Alcance y estado |
| --- | --- |
| CI Linux y navegador en Core | Comprueban integración, configuraciones, seguridad de destinos, vencimiento, permisos, concurrencia, traducciones y vistas. El resultado está en el plan de pruebas. |
| HAOS VirtualBox del propietario | Aprobados C-01–C-20, U-01–U-06, navegación, revisión visual y las seis comprobaciones de actualización para el SHA de esta guía. [Registro](haos-test-plan.md#cierre-de-c26-en-virtualbox). |
| Una luz Zigbee | Repeticiones físicas de C-12, C-13, C-17, C-18 y C-20 cuando proceda. Registra el envío/recepción y la recuperación física por separado. |
| Dos controladores Zigbee | M-06 sigue pendiente. Repite las variantes físicas con varias zonas o cambios de destino de C-04 y C-08. |
| Matter Hub o Alexa | Comprueba exposición opcional, selección y estado de los interruptores donde ya los uses. El alcance parcial de pruebas anteriores conserva su registro. |

Anota el SHA, Core, fecha y hora local, caso, entorno, qué comprobaste y el
resultado **Aprobado**, **Parcial**, **Fallido** o **Pendiente**. Si hay un
error, consulta **Ajustes → Sistema → Registros** y busca `smart_led_manager`.
También puedes usar `core logs` en la consola. Anota si se conservó el
borrador. Comparte registros o diagnósticos con los datos privados ocultos.
[Plan y resultados históricos](haos-test-plan.md).
