# Comprobaciones parciales de B.3

El alcance de este registro es técnico y de laboratorio con Demo.
La validación integral D441-01 a D441-25 conserva 0 de 25 casos y
sus variantes físicas siguen pendientes.

| Caso | Evidencia prevista en las pruebas de B.3 |
| --- | --- |
| D441-01 | Liberación explícita y repetición, intención vigente, Store y ausencia de un ganador intermedio. |
| D441-02 | Liberación detectada y coexistencia con control solicitado en una luz. |
| D441-03 | Aviso ad hoc prioritario, vencimiento conservado, vuelta a Apagada si resulta ganadora y ausencia de ganador. |
| D441-04 | Tres luces en el laboratorio, aislamiento, IDs similares y rechazo mediante sesiones WebSocket autenticadas. |
| D441-05 | Fallo inyectado de Store, reparación deliberada, revisión obsoleta y etiquetas traducidas. |
| D441-22 y D441-23 | Comparación de Diagnóstico en cuatro combinaciones, foco y teclado. |
| D441-24 | Configuración recargada, persistencia y revisión del coordinador. |
| D441-25 | Pruebas locales y validadores de la rama. |

Las pruebas del Store usan un directorio temporal y una inyección
controlada en su escritura atómica. Las pruebas de navegador usan
las entidades Demo del contenedor oficial. REF-D441-12 se ejerce
con un conflicto real de revisión, registrando que se preservó el
manual creado por otra acción. El fallo de Store tiene su propia
prueba y resultado. En la pantalla instalada se conservan el tema,
la navegación y la descarga nativa. La tarjeta añade el ID literal
y las zonas conocidas, y el detalle técnico se agrupa en secciones
desplegables. La interfaz excluye los mandos de la maqueta.

La matriz de referencia ejecuta Core 2026.11.0, 2026.11.2 y 2026.11.3.
Las capturas corresponden al navegador sobre Core 2026.11.3 cuando
finaliza el recorrido. Las pruebas locales de Windows acompañan esa
matriz con la limitación de `fcntl` del complemento de pytest.
Core 2026.12.0 y 2026.12.2 conservan sus evidencias de etapas
anteriores. CI-01, CI-02 y CI-03 mantienen su seguimiento
independiente. [Investigación de CI](../research/ci-investigation.md).
