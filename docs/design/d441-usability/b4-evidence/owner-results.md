# Validación definitiva de B.4 por el propietario

Abel aprobó B.4 el 11 de diciembre de 2026 en HAOS VirtualBox,
Core 2026.12.2, sobre `cd11efd739afd33a8e523aa8f5c74d147042f1a1`.
Árbol funcional `71fdbe7968c2499ac09b045eaddc2a74412d5161`.

| Caso | Comprobación | Resultado |
| --- | --- | --- |
| B4-01 | Actualización y conservación | Aprobada |
| B4-02 | Cancelación y borradores | Aprobada |
| B4-03 | Eliminar modo inactivo | Aprobada |
| B4-04 | Eliminar modo seleccionado | Aprobada |
| B4-05 | Eliminar Apagada | Aprobada |
| B4-06 | Aviso guardado durante eliminación | Aprobada |
| B4-07 | Aviso ad hoc durante eliminación | Aprobada |
| B4-08 | Interruptor y dependencias | Aprobada |
| B4-09 | Conflicto de selección | Aprobada |
| B4-10 | Conflicto de configuración | Aprobada |
| B4-11 | Persistencia y reinicio | Aprobada |
| B4-12 | Validación visual y accesibilidad | Aprobada |

Balance de 12 aprobadas, cero fallos y cero pendientes dentro del recorrido.
Validación visual aprobada. [Registro estructurado](owner-report.json).

## Observación B4-07

> B4-07 como se quedo rojo al terminar el tiempo del aviso, active otro modo de prioridad 20 y cambio sin problemas, solo como dato

Clasificación aprobada por el propietario. Si al vencer el aviso no
queda otra intención aplicable, el coordinador libera la luz. Conserva el
último estado reportado hasta que otra intención produzca una orden.
El propietario activó después un modo de prioridad 20 y observó el cambio.
El registro no incluye evidencia del estado interno exacto en ese instante.

## Evidencia técnica del candidato

390 pruebas por Core 2026.11.0, 2026.11.2 y 2026.11.3, con 87,67 % de
cobertura con ramas y 37 pruebas frontend. Los cuatro controles finales
pasaron. El primer `browser_update` del PR falló al importar un recurso
nativo y la única repetición pasó. CI-01, CI-02 y CI-03 siguen abiertas.
[CI push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920553261) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920558021) ·
[Validadores push](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920553302) ·
[Validadores PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920558028) ·
[Fallo inicial](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920558021/job/150458433654) ·
[Repetición aprobada](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920558021/job/150460475497).

Las 15 capturas y la traza de laboratorio conservan el raw 127 y los
13 s originales del aviso ad hoc, el tiempo restante de 11,499 a 10,807 s
con el mismo vencimiento para el aviso guardado y las dependencias
externas intactas. [Evidencia instalada](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48920553261/artifacts/16593207497).

`cd11efd` es el candidato intermedio aprobado en laboratorio. Su ZIP
tiene 48 archivos, 546 417 bytes, CRC correcto y coincidencia con Git.
SHA-256 `1372a04c4b947b2d59f0b75db637ba774a9c50898875e31ff4f3410065d82b83`.
`a19c02e` sigue como último candidato aprobado físicamente.
OBS-NAV-01 permanece asignada a B.5. C conserva 0 de 25 casos
integrales. D.4.5, D.4.6 y los pendientes físicos mantienen su alcance.
