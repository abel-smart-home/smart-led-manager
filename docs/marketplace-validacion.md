# Validación de Marketplace

## Primera estable 0.1.0

Marketplace distribuye el tag de la [release estable](https://github.com/abel-smart-home/smart-led-manager/releases/tag/0.1.0)
mediante el repositorio personalizado. La [guía de instalación](installation.md)
incluye la actualización desde alpha.3 o desde `25495e1`. Ambos orígenes
usan el mismo dominio y los mismos esquemas de ConfigEntry y Store.

### Comprobaciones automatizadas

- Verificar que GitHub identifica `0.1.0` como release pública, estable
  y Latest, y que el tag apunta al SHA aprobado de `main`.
- Comparar el manifest del tag, el ZIP manual y su SHA-256. Verificar que
  el árbol del tag incluye `hacs.json` y todos los archivos instalables.
- Comparar el árbol funcional con alpha.3 y `25495e1`. Los cambios de
  versión se limitan al manifest, la constante y el valor de respaldo
  del panel.

### Recorrido en Home Assistant de laboratorio

| Caso | Comprobación |
| --- | --- |
| MP-01 | Añadir el repositorio por enlace y comprobar que `0.1.0` se ofrece como estable con Pre-release desactivado. |
| MP-02 | En la instalación alpha.3, aplicar la estable, reiniciar Core y comprobar la misma entrada y entidades. |
| MP-03 | Desde el estado identificado por `25495e1`, seleccionar `0.1.0` con **Instalar otra versión** y conservar el inventario y las opciones. |
| MP-04 | Verificar tras reiniciar el modo existente, la luz Demo, el panel, el diagnóstico y el estado de actualización. |

Registrar el resultado, Core, entorno y referencias ensayadas. La
disponibilidad por API de GitHub y las validaciones de CI se registran
por separado de la experiencia de actualización en la interfaz de Home
Assistant.

## Evidencia histórica de alpha.3

En VirtualBox con HAOS 18.4, Core 2026.12.3 y una luz Demo, la campaña
D.4.6 aprobó 11/11 comprobaciones de alta, clasificación, instalación,
reinicio y persistencia. El paquete instalado correspondía al tag
`0.1.0-alpha.3` (`747ad3438bfc1e2d74fa73da5534da44d2be9c33`).
Ese recorrido usó el canal de pre-releases y acredita el caso de laboratorio
documentado.
[Informe original de laboratorio](https://github.com/abel-smart-home/smart-led-manager/releases/download/0.1.0-alpha.3/marketplace-validacion-0.1.0-alpha.3.md).

Las observaciones físicas con Raspberry Pi 5, Zigbee y voz están en
[D.4.6](haos-d46-consolidacion.md) y se conservan por entorno y candidato.
