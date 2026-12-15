# Comparación visual de C.3

Capturas del componente instalado en Home Assistant Core 2026.11.3 sobre Linux, con Chromium y luces Demo. Ambas series muestran el mismo caso `REF-D441-05`, modo encendido de color violeta, efecto fijo y brillo nulo guardado. El árbol previo es el de `e18bdc1`, capturado en la CI documental de `a0de69e`. El árbol posterior es el de `2a530a0`. [Manifiesto anterior](evidencia/antes.json) · [Manifiesto posterior](evidencia/despues.json) · [Artefacto anterior](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49471520485/artifacts/16846238871) · [Artefacto posterior](https://github.com/abel-smart-home/smart-led-manager/actions/runs/49475333202/artifacts/16849661522).

| Dispositivo y tema | Antes | Después |
| --- | --- | --- |
| Escritorio claro, 1280 × 900 | [Captura](evidencia/antes-desktop-light.png) | [Captura](evidencia/despues-desktop-light.png) |
| Escritorio oscuro, 1280 × 900 | [Captura](evidencia/antes-desktop-dark.png) | [Captura](evidencia/despues-desktop-dark.png) |
| Móvil claro, 390 × 844 | [Captura](evidencia/antes-mobile-light.png) | [Captura](evidencia/despues-mobile-light.png) |
| Móvil oscuro, 390 × 844 | [Captura](evidencia/antes-mobile-dark.png) | [Captura](evidencia/despues-mobile-dark.png) |

La vista anterior muestra la escala y el deslizador deshabilitado, situado al máximo al reabrir. C.3 deja el resumen «Brillo / Sin modificar», añade la ayuda y conserva la casilla. La barra de simulación mantiene su color ilustrativo y la leyenda indica que el modo carece de brillo configurado. En móvil, la leyenda se ajusta al ancho del formulario. Chromium confirmó que el panel cabe en el ancho de ambas ventanas y los metadatos registran el tema aplicado a cada captura.

Las capturas se guardaron desde el navegador sin editar las imágenes. La alineación vertical varía porque la ejecución anterior centró el deslizador y la posterior centró el resumen que ocupa su lugar. La barra lateral pertenece a Home Assistant. La comparación corresponde a la presentación y al comportamiento del editor sobre el entorno Demo.
