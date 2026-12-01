# Validación de avisos temporales D.2 en HAOS VirtualBox

**Pendiente de validación práctica y visual por el propietario.** Las
comprobaciones de CI usan Core desechable, estados inyectados y luces Demo.

- **Versión** · `0.1.0-alpha.3`
- **SHA instalable** · `c0fb1857a7d657bed50eec78931c3848e812bdb0`
- **SHA de reversión a D.1** · `2735c9765c7c2629b8fcabb5f201b087b52b25d8`

[Código exacto D.2](https://github.com/abel-smart-home/smart-led-manager/archive/c0fb1857a7d657bed50eec78931c3848e812bdb0.zip) ·
[Código D.1 aprobado](https://github.com/abel-smart-home/smart-led-manager/archive/2735c9765c7c2629b8fcabb5f201b087b52b25d8.zip)

El ZIP de instalación directa es `Smart_LED_Manager_0.1.0-alpha.3_D.2_c0fb185.zip`.
Su SHA-256 es
`6ff5597bfc694dde41a0eab3529beaf60e1a8fd7a8b17049713958047e1089eb`.

## Instalación

1. En una copia de tu VM con HAOS, crea una copia completa desde **Ajustes →
   Sistema → Copias de seguridad** y descárgala fuera de la VM. Guarda
   también la carpeta anterior `/config/custom_components/smart_led_manager/`.
2. Abre D.1 en tu navegador habitual. Anota una zona, un modo, un aviso,
   una regla de evento y el perfil de Recuperación que quieras comprobar
   después. Guarda los borradores que quieras conservar.
3. Reemplaza toda la carpeta `/config/custom_components/smart_led_manager/`
   con la del ZIP de D.2, incluidos `manifest.json`, módulos, frontend y
   traducciones. Conserva la entrada de integración, `configuration.yaml`
   y `/config/.storage`.
4. Reinicia Home Assistant. Accede al panel desde el mismo perfil de
   navegador y haz una recarga normal de página si estaba abierta.
   Verifica las cinco tarjetas, los elementos anotados y los ajustes de D.1.
   El editor de avisos se abre desde **Iluminación inteligente →
   Notificaciones**. El editor compatible de **Mis automatizaciones**
   incluye los ajustes para las reglas de evento.

## Preparación de pruebas

Autoriza solo dos luces de laboratorio o Demo. Puedes usar Sala y Cocina y
asignarles una iluminación habitual distinta. Crea un aviso de prueba de
10 s y prioridad 70 para ambas luces, y otro de prioridad 90 para Sala.
Selecciona **Pausar y continuar después** con cinco minutos de espera
adicional si el caso lo pide. El límite absoluto será de 310 s desde que
se active. Para acortar una prueba de caducidad, selecciona 1 minuto.

La demostración del editor usa **Simular aviso**, **Avanzar 1 s**,
**Interrumpir Sala**, **Desconectar Cocina** y **Avanzar hasta caducidad**.
Para un envío explícito, guarda el aviso de prueba y usa **Probar en las
luces** con sus destinos autorizados. Consulta **Configuración →
Diagnóstico → Ejecuciones temporales por luz** y pulsa **Actualizar**.
Anota qué comprobaste en simulación y qué observaste en la VM.

## Casos D2-01 a D2-10

| Caso | Qué comprobar | Resultado esperado |
| --- | --- | --- |
| D2-01 · Tiempo real | Abre un aviso de D.1 o deja **Continuar contando el tiempo**. Prueba 0,5 s y simula u observa una interrupción. | La duración válida se conserva. El aviso cuenta tiempo desde que se activa y vence aunque esté enmascarado. |
| D2-02 · Pausa | Simula un aviso de 10 s. Avanza 3 s, interrumpe Sala, avanza 15 s, termina la interrupción. | Sala conserva 7 s y los consume al recuperar el control. Cocina termina por separado. |
| D2-03 · Múltiples interrupciones | Activa primero el aviso superior. Inicia el de 10 s, retira el superior y vuelve a interrumpir Sala dos veces. | El saldo baja únicamente mientras el aviso es ganador lógico. La caducidad original permanece. |
| D2-04 · Caducidad | Con Sala interrumpida y Cocina desconectada, activa la pausa por indisponibilidad y avanza hasta caducidad. Luego reconecta. | Vencen ambos destinos y la reconexión deja el aviso terminado. |
| D2-05 · Dos luces | Deja correr Cocina mientras Sala está interrumpida. Vuelve a permitir Sala. | Solo Sala reanuda. El destino de Cocina, ya terminado, queda fuera de esa ejecución. |
| D2-06 · Indisponibilidad y D.1 | Compara la pausa por indisponibilidad activa e inactiva. Si puedes simular el estado de una luz de laboratorio, comprueba también **Recuperar al reconectar** desactivado. | La pausa depende de los estados ausente, `unknown` o `unavailable` que reporte HA. Con la reconexión D.1 desactivada, el retorno por sí solo no reenvía. La inyección de fallos de CI comprueba el presupuesto lógico durante fallos de entrega. |
| D2-07 · Repetición y eventos | Ejecuta el mismo aviso dos veces, cancélalo y prueba una regla de evento con un grupo de prueba. Si cambian sus miembros, observa el diagnóstico. | La repetición renueva una sola ejecución. Se conserva el desempate cuando se pausa. Los miembros que salen pierden el saldo y los nuevos se limitan al tiempo real original restante. |
| D2-08 · Recarga compatible | Activa un aviso de 60 s. Guarda una preferencia ajena, luego cambia solo el nombre del aviso. Compara su límite y saldo. Después usa la recarga manual de la integración. | Ajuste y renombre preservan la ejecución vigente y el límite original. La recarga manual finaliza el aviso. CI comprueba también el caso de recarga fallida. |
| D2-09 · Cambios funcionales | En la VM de prueba, cambia duración o color con el aviso activo. Prueba deshabilitar, eliminar y cambiar destinos. Valida guardado, Cancelar y un borrador al pulsar Inicio. | Un cambio funcional termina la ejecución activa. Cambiar solo destinos conserva la intersección autorizada. Se mantiene el ID y la validación de borradores para cambios compatibles. |
| D2-10 · Reinicio y reversión | Reinicia con un aviso activo y revisa los ajustes D.1, modos y reglas. Vuelve a D.1 y reinstala D.2 conservando el perfil de navegador. Compara las pantallas en escritorio claro y móvil oscuro. | Los avisos transitorios finalizan con el reinicio. Las definiciones y ajustes se conservan. La caché carga una sola revisión coherente del frontend. |

Registra por caso el resultado, SHA, versión de Core y evidencia. La
verificación de D.1 informa de estados reportados. La simulación y los
estados inyectados en HA corresponden a laboratorio. Las desconexiones
físicas Zigbee y los pendientes históricos conservan su registro propio.
[Plan HAOS](haos-test-plan.md).

## Reversión a D.1

1. Guarda una copia de la carpeta D.2 fuera de `custom_components` y
   restaura la carpeta del SHA aprobado D.1. Conserva los archivos de
   configuración y reinicia Core.
2. Verifica la zona, el modo activo y el perfil de Recuperación. Los
   avisos en D.1 vuelven a usar el tiempo real. Durante el ciclo de
   reversión, conserva las definiciones D.2 y comprueba la política al
   reinstalar D.2 antes de reeditarlas.
3. Si necesitas revertir también la configuración, restaura la copia
   completa desde **Ajustes → Sistema → Copias de seguridad**.

Si hay un problema, anota la hora, el ID del aviso, la luz, el ganador y
su plazo en Diagnóstico. Conserva los registros de Core para
`smart_led_manager` y `zha` cuando aplique. Si el panel queda vacío,
registra las URLs de módulos y el primer error de la consola del navegador.
