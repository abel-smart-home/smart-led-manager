# Sondas de C.2-R.2

La ejecución publicada se realizó en una VM nueva **SLM-C2-R2-Disposable**, HAOS 18.4 y Core 2026.12.2, con una luz Demo y una cuenta sintética. El puerto 18130 del anfitrión estaba enlazado solo a `127.0.0.1` y reenviaba al puerto 80 de esa VM. El procedimiento de fallo de escritura es exclusivamente para la VM desechable. La copia del catálogo que se aparta pertenece al fixture y se devuelve con Core detenido. [Ciclo de vida](../ciclo-laboratorio.json).

## Instrumentos

| Sonda | Finalidad |
| --- | --- |
| [slm-r2-probe.mjs](slm-r2-probe.mjs) | Compara ambos módulos servidos, registra revisión y tramas del navegador, y recoge persistencia normal, fallo controlado y dos cortes de socket. Verifica nombre y reenvío de la VM. |
| [lab.sh](lab.sh) | Preparación y actualización de la VM, huellas del archivo de opciones y reinicio. Reconstruido desde el [instrumento R.1](../../r1/probes/lab.sh) y el procedimiento usado en R.2. La parada por SIGKILL pertenece al antecedente de R.1. |
| [slm-r2-regression.mjs](slm-r2-regression.mjs) | Comprueba conflicto de revisión, nuevo intento explícito, retirada del interruptor y confirmación genérica de zona. Permite repetir solo la prueba de navegador con `focus-only`. |
| [slm-r2-mode-regression.mjs](slm-r2-mode-regression.mjs) | Copia del [test instalado de la rama](../../../../../../tests/frontend/ha-mode-deletion.mjs) con la ruta del import adaptada. Conserva sus aserciones. |
| [slm-r2-existing-session.mjs](slm-r2-existing-session.mjs) | Reutiliza el fixture ya creado al repetir la regresión. La contraseña sintética se pasa en `SLM_R2_LAB_PASSWORD` y el token transitorio queda en memoria. |
| [slm-r2-visual.mjs](slm-r2-visual.mjs) | Capturas comparables del componente anterior y del candidato con respuestas WebSocket simuladas y catálogo idéntico. Complementa las capturas en HAOS. |

Los archivos recuperados del laboratorio solo cambian en las rutas de importación necesarias para esta carpeta. La repetición satisfactoria empleó `Emulation.setFocusEmulationEnabled`, lectura UTF-8 y las aserciones originales de foco. Se conserva el primer intento fallido con el diagnóstico posterior de que el documento no tenía foco. [Primer intento](../haos-d441-21.json) · [Diagnóstico](../haos-conflicto-e-interruptor.json) · [Repetición](../haos-regresion-final.json).

## Reproducción en un entorno nuevo

1. Inicia la VM desechable con el medio oficial de HAOS. Configura NAT y el reenvío de 18130 a 80 por loopback. El ensayo empleó una unidad óptica de solo lectura montada en `/tmp/slm-media` dentro de la VM.
2. Genera dos archivos tar de laboratorio desde Git que incluyan solo `custom_components/smart_led_manager`. Usa `dab1c5e47c059128683573c060bcf80fa783e8ba` para `baseline.tar.gz` y `e18bdc14735d52d5b8c6e1c6687395e2400c071c` para `candidate.tar.gz`. Coloca ambos con `lab.sh` en ese medio. Arranca Core y provisiona el fixture con `sh /tmp/slm-media/lab.sh provision` dentro de la VM.
3. Desde la raíz del repositorio, pasa la ruta de Chromium, una carpeta de salida, la ruta de VBoxManage y el UUID de esa VM como argumentos a `node docs/design/d441-usability/c-evidence/r2/probes/slm-r2-probe.mjs`. Usa un checkout cuyo árbol del componente sea el del candidato para el cotejo de los módulos servidos. Durante el reinicio, espera a que termine el arranque y la consola esté disponible antes de consultar otra huella. Repite solo la lectura si la consola truncó un comando.
4. Para la comprobación separada, configura una contraseña temporal para la cuenta sintética `visual-test`, expórtala en `SLM_R2_LAB_PASSWORD` de forma local y ejecuta `slm-r2-regression.mjs` con Chromium y la salida. El argumento adicional `focus-only` repite el recorrido de modos y foco sobre el fixture ya preparado.
5. Para la comparación aislada, ejecuta `slm-r2-visual.mjs` con Chromium y una carpeta de salida. Su servidor local usa archivos de Git y respuestas de prueba. Para la suite Python del candidato, el laboratorio usó `python -m pytest --cov --cov-branch` dentro de un contenedor Linux separado de la VM, con la imagen de Core 2026.12.2 y `pytest-homeassistant==2026.12.2`. [Resultado](../pytest-linux.png).

[Imagen de HAOS usada en el laboratorio](https://github.com/home-assistant/operating-system/releases/tag/18.4).
