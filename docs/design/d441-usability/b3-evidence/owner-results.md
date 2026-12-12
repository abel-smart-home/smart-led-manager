# Validación de B.3 por el propietario

Abel aprobó definitivamente B.3 el 11 de diciembre de 2026 en HAOS
VirtualBox, Core 2026.12.2, con el SHA
`482bd52fdbc30d9795854213fd4bb2f84cb67057` y el árbol del componente
`36e5dcfa81241be48b5416cfec46332a06ac0129`.

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| B3-01 | Actualización y conservación | Aprobada |
| B3-02 | Liberar manual solicitado | Aprobada |
| B3-03 | Liberar manual detectado | Aprobada |
| B3-04 | Ambos manuales simultáneos | Aprobada |
| B3-05 | Aislamiento entre dos luces | Aprobada |
| B3-06 | Manual desplazado por aviso | Aprobada |
| B3-07 | Protección contra revisión obsoleta | Aprobada |
| B3-08 | Compatibilidad con acción histórica | Aprobada |
| B3-09 | Persistencia y reinicio completo | Aprobada |
| B3-10 | Diagnóstico y experiencia visual | Aprobada |

El propietario reportó 10 de 10 casos funcionales aprobados, cero fallos
y cero casos funcionales pendientes. Aprobó la revisión visual en PC.
En móvil observó que podía quedar sin acceso al menú lateral de HAOS
desde el panel. Aceptó temporalmente esta limitación para cerrar B.3.
La revisión visual móvil conserva [OBS-NAV-01](#obs-nav-01).

El instalador `Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.3_482bd52.zip`
tiene 48 archivos, 543.212 bytes y SHA-256
`95f4a14d6685bd6dd9b66e32887748efdf2406a97dabd415e0e94992942a4a73`.
B.3 es el candidato intermedio aprobado en laboratorio. B.1 conserva
la última aprobación física. Los 25 casos integrales de C siguen pendientes.
[Pruebas, CI y evidencias](acceptance-results.md).

## OBS-NAV-01

En pantallas estrechas puede quedar oculta la barra lateral de Home
Assistant. En `ea39287`, `a9d9b3e` y `482bd52`, el panel recibe
`narrow` y carece de un control para abrir el menú lateral nativo.
Es una limitación preexistente de navegación móvil, sin regresión
atribuida a B.3 ni afectación funcional del motor identificada.

Por decisión posterior del propietario, B.5 debe usar el mecanismo
soportado de apertura del menú nativo cuando corresponda. La propuesta
conserva Volver e Inicio, protege borradores al salir y mantiene la
apariencia de escritorio. La comprobación en navegador móvil y Companion
App debe cubrir accesibilidad, temas y áreas seguras. La corrección y
validación quedan pendientes de B.5 y del cierre integral.
