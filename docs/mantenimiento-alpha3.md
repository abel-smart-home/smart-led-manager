# Mantenimiento posterior a Smart LED Manager 0.1.0-alpha.3

La campaña revisada el 31 de diciembre de 2026 se limita a herramientas de
desarrollo, CI y documentación. La [pre-release oficial](https://github.com/abel-smart-home/smart-led-manager/releases/tag/0.1.0-alpha.3)
conserva su tag, ZIP y componente. La hoja de ruta mantiene beta.1 aplazada
y el [registro D.4.6](haos-d46-consolidacion.md) conserva sus pendientes físicos.

## Cambios revisados

| PR | Resultado técnico |
| --- | --- |
| [#4](https://github.com/abel-smart-home/smart-led-manager/pull/4) | Los tres jobs de frontend y navegador usan `actions/setup-node@v7` y mantienen Node 24. |
| [#7](https://github.com/abel-smart-home/smart-led-manager/pull/7) | Ruff `>=0.17.8,<0.18`. La aserción de limpieza usa `asyncio.to_thread` para comprobar el archivo sin bloquear el bucle. La excepción de `ASYNC240` se aplica únicamente a la sonda histórica `core-probe.py`, preservada byte por byte. |
| [#10](https://github.com/abel-smart-home/smart-led-manager/pull/10) | Core y `pytest-homeassistant` quedan fijados juntos a 2026.12.3. La matriz conserva las variantes 2026.11 y comprueba con `pip check` las dependencias de cada entorno. Se mantiene `habluetooth==9.0.0`. |

El PR #10 original produjo `ResolutionImpossible` al combinar Core
2026.11.2 y el plugin 2026.12.3. El plugin exige la misma versión de Core.
[Documentación oficial](https://contributors.home-assistant.io/marketplace/guides/testing/).

## Matriz y cobertura

La [auditoría conjunta](https://github.com/abel-smart-home/smart-led-manager/actions/runs/53043009983)
ejecutó 404 pruebas Python por variante y 48 de frontend. Aprobaron Ruff,
Chromium, `browser_update`, Hassfest y HACS/Marketplace.
[Validadores](https://github.com/abel-smart-home/smart-led-manager/actions/runs/53043009778).

| Core y plugin | Python aprobadas | Cobertura total con ramas | Cobertura específica de ramas |
| --- | ---: | ---: | ---: |
| 2026.11.0 | 404 | 87,74 % | 81,21 % |
| 2026.11.2 | 404 | 87,74 % | 81,21 % |
| 2026.11.3 | 404 | 87,74 % | 81,21 % |
| 2026.12.3 | 404 | 87,74 % | 81,21 % |

La cobertura total se calcula con las líneas y las ramas de Coverage.py.
La cobertura específica contabiliza 1.655 de 2.038 ramas. Los informes
por archivo coinciden con la [línea base de alpha.3](https://github.com/abel-smart-home/smart-led-manager/actions/runs/50932888707)
para las tres versiones 2026.11 y con la
[validación aislada de 2026.12.3](https://github.com/abel-smart-home/smart-led-manager/actions/runs/53042592333).
El umbral total de CI continúa en 80 %.

El formateador de Ruff 0.17.8 propone cambios en 16 archivos de la base
publicada. El único archivo Python ajustado en esta campaña,
`tests/test_storage.py`, pasa el chequeo de formato. Los cambios de formato
del componente se aplazan para conservar la identidad de los archivos
publicados. La puerta de CI sigue ejecutando `ruff check .`.

### Advertencias de Core 2026.12.3

| Origen emisor | Categoría | Cantidad | Ubicación o motivo |
| --- | --- | ---: | --- |
| Home Assistant Core | `NotAppKeyWarning` de aiohttp | 64 | `components/http/server.py:393`, clave de aplicación `hass` de compatibilidad. |
| Home Assistant Core | `NotAppKeyWarning` de aiohttp | 2 | `components/http/const.py:94` y `components/http/auth.py:250`, claves en una petición de la prueba WebSocket. |
| Home Assistant Core | `DeprecationWarning` | 1 | `components/http/server.py:249`, herencia de `aiohttp.web.Application`. |
| Dependencia externa `backoff` | `DeprecationWarning` | 4 | `_decorator.py:201` y `_async.py:11,127,128`, uso de `asyncio.iscoroutinefunction` en Python 3.14. |
| Smart LED Manager, herramientas de prueba y otros | Advertencias propias | 0 | Las pruebas aparecen como contexto de ejecución de los avisos de Core. |

Las cinco advertencias de obsolescencia aparecen también en la matriz
2026.11. Los 66 avisos restantes corresponden al código HTTP de Core
2026.12.3. Se conservan visibles en CI y quedan sujetos a la evolución de
Core, aiohttp y backoff.
[Resumen íntegro en GitHub Actions](https://github.com/abel-smart-home/smart-led-manager/actions/runs/53043009983/job/164246771666).

## Reproducción y referencias

En un entorno Linux con Python 3.14.2 o posterior y Node 24, sigue
[CONTRIBUTING.md](../CONTRIBUTING.md). Para una variante de Core distinta de
la predeterminada, instala los requisitos y después el par de versiones
coincidentes, como en CI.

```bash
core=2026.11.0
.venv/bin/python -m pip install -r requirements_test.txt
.venv/bin/python -m pip install -c constraints_test.txt --upgrade --force-reinstall \
  "homeassistant==$core" "pytest-homeassistant==$core"
.venv/bin/python -m pip check
.venv/bin/ruff check .
.venv/bin/python -m pytest --cov --cov-report=term-missing --cov-report=xml
node --test tests/frontend/*.test.mjs
```

La referencia publicada es
`747ad3438bfc1e2d74fa73da5534da44d2be9c33`. El árbol instalable de referencia
es `958576722f12d94a2c0ebe91849cb991b1061e8d`. Para una revisión de
mantenimiento, `git diff --exit-code 0.1.0-alpha.3 HEAD -- custom_components hacs.json`
comprueba la igualdad de los archivos y metadatos distribuidos.

El ZIP oficial tiene SHA-256
`a4fb3dac865720baf5c11a9073108e6935117e35e6b50733fccde12e1da54eb1`.
Las pruebas de actualización y reversión de navegador conservan sus SHA
históricos. El [tag de archivo CI-R1/CI-R2](https://github.com/abel-smart-home/smart-led-manager/tree/archive/ci-r1-ci-r2-2026-12)
preserva la investigación previa.
