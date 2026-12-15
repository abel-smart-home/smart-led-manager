# Suite ordinaria durante D.4.4.1-C

La verificación nueva de C se ejecutó con el cambio documental
`5e507df585a233cf4be58d94b07270e5240e3303`, árbol funcional
`1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. El componente, las
aserciones y los workflows son los del candidato técnico aprobado.
Esta verificación se distingue de la campaña cerrada.

| Control | Resultado en rama y PR |
| --- | --- |
| Python 3.14 y Core 2026.11.0 | 391 pruebas y 87,68 % de cobertura de ramas |
| Core 2026.11.2 | 391 pruebas y 87,68 % |
| Core 2026.11.3 | 391 pruebas y 87,68 % |
| Ruff | Aprobado |
| Node 24 | 44 aprobadas |
| Chromium instalado | Aprobado en contenedores oficiales Core 2026.11.3 y 2026.12.2 |
| browser_update | Aprobado en perfil único y once fases. C.2.6 histórico reproducido intencionalmente |
| Hassfest y HACS/Marketplace | Aprobados |

[CI rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986812427) ·
[CI PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986816575) ·
[Validadores rama](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986812399) ·
[Validadores PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986816542).

El trabajo Python registró cinco avisos de dependencias por versión.
Ruff y las 44 pruebas Node también pasaron en Windows local.
Pytest integrado local se detuvo al importar `fcntl` en el complemento
de HA. La suite completa ejecutada corresponde a Linux. Las sondas
de HAOS son independientes de la suite oficial.
No hubo repeticiones manuales en estas cuatro ejecuciones.
[Chromium con Demo](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986812427/artifacts/16621877950) ·
[Actualizaciones con caché](https://github.com/abel-smart-home/smart-led-manager/actions/runs/48986812427/artifacts/16622116987).
