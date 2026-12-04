# Comprobar la corrección de selectores en VirtualBox

Usa el laboratorio HAOS con Core 2026.11.3 y tu perfil habitual de Chrome.
Instala `fa0c947fa2cdc7a03214d325edef6c0348f775cf`, versión
`0.1.0-alpha.3`. [ZIP del SHA](https://github.com/abel-smart-home/smart-led-manager/archive/fa0c947fa2cdc7a03214d325edef6c0348f775cf.zip).

1. Haz una copia completa de HAOS y guarda la carpeta
   `custom_components/smart_led_manager` anterior. Detén Core, sustituye la
   carpeta por la del ZIP y vuelve a arrancar. Conserva la configuración
   y la caché de Chrome. Abre Smart LED Manager y comprueba las cinco
   tarjetas. [Instalación y recuperación](haos-c26-checks.md#preparar-la-copia).
2. En **Iluminación inteligente → Regla avanzada**, comprueba que se lee
   **Tipo · Regla continua**. Elige **Kitchen Window** en una condición de
   estado. Con la ventana Demo cerrada, elige **Abierta**. Abre la ventana
   desde los controles de la entidad Demo de Home Assistant y comprueba
   que el selector sigue ofreciendo **Cerrada**. En el simulador elige un
   valor hipotético y comprueba que las luces Demo siguen igual.
3. Abre un borrador de evento y elige **Cambio de estado** para Kitchen
   Window. Comprueba que los filtros anterior y nuevo ofrecen ambos
   estados y se pueden dejar en **Cualquier estado**. Verifica las
   opciones de Movement Backyard, Basement Floor Wet o un ayudante de
   lista que ya tengas. Descarta ese borrador.
4. Guarda una regla de prueba **deshabilitada** con Kitchen Window y
   **Cerrada**. Espera **Configuración guardada**, recarga con **Ctrl + R**
   y vuelve a editar la misma regla en **Mis automatizaciones**. Comprueba
   la entidad y el estado guardados.

Ésta es la comprobación acotada para el nuevo SHA. El recorrido de 29
casos, la actualización de seis casos y las seis UX se conservan en sus
[registros históricos](haos-test-plan.md#validación-de-los-ajustes-finales-de-c26-en-virtualbox).
Si algo falla, anota el SHA y el paso y consulta **F12 → Consola** o
**Ajustes → Sistema → Registros**. Para volver al SHA aprobado `20912ce`,
repón la carpeta respaldada con Core detenido y arráncalo de nuevo.
