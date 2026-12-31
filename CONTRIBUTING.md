# Contribuir a Smart LED Manager

Gracias por ayudar. El proyecto prioriza comportamiento predecible: ninguna luz
no autorizada debe recibir órdenes y una solicitud oculta debe conservar su
estado actual para recuperarse cuando termine la superior.

## Antes de comenzar

1. Lee [AGENTS.md](AGENTS.md), [arquitectura](docs/architecture.md),
   [requisitos](docs/requirements.md) y [hoja de ruta](docs/roadmap.md).
2. Abre o enlaza un issue para cambios de alcance o comportamiento observable.
3. Parte del `main` remoto más reciente y trabaja en una rama; no desarrolles
   directamente sobre `main`.
4. Mantén separado el motor puro de la orquestación de Home Assistant.

No fusiones, etiquetes, publiques una release ni envíes el proyecto al catálogo
de Marketplace sin autorización expresa del propietario.

## Entorno local

La suite completa usa Linux con Python `3.14.2` o posterior. Los pines
predeterminados son Core y `pytest-homeassistant` 2026.12.3.

```bash
python3.14 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements_test.txt
.venv/bin/python -m pip check
```

Para probar otra variante, instala Core y el plugin con la misma versión
y conserva `constraints_test.txt`. La matriz incluye 2026.11.0, 2026.11.2,
2026.11.3 y 2026.12.3. [Registro y reproducción](docs/mantenimiento-alpha3.md).

## Reglas de implementación

- Usa APIs asíncronas oficiales; no interceptes ni modifiques servicios
  globales de Home Assistant.
- Conserva la lista explícita de luces permitidas en todas las rutas.
- Mantén rate limit, deduplicación, cancelación de trabajo obsoleto y reintentos
  acotados en cada camino que produzca una orden.
- No conviertas `unknown` o `unavailable` en valores numéricos.
- Persiste UTC de pared; usa tiempo monotónico sólo para demoras del proceso.
- Agrega pruebas enfocadas al cambio. Prueba el motor exhaustivamente sin Home
  Assistant y el comportamiento visible a través de APIs públicas cuando sea
  práctico.
- Añade módulos sólo cuando posean comportamiento real.

## Puertas locales

```bash
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/python -m pytest --cov
node --test tests/frontend/*.test.mjs
```

En Windows nativo el paquete oficial importa `fcntl`, que requiere una
plataforma POSIX. Registra esa limitación cuando uses Windows para Ruff
o frontend y usa la matriz Linux para acreditar la suite completa.

El pull request también debe superar hassfest y HACS Action sin exclusiones.
Una prueba o simulación no cuenta como resultado físico de HAOS, Zigbee,
GLEDOPTO, Alexa o Matter Hub.

## Documentación, versiones y terceros

- Documenta primero en español y conserva los textos de interfaz en inglés y
  español.
- Actualiza `CHANGELOG.md` y la hoja de ruta ante cambios visibles o alcance
  aprobado diferido.
- Mantén sincronizados manifest, constante de versión, changelog, paquete
  Python, ZIP, tag y release. La primera estable usa `0.1.0`.
  [Procedimiento de publicación](docs/release.md).
- Usa las restricciones de `constraints_test.txt` para reproducir la
  matriz de Home Assistant, sin añadir dependencias al manifest.
- Revisa [docs/community-audit.md](docs/community-audit.md) antes de reutilizar
  material y conserva todas las obligaciones en `THIRD_PARTY_NOTICES.md`.

## Pull request

Describe el problema, la solución, riesgos, pruebas ejecutadas y pruebas no
ejecutadas con su motivo. Incluye capturas sólo cuando la interfaz cambie. No
mezcles refactors no relacionados. La aprobación del PR no autoriza por sí sola
una release ni una prueba física no registrada.
