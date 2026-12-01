# Recuperación en Home Assistant Core

Las capturas proceden de un navegador con Smart LED Manager instalado en
Core 2026.11.3. La comparación usa el tema claro con ventana de 1280 × 900
y el tema oscuro con ventana de 390 × 844. Las referencias aprobadas son
capturas de página completa. Las vistas largas instaladas se documentan
en dos posiciones de desplazamiento.

El propietario aprobó la revisión visual el 30 de noviembre de 2026 en
HAOS VirtualBox con Core `2026.11.3` y el SHA
`2735c9765c7c2629b8fcabb5f201b087b52b25d8`, sin observaciones adicionales.
[Registro de validación](../../haos-test-plan.md#recuperación-d1-en-haos-virtualbox).

| Vista | C.2.6 | Maqueta D.1 | D.1 instalada |
| --- | --- | --- | --- |
| Escritorio claro | [Recuperación](desktop-c26-recovery.png) | [Escritorio](../d1-reference/desktop.png) | [Ajustes](desktop-recovery.png) · [Demostración](desktop-recovery-demo.png) |
| Móvil oscuro | [Recuperación](mobile-c26-recovery.png) | [Móvil](../d1-reference/mobile.png) | [Ajustes](mobile-recovery.png) · [Demostración](mobile-recovery-demo.png) |

- C.2.6 mostraba una explicación y una demostración. D.1 conserva la
  navegación y la demostración de la pantalla existente. Añade en orden
  la reconexión, perfil, resumen, verificación y acciones de edición.
- Se usa la barra lateral, tipografía y tema de Home Assistant. En móvil
  las acciones se disponen en dos filas como en la maqueta. Los controles
  de verificación quedan junto a su descripción y el tamaño de la casilla
  se mantiene al envolver el texto.
- **Guardar** se habilita con un borrador válido y modificado. El aviso de
  conflicto usa el diálogo y los mensajes del panel. La simulación de
  fallo de guardado y el selector de tema de la cabecera pertenecen al
  laboratorio de la maqueta. Para el rechazo real se probaron ediciones
  desde el panel y el flujo nativo con revisiones distintas.
- Chromium comprobó que la demostración conserva la revisión del catálogo
  y el estado de la luz. Las capturas muestran el panel en Core con Demo.

La carpeta del componente de C.2.6 tiene el mismo árbol Git en
`fa0c947fa2cdc7a03214d325edef6c0348f775cf` y en el commit de su artefacto,
`ee7f8b6b20342561ab38e244dc55c35e8e70b157`.
[Artefacto de C.2.6](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46479042442/artifacts/15406697522).

Las cuatro capturas de D.1 proceden del SHA instalable
`2735c9765c7c2629b8fcabb5f201b087b52b25d8`.
[Artefacto de D.1](https://github.com/abel-smart-home/smart-led-manager/actions/runs/46493689036/artifacts/15411269711).
