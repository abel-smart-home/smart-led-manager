# Instalación, reversión y validación de R.2 y C.3

Esta campaña usa `Smart_LED_Manager_0.1.0-alpha.3_C.3_2a530a0.zip` de principio a fin. El SHA funcional es `2a530a0814b6e6efb33f54078d75a0d322bd133c` y la versión visible en Home Assistant sigue siendo `0.1.0-alpha.3`. Comprueba que la huella SHA-256 del ZIP sea `1aa76465b049f6118e7be0276000de33ced83faf7ddcaf326b2527e20d9911fe` antes de instalar. En Windows puedes calcularla con `Get-FileHash -Algorithm SHA256` seguido de la ruta del ZIP. [Verificación completa](integridad-instalador.json).

## Instalar y poder volver

1. Crea y descarga un respaldo de Home Assistant. Guarda también una copia de tu carpeta `custom_components/smart_led_manager` fuera de `custom_components`, junto con el ZIP de la versión que tienes instalada.
2. Extrae el ZIP de C.3. Sustituye únicamente la carpeta `custom_components/smart_led_manager` por la del paquete. Conserva la carpeta `.storage`, la integración y tus scripts, automatizaciones y ajustes.
3. Reinicia **Home Assistant Core** y vuelve a abrir Smart LED Manager. Comprueba que siguen disponibles tus modos, zonas, reglas y avisos.
4. Para revertir, vuelve a colocar la carpeta anterior y reinicia Core. El instalador de R.2 `e18bdc14735d52d5b8c6e1c6687395e2400c071c` es la referencia técnica inmediata. Una reversión de archivos conserva la configuración vigente. Si también necesitas recuperar un modo que borraste, comprueba qué otros cambios perderías antes de restaurar el respaldo. [Instalador de R.2](../r2/Instalacion-y-reversion.md).

## Un solo recorrido, con una luz autorizada

Haz la prueba visual y las bajas en una copia de modo o con modos desechables sin scripts asociados. Para la única comprobación de luz física, elige una tira autorizada que puedas observar, con un brillo inicial cómodo y claramente distinto de 100 %.

| Comprobación | Qué hacer y qué observar |
| --- | --- |
| C.3 · Control visible | Abre una copia de un modo encendido. Mueve el deslizador a 1, 50, 75 y 100 %. Contrasta el brillo mínimo con el estado **Apagada**. Deja un porcentaje intermedio y marca **Conservar brillo de la luz**. Deben desaparecer el deslizador y la escala. Debes ver **Sin modificar** y una vista previa ilustrativa. Desmarca y comprueba que vuelve al porcentaje del borrador. Prueba la casilla con teclado y revisa el modo tanto en PC como en móvil. |
| C.3 · Guardado, reapertura y borrador | Cambia el color y guarda con **Conservar brillo de la luz** marcado. Al reabrir, el modo debe conservar la casilla marcada y la ausencia del deslizador. Desmarca y comprueba que se ofrece 100 %. Pulsa **Inicio**. Elige **Seguir editando** y comprueba que el borrador sigue allí. Sal de nuevo con **Descartar** y comprueba que la configuración guardada sigue en **Sin modificar**. |
| C.3 · Tira física | Con la tira ya encendida al nivel inicial, abre la vista previa y cambia el color del borrador. Mientras editas o simulas, la tira debe conservar su estado. Guarda el modo con **Conservar brillo** marcado y actívalo una vez. Anota si cambia al color elegido y mantiene el brillo previo de la tira. Al terminar, vuelve a tu iluminación habitual. |
| R.2 · Confirmaciones ordinarias | Crea dos modos temporales inactivos. Cancela primero una confirmación de borrado y comprueba que el modo sigue disponible. Elimina un modo desde la lista y el otro desde el editor. En cada baja comprueba que el modo desaparece y que se muestran «Modo retirado de la configuración actual» y «Guardado permanente sin confirmar por Home Assistant». Edita después el nombre de una zona de prueba y comprueba que el aviso dice «Cambios aplicados» con la misma aclaración. |
| R.2/C.3 · Una sola comprobación tras reinicio | Reinicia Core después de terminar las ediciones. Los modos temporales eliminados deben seguir ausentes, la zona de prueba debe conservar su nombre y el modo de C.3 debe reabrirse en **Sin modificar**. Elimina los elementos temporales restantes y devuelve el brillo y el color a su ajuste habitual. |

Anota el SHA instalado, Core, dispositivo, resultado de cada fila y cualquier diferencia observada. Si una confirmación falla o la pantalla queda incierta, conserva la captura y consulta **Ajustes → Sistema → Registros** antes de repetir una baja. Los ensayos de fallo de escritura y los resultados previos de F1–F4 se consultan en sus propios registros. Abel confirmó la ejecución y su aprobación el 15 de diciembre de 2026. [Resultado](aprobacion-propietario.md).
