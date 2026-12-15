# Identidad y conservación del candidato de C

| Referencia | Valor |
| --- | --- |
| Funcional aprobado | `dab1c5e47c059128683573c060bcf80fa783e8ba` |
| Cierre documental de B | `f3fcdf515dbaf8e6c47bb34ef19bb7933e52c835` |
| Infraestructura de CI aprobada | `bf9836e9ee6cdb020dea8a09a949c9bad0c6ce07` |
| Cierre documental independiente de CI | `5e507df585a233cf4be58d94b07270e5240e3303` |
| Árbol de `custom_components/smart_led_manager` | `1de2fd0726d74941ebbccd0af535c0ba4128f2ef` |
| Versión oficial | `0.1.0-alpha.3` |
| Rama de trabajo | `feat/v0.1.0-alpha.3-c2` |
| Main | `a04e925b9fea426464742644943fd79bb4ed9550` |
| PR [#3](https://github.com/abel-smart-home/smart-led-manager/pull/3) | Abierto y en borrador |

El instalador integral es `Smart_LED_Manager_0.1.0-alpha.3_D.4.4.1-B.5_dab1c5e.zip`.
El comentario del ZIP contiene el SHA completo. Los 48 archivos
coinciden con el inventario de Git y con cada byte del árbol
aprobado. Se verificaron tamaño, CRC y SHA-256 de los siete ZIP.

| Candidato | Bytes | SHA-256 |
| --- | ---: | --- |
| `ea39287` | 535107 | `016a06a920c86bdf803111d05a7ca391080a1f972393d0177f97fb89a01257da` |
| `a19c02e` | 535918 | `500efb2a7a8fb1215d0425239b4bcaada6d18d3a18b5ad0d6e0413313299d043` |
| `a9d9b3e` | 538486 | `1abdf0e9f4b06dae1a6ea024886ee0a3d9b8639cee52ea8182fd4b9664d07e31` |
| `0aec6a4` | 543162 | `ab9e763cccec2f9282e9d45ea3579704f1db42b626a2b92cdd1cdbdb76616dfc` |
| `482bd52` | 543212 | `95f4a14d6685bd6dd9b66e32887748efdf2406a97dabd415e0e94992942a4a73` |
| `cd11efd` | 546417 | `1372a04c4b947b2d59f0b75db637ba774a9c50898875e31ff4f3410065d82b83` |
| `dab1c5e` | 548036 | `035051620111b44c2819bd24a3772dc5d5793d4d5c6560639f9c106ba1ffa1f1` |

El plan original de 25 casos, las 36 referencias de diseño, los 39
archivos de investigación A y las pruebas y workflows oficiales
se cotejan por diff. El contrato aprobado en
`09ceded3a10bd8a9744337029a8ab9c3cddb6d22` conserva la huella
`6abad48112ddcb255525e192b42df3a728a137c635c6a56df007b0a6f271191b`.
[Contrato](../research/approved-technical-contract.md) ·
[Plan original](../acceptance-criteria.md).

El mismo instalador se utiliza para el recorrido físico. La
reversión requiere conservar el origen real de la instalación y
sus datos. Si el origen es B.1 o `ea39287`, también pueden
requerirse copias de scripts compatibles con ese origen.
[Procedimiento del propietario](owner-physical-checks.md).
