# Selectores nativos en el candidato de C

Se distingue la publicación oficial en `get_services` de lo que
ya ha cargado el editor de HA. Los valores de un modo son IDs
estables y las etiquetas usan «Nombre — Zona». Nivel A es
actualización con editor abierto, B al reabrir, C mediante recarga
normal y D mediante recarga forzada como último diagnóstico. Se
mantiene el nivel C aceptado. El frontend nativo y la caché conservan
su comportamiento.

| Core | Evidencia de C | Contexto anterior |
| --- | --- | --- |
| 2026.11.0 | A, publicación de catálogo y metadatos en la suite. L completa pendiente | A de investigación observó C en 7/7 con otro árbol |
| 2026.11.2 | A, publicación y metadatos en la suite. L completa pendiente | A de investigación observó C en 7/7 con otro árbol |
| 2026.11.3 | A y Chromium con Core oficial. Renombre y baja de modo en nivel C, en la misma sesión | A de investigación y B.5 también observaron C según su alcance |
| 2026.12.0 | Instalación de C pendiente de disponibilidad | HAOS de investigación A observó 7/7 en nivel C con otro árbol |
| 2026.12.2 | Chromium con Core oficial confirmó renombre y baja. HAOS VirtualBox nuevo confirmó alta con editor nativo abierto y recarga normal, nivel C | B.5 de Abel en HAOS y móvil acredita la recarga C sobre el mismo árbol |

Los niveles A y B retuvieron la etiqueta anterior durante renombre
y baja en ambos Core gráficos del recorrido CI. C cambió la etiqueta
o retiró la opción. El script guardado ejecutó el modo renombrado
con el mismo ID. La referencia eliminada conservó su configuración
y devolvió `service_validation_error`. Los tres selectores de modo
`activate_mode`, `deactivate_mode` y `set_zone_mode` publicaron
la misma revisión. `run_notice` se verificó en automatizaciones y
en pruebas de publicación de catálogo. En HAOS, la nueva opción
«Selector alta C — Zona C A» no apareció con el editor abierto
ni al reabrir la acción. Apareció al recargar normalmente y el
script guardado conservó su referencia. El renombre de zona y modo
conservó el ID y la ejecución del script. Quedan el borrador nativo
incompleto y las combinaciones A–D de zonas y avisos sin comprobación.
[Alta en segunda pestaña](evidence/haos-selector.json) ·
[Renombre de zona y modo](evidence/haos-lifecycle.json).

En un editor con trabajo válido, guarda o descarta deliberadamente
antes de recargar. Si el borrador está incompleto, conserva su pestaña
y consulta otra de la misma sesión. Ctrl+F5 queda como diagnóstico.
[Procedimiento aprobado](../b5-evidence/selector-help.md) ·
[Resultado de A](../research/ux03-selector-results.md) ·
[Artefacto Chromium de C](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986812427/artifacts/16621877950).
