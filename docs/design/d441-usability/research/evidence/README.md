# Evidencia reproducible

## Ejecuciones de esta etapa

| Entorno y verificación | Resultado |
|---|---|
| Windows, Python 3.14.4, Core 2026.11.2, Ruff | Aprobado. Revisado también al cerrar esta carpeta. |
| Node.js 24.16.0 · pruebas frontend | 21 aprobadas. |
| Windows · ejecución pytest íntegra | Bloqueada durante arranque del plugin HA por `fcntl`. |
| Windows · ejecución parcial de pytest con cobertura de ramas | 294 aprobadas, 3 omitidas, 59 subpruebas aprobadas, 5 avisos y 80,42 %. Excluye `tests/test_ha_integration.py` y el plugin Linux. No es la matriz oficial. |
| Core in-process 2026.11.2 · servicios, persistencia, eliminación y metadatos | Escenarios registrados en [resultado estructurado](core-2026.11.2.json). Luces sintéticas, nuevos usuarios efímeros y Store en directorio temporal. |
| Core in-process 2026.11.0, 2026.11.3 y 2026.12.0 | [11.0](core-2026.11.0.json) · [11.3](core-2026.11.3.json) · [12.0](core-2026.12.0.json). Se usaron paquetes Core aislados sobre las dependencias del venv local, sin presentarlos como entornos completos ni sustituir la matriz de CI. |
| Chromium con páginas locales y maqueta | Dos intentos con perfil desechable, ambos con pérdida de contexto por navegación sin cierre del target. [Traza](cdp-local.json) · [Captura de la maqueta](prototype-focus-dialog.png). |
| Logs oficiales de CI | [Extracto con IDs, tiempos y errores](ci-history.json), [análisis](../ci-investigation.md). Sin trabajos nuevos. |
| HAOS 18.4, Core 2026.12.0 en VirtualBox | Candidato aprobado extraído después de cotejar su ZIP en una sola VM aislada con dos luces Demo. Siete mutaciones en el catálogo, comparación del selector abierto, nueva pestaña y recarga normal. Prueba adicional de reapertura y referencias quitadas. [Traza](haos-selector-2026.12.0.json) · [Captura](haos-selector-2026.12.0.png) · [Reapertura y referencias](haos-selector-2026.12.0-reopen.json). |
| Contenedor oficial Linux, Core 2026.11.0 en la misma VM | [Siete mutaciones](container-selector-2026.11.0.json) · [Captura](container-selector-2026.11.0.png) · [Reapertura y referencias](container-selector-2026.11.0-reopen.json) · [Liberación manual con Demo y recarga](container-manual-2026.11.0.json). |
| Contenedor oficial Linux, Core 2026.11.2 en la misma VM | [Siete mutaciones](container-selector-2026.11.2.json) · [Captura](container-selector-2026.11.2.png) · [Reapertura y referencias](container-selector-2026.11.2-reopen.json). |
| Contenedor oficial Linux, Core 2026.11.3 en la misma VM | [Siete mutaciones](container-selector-2026.11.3.json) · [Captura](container-selector-2026.11.3.png) · [Reapertura y referencias](container-selector-2026.11.3-reopen.json). |
| Zigbee, Matter Hub y Alexa | Sin actuaciones sobre hardware ni comprobaciones físicas. |

La base **histórica**, de otra ejecución, es 339 pruebas Python en cada Core 2026.11.0, 2026.11.2 y 2026.11.3, cobertura de ramas 86,90 % y 21 pruebas frontend. Hassfest y HACS/Marketplace estaban aprobados en el PR documental. Chromium push tuvo los dos fallos conservados. Las cifras anteriores no se agregaron a las ejecuciones de esta etapa. [CI del PR](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999757448) · [Validadores históricos](https://github.com/abel-smart-home/smart-led-manager/actions/runs/47999757382).

## Reproducción local

Desde la raíz del checkout, con la versión de Core y dependencias disponibles:

```powershell
$env:PYTHONPATH = (Get-Location).Path
.venv/Scripts/python.exe docs/design/d441-usability/research/evidence/core-probe.py
node docs/design/d441-usability/research/evidence/cdp-probe.mjs 'C:/Program Files/Google/Chrome/Application/chrome.exe'
.venv/Scripts/ruff.exe check .
node --test tests/frontend/*.test.mjs
.venv/Scripts/python.exe -m pytest -p no:pytest_homeassistant --cov --cov-report=term --ignore=tests/test_ha_integration.py -q
```

En Linux usar la orden oficial de [CI](../../../../../.github/workflows/ci.yml), con su plugin y sin exclusiones. La sonda Python inicializa registros reales y compara estados, IDs y mensajes del manejador oficial de `get_services`; no arranca un servidor HA ni prueba autenticación por red. El fallo se inyecta en la instancia del Store de prueba, sin tocar servicios globales o el componente. Cada ejecución elimina su directorio de configuración. El instrumento Chromium crea y retira dos perfiles nuevos y escribe evidencia ya filtrada de su navegador local. No contiene credenciales ni registra frames de autenticación. Puede regenerar la captura y la traza con los tiempos de la ejecución nueva.

Los intentos previos del instrumento nativo quedan registrados. El primero agotó la espera del editor. El segundo intentó crear otra zona para una luz ya asignada y Core lo rechazó. El tercero completó el alta de modo y se detuvo antes del renombre al cerrar inadvertidamente la edición de la acción. La ejecución consolidada continuó desde ese alta. En el contenedor 2026.11.0, el alta inicial de la cuenta temporal agotó el tiempo de transporte. Recuperar el aprovisionamiento con un nombre temporal distinto permitió terminar el recorrido. [Intento 1](haos-selector-2026.12.0-attempt1.json) · [Intento 2](haos-selector-2026.12.0-attempt2.json) · [Intento 3](haos-selector-2026.12.0-attempt3.json).

Para reproducir el recorrido nativo, seguir el [protocolo de referencia](../../selector-investigation.md) con el ZIP comprobado, dos luces Demo autorizadas y un perfil dedicado. Abrir el script con las acciones Activar modo, Seleccionar modo por zona y Ejecutar aviso. En un cliente WebSocket administrativo aparte, obtener la revisión con `editor/status`, efectuar la mutación vigente y esperar que la revisión aplicada coincida. Comparar las opciones con una consulta independiente `get_services` y anotar si el documento original envía esa consulta. Para el caso de reapertura, volver de la acción al listado de scripts y regresar por navegación nativa sin recargar. Hacer la comparación F5 en el mismo perfil. Conservar la lista previa, la posterior y el ID del backend, y omitir las credenciales de las trazas.

Los cuatro recorridos incluyeron las 28 observaciones de consola nativa y la reapertura representativa por versión. Quedan por reproducir el reinicio durante un fallo de escritura real y las causas exactas de los fallos de CI. Las comprobaciones de esta carpeta no acreditan los casos de aceptación ni validación física.

La VM desechable se retiró después de guardar la evidencia. Su invitado se bloqueó durante la parada y no respondió al apagado ACPI. Se apagó únicamente esa VM. VirtualBox la desregistró y devolvió un error al borrar su disco. Se comprobó el UUID, la ruta y que el disco ya no estaba adjunto antes de retirar la copia y la carpeta temporal. Las cinco VM preexistentes y el respaldo de origen se conservaron, y los puertos de laboratorio quedaron cerrados. [Verificación de la retirada](lab-lifecycle.json).
