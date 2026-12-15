# Validación parcial de B.5

| Caso | Recorrido |
| --- | --- |
| D441-13 | Publicación del catálogo y selector nativo del SHA en prueba. |
| D441-14 | Renombre, ID original, baja y referencias de script. |
| D441-15 | Alta, renombre y baja de modos, zonas y avisos mediante metadatos oficiales. |
| D441-16 | Registrar versión, selector abierto, reapertura y recarga normal. |
| D441-22 y 23 | Encabezados, menú nativo, foco, borradores, temas y adaptaciones. |
| D441-24 y 25 | Revisiones, recibos, recargas y regresiones aplicables. |

## OBS-NAV-01

| Variante | Evidencia prevista |
| --- | --- |
| Ancho y preferencia de barra | Modelo frontend y Chromium instalado. |
| Menú, salida y regreso | Apertura del drawer nativo, otra sección y regreso. |
| Salida con borrador | Continuar, conflicto, descarte y guardado confirmado. |
| Sesión y recibos | Aislamiento, recarga y recuperación de recibo. |
| Accesibilidad | Nombre traducido, foco, teclado, 44 × 44 px, ancho de 320 a 430 px y orientación horizontal. |

El artefacto del trabajo Chromium registra las capturas y la traza de
selectores del SHA probado. Las referencias REF-D441-01 a 14 y el
catálogo de evidencias de B.1 a B.4 se conservan.
[Referencias aprobadas](../reference/README.md).
El recorrido integral C conserva 0 de 25 casos ejecutados. Abel aprobó
los 12 casos de B.5, incluida Companion App, en el recorrido posterior
de HAOS VirtualBox y celular. El último candidato con aprobación física
sigue siendo `a19c02e`. [Validación del propietario](owner-results.md).

La primera matriz (`e3421a2`) ejercitó la restricción de zonas sin luces
compartidas. El dato de pruebas asignaba una luz a dos zonas. Se corrigió
el laboratorio con una tercera luz autorizada. Chromium completó B.1 a
B.4 y se detuvo al comprobar la apertura por teclado. El recorrido
posterior comprueba el foco, la llegada del evento a la carcasa de HA y
la apertura del cajón real. Se añadió un contenedor oficial y desechable
para verificar Core 2026.12.2 con el mismo candidato.
[Primera matriz](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48931138164).

El recorrido de navegador alcanzó la salida por descarte y observó la
subruta nativa `/map/0`. La prueba inicial esperaba `/map` exactamente.
Se conservó la comprobación de que el destino solicitado era `/map` y
se permitió que su enrutador complete la subruta. En otra ejecución,
el recorrido de Diagnóstico detectó desbordamiento horizontal. Su
aserción se conserva con el ancho y los elementos de diagnóstico.
[Salida confirmada en el navegador](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48932279998/job/150497197161) ·
[Desbordamiento observado](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48932285017/job/150497214642).

En `e33eaf8`, Chromium verificó el cajón lateral, el teclado, el foco,
el conflicto, el descarte y la salida tras guardar en Core 2026.11.3.
El instrumento de selectores perdió el acceso por nombre a la segunda
pestaña. El recorrido siguiente la controla por su identificador de
DevTools y conserva la autenticación en el mismo perfil.
[Recorrido instalado](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48932762669/job/150498798414).

En `418ee8c`, Diagnóstico medía el panel durante la transición de la
barra lateral de escritorio. El viewport ya era de 390 px y quedaban
124 px para el panel mientras Home Assistant desmontaba la barra fija.
Se espera al layout móvil nativo antes de medir, con la aserción de
desbordamiento intacta. La prueba B.5 espera también el cierre del cajón
antes de volver a abrirlo.
[Anchos observados](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48933292545/job/150500521106) ·
[Apertura durante cierre](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48933296138/job/150500532318).

En `acc6a29`, push y PR completaron el recorrido B.5 de navegación y
selectores sobre Core 2026.11.3. En el laboratorio adicional de Core
2026.12.2, los archivos generados por el contenedor en la carpeta ligada
impidieron su limpieza. El aislamiento utiliza ahora un volumen anónimo
de Docker que se retira junto con el contenedor.
[Core 2026.11.3 y fallo de limpieza](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48933755924/job/150502046791).

En `995f6fb`, Core 2026.11.3 confirmó nivel C en renombre y baja del
modo. Core 2026.12.2 cargó el panel, pero la primera comprobación inmediata
de foco no pasó. El instrumento comprueba el foco efectivo antes de enviar
la tecla y registra si queda un diálogo nativo abierto.
[Recorrido y foco inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934387073/job/150504060024).
