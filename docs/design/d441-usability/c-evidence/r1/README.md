# D.4.4.1-C.2-R.1 · DEF-D441-C-01

Investigación y revisión documental del 14 de diciembre de 2026. DEF-D441-C-01 identifica la confirmación engañosa de eliminación. OBS-D441-C-01 corresponde a la presentación del brillo y sigue abierta.

El producto mostró éxito con el modo ausente del catálogo en memoria. Tras un fallo de escritura de ConfigEntry, **el modo reapareció** tanto después de la parada ordenada como de SIGKILL de Core. El propietario aceptó **B** como base conceptual. La UI distinguiría revisión aplicada de guardado sin confirmar y permitiría una consulta deliberada de solo lectura. B no corrige la escritura de Core. Su implementación requiere autorización separada. C.3 sigue detenida. D441-21/L03 continúa fallida y las nueve variantes parciales conservan su estado.

## Material para auditoría

- [Causa raíz](causa-raiz.md) · [APIs de Core por versión](apis-core.md) · [Huellas y funciones de las cinco etiquetas](evidence/core-source.json).
- [Reproducción, reinicio y red en HAOS](reproduccion.md) · [Resultados de reinicio](evidence/installed-restarts.json) · [Trazas de red](evidence/installed-network.json) · [Retirada de la VM](evidence/lifecycle.json).
- [Sonda de navegador](probes/installed.mjs) · [Sonda de Core](probes/audit-core.py) · [Instrumento del laboratorio](probes/lab.sh) · [Manifiesto SHA-256](SHA256SUMS.txt).
- [Alternativas de arquitectura](arquitectura.md) · [Contrato ES/EN y Comprobar estado](contrato-propuesto.md) · [Matriz de operaciones](matriz-operaciones.md).
- [Original y ajuste visual](comparacion-visual.md) · [HTML aislado ajustado](confirmacion-propuesta.html) · [Diff documental sin aplicar](propuesta.diff).
- [Alcance exacto de R.2, pruebas, validación física y pendientes](alcance-pruebas.md) · [Resultados originales de C.2](../laboratory-c2.md).

## Identidad e integridad

Base documental `5a9fe645c278648e2da99ff90e073509217ff441` en `feat/v0.1.0-alpha.3-c2`. `main` en `a04e925b9fea426464742644943fd79bb4ed9550`. La revisión se publica en la rama del PR #3, abierto en borrador. Versión `0.1.0-alpha.3`. El candidato `dab1c5e47c059128683573c060bcf80fa783e8ba` y la revisión documental comparten el árbol funcional `1de2fd0726d74941ebbccd0af535c0ba4128f2ef`. El instalador vigente conserva su SHA-256 `035051620111b44c2819bd24a3772dc5d5793d4d5c6560639f9c106ba1ffa1f1`. [PR #3](https://github.com/abel-smart-home/smart-led-manager/pull/3).

Se comprobaron las 20 huellas originales antes de editar y se conservaron las evidencias instaladas, las sondas y la maqueta original. Se verificó el texto del diff con `git apply --check --whitespace=error` y la sintaxis de los cambios propuestos. Pasaron Ruff y las 44 pruebas frontend del código publicado. La maqueta aislada se comprobó en Chromium y se capturó en escritorio claro y móvil oscuro. Pytest con cobertura de ramas se detuvo localmente porque el módulo `fcntl` de Home Assistant no está disponible en Windows. Los ensayos instalados se reutilizaron. [CI de la base documental](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49078549516).
