# Recuperación D.1

El propietario aprobó el diseño funcional y visual el 30 de noviembre de
2026. Esta revisión se aplica a **Configuración → Recuperación**. El resto
del centro sigue referenciado por el prototipo v1.0 y las capturas de C.2.

| Referencia aprobada | SHA-256 |
| --- | --- |
| [Maqueta HTML v1.1](Smart_LED_Manager_prototipo_v1.1_D1.html) | `a1874e40e218bc9b67349fcfeec3fdaf0b23ea802b8ad68d273835fd7f28abf5` |
| [Escritorio claro](desktop.png) | `37c4c11f4216f25cb1f415c06664ecd033f5ed58ba21cb82b875e8d8ceaad143` |
| [Móvil oscuro](mobile.png) | `306bfa6245e96e82653d6e922bfa9b4e954bd0e5a898bfcb561dfd032d18d779` |

El contrato funcional queda recogido aquí a partir del diseño aprobado y
la instrucción de implementación del propietario. Los archivos visuales de
la tabla son copias intactas. La cabecera de laboratorio, la barra lateral
ficticia y los guardados simulados pertenecen a la maqueta.

## Orden y comportamiento

1. **Volver**, **Inicio**, título **Recuperación**.
2. **Recuperación automática**, ajuste de reconexión, perfil, límites
   personalizados cuando corresponda, cantidad y tiempos de espera calculados.
3. **Verificación de estados**, ajuste de comprobación, ventana adicional
   cuando esté habilitada y aviso sobre el alcance de los reportes.
4. **Restablecer valores**, **Cancelar** y **Guardar**. El restablecimiento
   modifica el borrador. El guardado requiere confirmación de la revisión
   activa y, ante rechazo, mantiene el borrador. Volver, Inicio y Cancelar
   ofrecen el diálogo habitual cuando hay cambios.
5. **Demostración de recuperación**, tira de ejemplo y acciones para simular
   desconexión, reconexión y reinicio. La demostración responde al borrador
   y permanece en el navegador.

| Perfil | Reintentos adicionales | Espera inicial | Espera máxima |
| --- | ---: | ---: | ---: |
| Básico | 3 | 10 s | 60 s |
| Equilibrado | 8 | 5 s | 60 s |
| Persistente | 12 | 10 s | 120 s |
| Personalizado | 0–12 | 2–30 s | inicial–120 s |

Equilibrado tiene la secuencia **5, 5, 10, 20, 40, 60, 60 y 60 s**. Al
actualizar C.2.6 se conservan estos valores, la reconexión habilitada y la
verificación desactivada. La ventana adicional parte de 5 s y admite 2–20 s.
Diagnóstico informa de la entrega por luz autorizada. Los resultados
coincidentes describen el estado que reportó Home Assistant.

[Correspondencia técnica](../backend-mapping.md) ·
[Comparación en Core](../d1-evidence/README.md) ·
[Casos D1-01 a D1-10](../../haos-d1-checks.md)
