# D.4.6 · Consolidación de Smart LED Manager 0.1.0-alpha.3

## Identidad del componente

El propietario autorizó el cierre de D.4.5 y D.4.5-R.1, la consolidación
D.4.6 y la publicación preliminar desde el PR #3. El componente físicamente
aprobado es el del commit `ff5408c20a3d7845b9f85509484aa46b5976d7f6`.
Su árbol Git `custom_components/smart_led_manager` es
`958576722f12d94a2c0ebe91849cb991b1061e8d`. Los 48 archivos deben
coincidir en el commit documental, la fusión y el tag publicado.

## Matriz consolidada de alcance y aceptación

| Etapa | Resultado y trazabilidad |
| --- | --- |
| D.4.1 | 10/10 aprobados por el propietario en HAOS VirtualBox, cinco por práctica y cinco por evidencia, sobre `ea39287`. [Registro](haos-test-plan.md#cierre-definitivo-del-propietario-en-d41). |
| D.4.2 | 11/12 aprobados físicamente, D42-11 parcial, sin fallos nuevos confirmados, sobre `ea39287`. [Registro](haos-d42-owner-results.md). |
| D.4.3 | Aplazada por disponibilidad del segundo controlador Zigbee. [Pendientes](haos-test-plan.md#reanudación-de-d43). |
| D.4.4 | 10/10 casos, 69/69 comprobaciones y restauración confirmada en 10/10, sobre `ea39287`. [Registro de voz](haos-d44-owner-results.md). |
| D.4.4.1 | B 56/56 comprobaciones en cinco candidatos; C 25/25 casos y 78/78 variantes en sus SHA respectivos. F1–F4 sobre `dab1c5e`; F4-06 no reproducida. R.2/C.3 10/10 sobre `2a530a0`. [Matriz](design/d441-usability/c-evidence/acceptance-matrix.md) y [aprobación](design/d441-usability/c-evidence/c3/aprobacion-propietario.md). |
| D.4.5 | Cerrada por el propietario. Inicio 15/12/2026 14:20, seguimiento 21/12/2026 13:33, America/Tijuana. 143 h 13 min sobre `2a530a0`. Confirmación final de uso, inventario, continuidad y restauración. Hitos detallados y eventos naturales sin registro específico permanecen no documentados. [Registro](haos-d45-resultados-plantilla.md). |
| D.4.5-R.1 | 4/4 comprobaciones físicas VF-MR aprobadas por el propietario sobre `ff5408c`. Observación de usabilidad resuelta. [Registro](haos-d45-mr-checks.md). |
| D.4.6 | Consolidación documental y autorización de publicación preliminar. Gates del commit definitivo, fusión, identidad del tag y prueba específica de Marketplace se verifican en el proceso de publicación. |

El inventario completo de C.2, D.1–D.3.1 y validaciones anteriores se conserva
en el [plan de pruebas](haos-test-plan.md), la [hoja de ruta](roadmap.md)
y los [registros de diseño](design/README.md). El
[README anterior](https://github.com/abel-smart-home/smart-led-manager/blob/ff5408c20a3d7845b9f85509484aa46b5976d7f6/README.md)
queda accesible en Git.

## Puertas de publicación y riesgo residual

En `ff5408c`, la matriz Linux aprobó 404 pruebas por Core 2026.11.0,
2026.11.2 y 2026.11.3 con cobertura de ramas del 88 % reportada por
pytest. Ruff, las 48 pruebas frontend, Chromium, Hassfest y HACS/Marketplace
pasaron en ambas ejecuciones. El PR aprobó los ocho jobs, incluida la
actualización y reversión de navegador. En el push, `browser_update`
falló en una transición histórica D.1/D.2 al importar un recurso
`frontend_latest` de Core. La primera ejecución de la intervención y
la corrección de la dependencia de pruebas están en
[D.4.5-R.1](haos-d45-mr-checks.md).

[CI del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/50916233539) ·
[CI de la rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/50916220228) ·
[Fallo de browser_update en rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/50916220228/job/157173191210).

Los antecedentes de CI-R1 y CI-R2, sus cierres y riesgos residuales se
conservan en [las evidencias de CI](design/d441-usability/ci-evidence/README.md).
Los checks ordinarios del commit definitivo son una puerta de publicación.
Si reaparece un fallo requerido, se registra su alcance y se presenta al
propietario antes de publicar. Las aserciones de los recorridos históricos
se conservan.

### Límites de la pre-release

D.4.3 sigue aplazada, D42-11 parcial y F4-06 no reproducida. La
observación de Zigbee carece de medición independiente de tráfico o paquetes.
El arbitraje de varios controladores físicos, la atribución en otros
dispositivos y puentes y los segmentos/píxeles direccionables conservan
su alcance pendiente o futuro. Las pruebas de laboratorio y CI mantienen
su propia identificación por SHA y entorno.

Se revisaron manifest, HACS, versión Python, iconos existentes, enlace de
documentación y de issues, repositorio público, descripción, topics,
licencia Apache-2.0, avisos de terceros y política de seguridad. El
componente se conserva íntegro y no incorpora dependencias de ejecución.

La publicación autorizada es una **pre-release** por repositorio
personalizado. La [comprobación focalizada de Marketplace](marketplace-validacion.md)
se registrará cuando se ejecute en una instancia aislada. El alta en el
catálogo público y la versión estable requieren decisiones posteriores.
