# Consolidación de D.4.4.1-B

El 11 de diciembre de 2026 Abel aprobó el cierre de B.5 y la
consolidación de los cinco subbloques de B. Cada aprobación
corresponde a su propio candidato y entorno.

| Bloque | Candidato aprobado | Casos | Entorno de validación |
| --- | --- | --- | --- |
| [B.1](b1-evidence/owner-results.md) | `a19c02e` | 10/10 | Hardware físico |
| [B.2](b2-evidence/owner-results.md) | `a9d9b3e` | 12/12 | HAOS VirtualBox |
| [B.3](b3-evidence/owner-results.md) | `482bd52` | 10/10 | HAOS VirtualBox |
| [B.4](b4-evidence/owner-results.md) | `cd11efd` | 12/12 | HAOS VirtualBox |
| [B.5](b5-evidence/owner-results.md) | `dab1c5e` | 12/12 | HAOS VirtualBox y celular |

Total **56/56** casos del propietario en sus cinco candidatos. Las dos
comprobaciones complementarias de B2-10 están incluidas en sus 12
casos. Las aprobaciones visuales se conservan junto a cada registro.
La evidencia automatizada y los recorridos instalados con Demo
complementan la validación del propietario. La última aprobación
física sigue correspondiendo a `a19c02e`.

El candidato intermedio aprobado es `dab1c5e47c059128683573c060bcf80fa783e8ba`,
versión `0.1.0-alpha.3`, con árbol funcional
`1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. Su instalador conserva 48 archivos,
548 036 bytes, CRC válido y coincidencia con Git. SHA-256
`035051620111b44c2819bd24a3772dc5d5793d4d5c6560639f9c106ba1ffa1f1`.
Los seis instaladores anteriores también se conservan.

OBS-NAV-01 queda cerrada. El propietario autorizó la intervención
independiente de CI-01, CI-02 y CI-03 conforme a DEC-D441-11, con el
árbol funcional congelado. D.4.4.1-C mantiene 0 de 25 casos integrales.
D.4.3 sigue aplazada. D.4.5 conserva pendiente la ventana de 72 horas
y D.4.6 queda pendiente. La publicación de alpha.3 requiere aprobación
independiente. [Contrato aprobado](research/approved-technical-contract.md).
