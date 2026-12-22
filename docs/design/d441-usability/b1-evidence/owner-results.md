# Cierre definitivo de D.4.4.1-B.1

El 10 de diciembre de 2026, Abel aprobó definitivamente B.1, sus diez
casos y la validación visual. Probó `a19c02ea228dd1598c7dd8b246203343f065656b`
en su Raspberry Pi 5 con HAOS, Core 2026.12.2 y una tira LED real. Aclaró
que la mención de VirtualBox en el formulario no describía el entorno usado.
El registro acredita una única ejecución física.

> Todo lo probé en mi instalación física con mi Raspberry Pi 5 y mi tira LED, todo funcionó bien.

| Caso | Comprobación | Resultado reportado |
| --- | --- | --- |
| B1-01 | Instalación y conservación | Aprobada |
| B1-02 | Modos porcentuales | Aprobada |
| B1-03 | Conservar brillo | Aprobada |
| B1-04 | Modo Apagada | Aprobada |
| B1-05 | Precisión de valores anteriores | Aprobada |
| B1-06 | Reglas sencillas y avanzadas | Aprobada |
| B1-07 | Plantillas y unidades | Aprobada |
| B1-08 | Avisos y simulación | Aprobada |
| B1-09 | Navegación y revisión visual | Aprobada |
| B1-10 | Persistencia | Aprobada |

**10 de 10 casos aprobados, cero fallidos, cero pendientes de este
recorrido y cero defectos nuevos reportados. Validación visual aprobada.**
La evidencia es el reporte del propietario. ZHA, el Sonoff Dongle MG24
Plus, el controlador GLEDOPTO GL-C-007P y `light.gledopto_gl_c_007p`
constan en el inventario histórico. [Reporte estructurado](owner-report.json)

El candidato intermedio aprobado es `a19c02e`, con árbol de componente
`eaceb239c5d11c30afc4a3c416266a0af2ad533f`. El ZIP contiene 47 archivos
verificados contra Git, pesa 535.918 bytes y tiene SHA-256
`500efb2a7a8fb1215d0425239b4bcaada6d18d3a18b5ad0d6e0413313299d043`.
`ea39287` y su instalador aprobado se conservan como respaldo anterior.
El propietario mantiene B.1 instalada.

Por separado, Codex verificó B.1 en Core 2026.11.3, contenedor oficial
Linux con luces Demo, con 24 capturas del panel instalado y comparación
de REF-D441-04, 05, 06, 07, 08 y 14. La matriz Linux de `a19c02e`
registró 339 pruebas Python por cada Core 2026.11.0, 2026.11.2 y
2026.11.3, cobertura de ramas del 86,90 %, 28 pruebas frontend
(siete nuevas) y las cuatro ejecuciones aprobadas. En Windows fueron
294 aprobadas y 3 omitidas, 80,42 % de ramas y la limitación de
`fcntl`. Se conserva la incidencia inicial de Chromium de `00cf35d`.
[CI push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48160619923) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48160632824) ·
[Validadores push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48160619654) ·
[Validadores PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48160632821) ·
[Evidencia de laboratorio](acceptance-results.md).

Los 25 casos integrales de D.4.4.1-C y las 72 horas de D.4.5
siguen pendientes.
