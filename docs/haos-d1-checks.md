# Prueba de Recuperación D.1 en HAOS VirtualBox

**Validación del propietario cerrada el 30 de noviembre de 2026.** En HAOS
VirtualBox con Core `2026.11.3`, aprobó 9 de los 10 casos principales,
las 2 comprobaciones complementarias de D1-04 y la revisión visual, sin
observaciones adicionales. D1-05 fue el único caso no reproducible.
El recuento fue de 0 fallidos y 0 pendientes de ejecución ordinaria en
VirtualBox. [Resultados por caso](haos-test-plan.md#resultados-del-propietario).

- **Versión** · `0.1.0-alpha.3`
- **SHA para instalar** · `2735c9765c7c2629b8fcabb5f201b087b52b25d8`
- **SHA para volver a C.2.6** · `fa0c947fa2cdc7a03214d325edef6c0348f775cf`

[Código instalable D.1](https://github.com/abel-smart-home/smart-led-manager/archive/2735c9765c7c2629b8fcabb5f201b087b52b25d8.zip) ·
[Archivo de C.2.6](https://github.com/abel-smart-home/smart-led-manager/archive/fa0c947fa2cdc7a03214d325edef6c0348f775cf.zip)

El ZIP preparado para instalación directa se llama
`Smart_LED_Manager_0.1.0-alpha.3_D.1_2735c97.zip`. Su SHA-256 es
`f253d965874d7cd3e04af54e42bd1f4daa66c3edf7b7f5f842249a6242c945c8`.

## Antes de instalar

1. En tu VM de HAOS, abre **Ajustes → Sistema → Copias de seguridad**. Crea
   una copia completa y descárgala fuera de la VM. Anota Core y la hora.
2. Con el mismo acceso a archivos que usaste para C.2.6, guarda otra copia de
   `/config/custom_components/smart_led_manager/` fuera de `custom_components`.
3. Abre C.2.6 en tu navegador habitual y anota una zona, un modo activo y una
   regla guardada para reconocerlos tras actualizar. Guarda cualquier borrador
   que necesites antes de reiniciar. Conserva el mismo perfil de navegador.

## Instalar y abrir

1. Descomprime el ZIP entregado. En el archivo de GitHub, si lo usas como
   alternativa, abre la carpeta que contiene `custom_components`.
2. En la VM, mueve la carpeta anterior completa fuera de
   `/config/custom_components/` y copia la carpeta nueva
   `custom_components/smart_led_manager` a esa misma ubicación. Sustituye
   toda la carpeta de la integración, incluidos módulos, traducciones,
   recursos del panel y `manifest.json`. Conserva `/config/.storage`,
   `configuration.yaml` y la entrada de Smart LED Manager.
3. En **Ajustes → Sistema**, reinicia **Home Assistant** y espera a que esté
   disponible. Abre Smart LED Manager desde la barra lateral. Usa una
   recarga normal de la página si ya estaba abierta.
4. Comprueba las cinco tarjetas y los elementos que anotaste. Abre
   **Configuración → Recuperación**. La primera instalación sobre C.2.6
   debe mostrar **Equilibrado**, reconexión activada y verificación desactivada.

Trabaja con dos luces de **Demo** o con una copia de la VM. Puedes usar dos
zonas de prueba y modos de brillo diferente, de modo que se distingan el
ganador vigente y el modo inferior. Registra las desconexiones con
controladores Zigbee reales en el plan físico. El panel de demostración
funciona también sin luces.

## D1-01 a D1-10

Si repites el recorrido, anota por fila el SHA, fecha, Core, resultado,
luces utilizadas y observación. El registro de la validación del propietario
incluye D1-04-A (recuperación del último modo) y D1-04-B (descarte del aviso
vencido), ambas aprobadas dentro de D1-04.

| Caso | Acción en VirtualBox | Resultado esperado y cobertura técnica |
| --- | --- | --- |
| D1-01 · Valores históricos | Después de actualizar, abre Recuperación y anota los valores. Abre también **Configuración nativa → Avanzado**. | Equilibrado, ocho reintentos adicionales, 4 min 20 s programados y esperas de 5, 5, 10, 20, 40, 60, 60, 60 s. Reconexión activada y verificación desactivada. CI comprueba la ausencia de opciones nuevas en configuraciones antiguas. |
| D1-02 · Ajustes y borrador | Cambia de perfil. En Personalizado prueba 0 y un máximo menor a la espera inicial. Activa la verificación y prueba un valor fuera de 2–20 s. Pulsa **Restablecer valores** y **Volver**, elige **Continuar editando**, luego vuelve a salir descartando. Guarda un perfil válido y abre de nuevo. Para comprobar el conflicto, cambia opciones desde la configuración nativa mientras hay un borrador abierto en el panel. | Los límites bloquean guardados inválidos. Continuar conserva valores y foco. Descartar vuelve al listado. Guardar confirma la revisión aplicada. Ante conflicto queda el borrador y aparece el aviso. CI automatiza el recorrido, incluido **Inicio** y el guardado nativo. |
| D1-03 · Reconexión | En la demostración, pulsa **Simular desconexión**, **Simular reconexión** y **Reiniciar demostración**. Compara con Reconectar desactivado en el borrador. Si puedes retirar y recuperar disponibilidad de una luz de laboratorio, repite con el ajuste guardado, primero activado y después desactivado. | La tira ficticia refleja el borrador. En una luz real o Demo, la reconexión activada aplica la intención vigente. La desactivada deja pasar el evento sin reenviar. Cambios posteriores de ganador siguen funcionando. |
| D1-04 · Ganador vigente | Con dos modos en una misma zona de prueba, cambia el ganador mientras la luz está indisponible. Cancela o deja vencer una solicitud temporal superior antes de que vuelva la luz. | Al regresar se aplica el ganador vigente. CI comprueba que vencimiento, cancelación y pérdida de autorización evitan un envío obsoleto. |
| D1-05 · Fallo con estado disponible | Si ocurre un fallo de servicio mientras HA sigue mostrando la luz encendida o apagada, consulta Diagnóstico sin cambiar el modo. | Puede aparecer **Recuperación en curso** con próximo intento. Caso no reproducible en VirtualBox y aprobado por inyección automatizada. La comprobación física pasa a D.4. |
| D1-06 · Presupuesto y aislamiento | Con perfil Personalizado, usa 0 o un límite pequeño en la copia de prueba. Si hay fallo, anota el estado de entrega y sigue utilizando la segunda luz. | Cero conserva el envío inicial y la resincronización habilitada. CI inyecta fallos y discrepancias para contar cada intento adicional y comprueba que una animación repetida no reinicia el presupuesto. |
| D1-07 · Reporte comparable | Activa **Comprobar respuesta de la luz**. En una luz de prueba aplica un brillo fijo y consulta **Diagnóstico → Envío y recuperación por luz**. | Puede aparecer **Estado reportado coincidente** o **Sin confirmar** según lo que publique HA. CI controla tiempos, datos previos, brillo ±3, RGB nativo ±5 y modos convertidos. |
| D1-08 · Transición y animación | Aplica un modo fijo con transición y después uno animado en una luz de prueba. Si tienes una regla que no permite encender la luz, prueba con la luz apagada. | La ventana de verificación sigue a la transición efectiva. La animación omite comprobación por fotograma. Se conserva la restricción de encendido y la política de control manual. |
| D1-09 · Dos luces | Crea una zona para cada luz Demo, autoriza ambas y usa brillos distintos. Aplica un modo a cada una y modifica una zona mientras la otra permanece estable. Si dispones de una forma controlada de simular indisponibilidad, repite también la recuperación. | Las dos zonas actúan de forma independiente. El navegador de CI cambia disponibilidad en Core y usa las luces Demo RGBW y RGBWW para los envíos. M-06 sigue pendiente para dos Zigbee físicos. |
| D1-10 · Recarga, reinicio y reversión | Guarda un perfil distinto, vuelve a entrar a Recuperación, recarga la integración y reinicia Core. Revisa el perfil, las zonas y los modos. Repite la instalación de C.2.6 y vuelve a D.1 en la copia de VM. | El perfil confirmado reaparece en D.1. Se conservan zonas, modos, reglas e IDs. Durante la recarga puede aparecer la espera habitual. La recarga finaliza los avisos temporales activos. El navegador de CI comprueba módulos, configuración y reversión con caché existente. |

**Separación de resultados** · La matriz de CI cubre Ruff, pytest con ramas
y el frontend. Los recorridos Chromium usan Home Assistant Core desechable.
Los estados inyectados y Demo son evidencia técnica. Las observaciones de
VirtualBox se registran como pruebas de ese entorno. Las desconexiones
físicas Zigbee y D1-05 se verifican en hardware y tienen su propio
[registro de pruebas](haos-test-plan.md#comprobaciones-físicas-pendientes).

## Si falla alguna prueba

- En **Ajustes → Sistema → Registros**, abre los registros de Home Assistant
  Core. Conserva la hora, el texto completo y la acción que lo precedió.
  Busca `smart_led_manager`, el nombre de la luz y, si se usa, `zha`.
- En el panel, abre **Configuración → Diagnóstico**, pulsa **Actualizar**
  y anota la luz, la solicitud ganadora y el estado de entrega. Puedes
  descargar el diagnóstico redactado desde la integración.
- Si el panel se queda vacío, anota la ruta y conserva una captura de la
  consola del navegador. Antes de tocar la caché, conserva el registro
  original para poder contrastar las URLs de los módulos.

## Volver a C.2.6

1. Quita la carpeta de D.1 de `/config/custom_components/` y vuelve a
   copiar la carpeta respaldada de C.2.6, o extráela del archivo del SHA
   indicado arriba. Reinicia Home Assistant.
2. Comprueba que el panel abre y que permanecen la zona, el modo y la regla
   originales. En el ciclo automatizado, los ajustes D.1 vuelven a estar
   disponibles al reinstalar D.1. Guarda tus cambios en los ajustes de
   Recuperación antes de revertir.
3. Si la instancia necesita recuperación completa, restaura la copia de
   seguridad anterior desde **Ajustes → Sistema → Copias de seguridad**.
   Esa restauración vuelve a dejar la configuración tal como estaba al crear
   la copia.
