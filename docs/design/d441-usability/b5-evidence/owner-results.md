# Validación definitiva de B.5 por el propietario

Abel aprobó B.5 el 11 de diciembre de 2026 en HAOS VirtualBox, Core
2026.12.2, sobre `dab1c5e47c059128683573c060bcf80fa783e8ba`, con Chrome,
Chrome móvil y Home Assistant Companion App. Árbol del componente
`1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. La validación visual y el
nivel C de los selectores mediante recarga normal F5 fueron aprobados.
[Registro estructurado](owner-report.json).

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| B5-01 | Actualización y conservación | Aprobada |
| B5-02 | Ayuda de selectores | Aprobada |
| B5-03 | Crear, renombrar y eliminar desde selectores | Aprobada |
| B5-04 | Zonas y avisos guardados | Aprobada |
| B5-05 | Menú lateral desde navegador móvil | Aprobada |
| B5-06 | Companion App | Aprobada |
| B5-07 | Continuar editando | Aprobada |
| B5-08 | Guardar y salir / Descartar y salir | Aprobada |
| B5-09 | Conflicto de configuración | Aprobada |
| B5-10 | Navegación y protección adicional | Aprobada |
| B5-11 | Consolidación visual | Aprobada |
| B5-12 | Regresión y persistencia | Aprobada |

Resultado del recorrido B5-01 a B5-12: **12 aprobadas, 0 fallidas y 0
pendientes**.

## B5-07 — Conservación temporal del borrador

> B5-07 el navegador no permite cancelar la salida y navega directamente, regreso a Smart LED Manager y sigue intacto el borrador

El propietario comprobó y aprobó que el borrador se conservó intacto
al volver al panel después de una salida interna que el navegador
no pudo cancelar. El mecanismo opera en memoria en el mismo documento
y contexto autorizado. Cerrar la aplicación, terminar el navegador,
reiniciar el dispositivo, aceptar una recarga completa o perder la
sesión quedan fuera del recorrido aprobado.
[Comportamiento documentado](mobile-navigation.md).

## OBS-NAV-01 — Cierre definitivo

El propietario detectó la limitación preexistente durante B.3 y la
aceptó temporalmente en B.3 y B.4. B.5 añadió el acceso al menú lateral
real de Home Assistant. El laboratorio lo verificó mediante Chromium.
El propietario validó el acceso desde Chrome móvil y Companion App
y autorizó el cierre definitivo. Se conserva el registro original de
la observación. [Aprobación B.3](../b3-evidence/owner-results.md).

## Evidencia técnica del candidato aprobado

391 pruebas Python por Core 2026.11.0, 2026.11.2 y 2026.11.3,
87,68 % de cobertura de ramas y 40 pruebas frontend. Los cuatro
controles finales aprobaron. Chromium instalado comprobó niveles C
en 2026.11.3 y 2026.12.2, metadatos, IDs, borradores y navegación
nativa. El artefacto conserva 22 capturas específicas y las
regresiones adicionales. [CI de la rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958461) ·
[CI del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934962611) ·
[Validadores de la rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958538) ·
[Validadores del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934962608) ·
[Evidencia Chromium](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958461/artifacts/16599129121).

La primera ejecución de `browser_update` de la rama falló al importar
un chunk nativo durante la reversión histórica. La única repetición
aprobó. La causa de CI-01 quedó abierta para la intervención
independiente. [Fallo](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958461/job/150505940586) ·
[Repetición](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48934958461/job/150507519808).
