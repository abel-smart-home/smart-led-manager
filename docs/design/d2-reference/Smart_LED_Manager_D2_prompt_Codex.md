# Instrucciones para Codex — Smart LED Manager 0.1.0-alpha.3 · D.2

El propietario aprobó la propuesta funcional y visual D.2 (prototipo v1.2) el 30 de noviembre de 2026 y solicita implementarla. Implementa exclusivamente D.2: políticas temporales de avisos y reglas por eventos, pausa/reanudación por luz, caducidad y traspaso seguro durante recargas compatibles. No avances a D.3, D.4 ni beta.1.

## 1. Base y flujo de trabajo

- Fuente de verdad: https://github.com/abel-smart-home/smart-led-manager
- Rama existente: `feat/v0.1.0-alpha.3-c2`.
- PR #3 abierto en borrador: https://github.com/abel-smart-home/smart-led-manager/pull/3
- SHA funcional D.1 aprobado: `2735c9765c7c2629b8fcabb5f201b087b52b25d8`.
- Último HEAD documental verificado: `7fba4bc71c073fa308aa408034a4a1c2a786a789` (árbol funcional idéntico a D.1).
- `main` observado: `a04e925b9fea426464742644943fd79bb4ed9550`.
- Versión oficial: `0.1.0-alpha.3`, sin incremento.

Consulta el estado remoto real, AGENTS.md, roadmap, arquitectura, requisitos, navegación, backend-mapping, diseño, changelog, pruebas y código vigente antes de modificar archivos. No hagas reset al SHA funcional ni pierdas los commits documentales o cambios nuevos. Si hay divergencias relevantes, informa y no sobrescribas. No modifiques main, fusiones, publiques releases, etiquetes, cierres PR ni elimines ramas. Trabaja en la rama existente y conserva el PR #3 en borrador.

## 2. Archivos vinculantes del paquete

- `Smart_LED_Manager_D2_diseno_aprobado.md`: contrato funcional, semántica, límites y criterios de aceptación.
- `Smart_LED_Manager_prototipo_v1.2_D2.html`: referencia visual e interactiva principal.
- `Smart_LED_Manager_D2_escritorio.png`: referencia aprobada de escritorio claro, 1280 px de ancho.
- `Smart_LED_Manager_D2_movil.png`: referencia aprobada de móvil oscuro, 390 px de ancho.
- `SHA256SUMS.txt`: huellas de los archivos entregados.

Comprueba que puedes abrir los cuatro archivos de referencia, verifica las huellas y archiva copias intactas en `docs/design/d2-reference/` (incluido el Markdown original aprobado). Registra sus SHA-256 y relación con las capturas de la implementación. No reemplaces las referencias de C.2 ni D.1. Si faltan archivos o no puedes abrirlos, informa del faltante antes de implementar una pantalla a partir de suposiciones. El HTML es una maqueta local, no código de producción; no copies su lógica simulada como implementación de Home Assistant.

Si una decisión no está cubierta por el contrato o requiere cambiar una política aprobada, no la inventes: documenta la discrepancia y solicita autorización para esa parte. La duración modificada durante una ejecución se rige por el contrato: cancela la ejecución anterior; la duración nueva se aplica en la próxima activación genuina.

## 3. Alcance de interfaz

Conserva las cinco tarjetas principales y todas las pantallas aprobadas, incluida Recuperación D.1. Amplía el editor existente de avisos (Iluminación inteligente → Notificaciones → Crear/Editar aviso) y el editor compatible de reglas temporales por evento. Reutiliza los selectores nativos y destinos avanzados existentes; no sustituyas controles de HA por los datos de ejemplo de la maqueta.

La tarjeta «Comportamiento del aviso» va después de estilo/duración y antes de la simulación. Dos opciones: «Continuar contando el tiempo» (predeterminada) y «Pausar y continuar después». Al elegir reanudar, aparecen únicamente el límite adicional de 1, 5 (predeterminado), 15, 30 o 60 minutos y la casilla de pausa por indisponibilidad (desactivada). Conserva el intervalo de duración de 0.1–86400 s, periodos y demás controles vigentes. Resumen comprensible con tiempo lógico y caducidad absoluta. Reutiliza el mismo validador Python y superficies nativas donde apliquen; mantener traducciones es, es-419 y en.

La simulación de dos luces independientes debe funcionar con el borrador, permitir avance temporal, interrupción por prioridad y desconexión/reconexión de ejemplo sin escribir configuración ni enviar órdenes. Conserva simulación y prueba real explícita con confirmación, usando la definición guardada y destinos autorizados. No confundas la simulación con ejecución real. Conserva navegación, protección de borrador, foco, revisión optimista, guardado confirmado y manejo de errores. No agregar otro menú principal, panel independiente ni configuración global de avisos.

## 4. Contrato técnico indispensable

- Una ConfigEntry, un coordinador activo, un motor central de prioridades y catálogo unificado. El núcleo de arbitraje continúa independiente de HA. Mantén IDs, nombres personalizados, servicios, selectores, modos y reglas existentes. No alterar reglas continuas, horarios, manual ni solicitudes genéricas o persistentes fuera del alcance; respetar datos serializados heredados y no reinterpretar campos antiguos silenciosamente.
- Tiempo real conserva exactamente su vencimiento absoluto anterior. Reanudar utiliza un presupuesto lógico por destino: consumir solo mientras sea ganador lógico, salvo que se haya seleccionado pausa por indisponibilidad y HA reporte ausencia/unknown/unavailable. Un fallo de envío, reporte obsoleto o falta de confirmación D.1 por sí solos no pausan. No prometer duración físicamente visible.
- Caducidad absoluta de toda ejecución: activación original + duración + espera adicional (sin renovación por interrupción, reconexión, recarga, cambio de membresía ni reintento). No ganar por encima de la prioridad vigente; preservar antigüedad de desempate e IDs al pausar/reanudar. Expirar por destino al agotar presupuesto y globalmente al llegar a caducidad; ningún destino completado puede reaparecer en esa ejecución.
- Una ejecución lógica por aviso/evento: activación genuina repetida reemplaza y renueva; no crear cola ni acumular segundos. Cancelar/deshabilitar/eliminar elimina todos los tiempos y trabajos. Animación puede reiniciar fase sin renovar tiempo. Recalcular la intención actual al liberar; no restaurar snapshots.
- Avisos explícitos conservan instantánea de destinos. Reglas por eventos conservan semántica previa en tiempo real; en reanudar, mantener tiempos de destinos retenidos, retirar inmediatamente destinos inelegibles, y limitar nuevos destinos al remanente de la duración original en tiempo real (no presupuesto nuevo ni reactivación de destinos ya terminados o retirados). Revalidar grupos, permisos y autorización antes de despachar.
- Usa el bloqueo de mutación existente, reloj controlable (monotónico en proceso y UTC para límite absoluto) y programación de la próxima frontera temporal; sin sondeo periódico, temporizadores por fotograma ni acumulación de tareas. Verifica fronteras exactas, carreras y cancelación/espera de tareas. El controlador recibe el vencimiento efectivo correspondiente al destino, no un plazo global obsoleto. D.1 mantiene su configuración, límites de reintentos, verificación, recuperación y permisos de encendido; no reiniciar presupuestos D.1 por actualizaciones repetitivas sin cambio efectivo. Ninguna orden vieja puede iniciarse tras vencimiento, pérdida de autorización o cambio de ganador. Si resincronización al reconectar está desactivada, una reanudación temporal por el mero evento de disponibilidad no debe convertirse en un mecanismo alterno para reenviar; cambios genuinos de ganador siguen la política existente. Validar explícitamente esta interacción.
- Traspaso de avisos durante recarga compatible: solo en memoria y solo en recarga controlada de configuración, con ID de ejecución, tiempos, revisión y autorización validados. Tiempo real sigue corriendo; reanudar pausa el intervalo sin coordinador, sin ampliar la caducidad absoluta. Solo un coordinador activo, cancelar y esperar trabajos antiguos, no repetir eventos pasados. Mantener avisos al cambiar ajustes ajenos o renombrar; cambios funcionales de definición cancelan ejecución; cambios de selección conservan intersección autorizada original. Eliminar/deshabilitar cancela. Reinicio completo, descarga ordinaria, actualización, eliminación de entrada y fallo de traspaso no reproducen avisos transitorios. No guardar estos avisos en Store ni crear almacenamiento adicional. Si las APIs oficiales no permiten distinguir o transferir de forma segura el ciclo de vida, conservar el comportamiento anterior, documentar evidencia y pedir aprobación antes de una alternativa; no declarar D2-08 implementada/aprobada si no lo está.
- Diagnóstico existente: mostrar estado lógico, tiempo restante y caducidad por destino; distinguir de la entrega de D.1. Historial acotado para terminados/cancelados/vencidos. No exponer datos sensibles ni perder la redacción existente. Actualizar por instantáneas y cambios relevantes sin sondeo físico.

## 5. Validación

Conservar los 277 casos automatizados por Core y 18 de frontend de D.1 (añadir pruebas específicas; si alguno requiere ajuste por un cambio autorizado, justificar equivalencia, no borrar cobertura). Punto de partida: cobertura 85.81 % total con ramas habilitadas. Ejecutar matriz Core 2026.11.0, 2026.11.2 y 2026.11.3, Ruff, pytest con cobertura de ramas, frontend, Chromium/browser en Core instalado, `browser_update`, Hassfest y HACS/Marketplace. Mantener recursos inmutables versionados por contenido y probar D.1 → D.2 → D.1 → D.2 con caché y configuración persistente. No ocultar fallos o reintentos de CI; distinguir evidencia técnica, laboratorio del propietario y hardware.

Cubrir D2-01 a D2-10 del contrato, con resultados trazables. Añadir pruebas de límites fraccionarios y exactos, prioridad y empate, dos luces con cronómetros independientes, inicialmente enmascarado, múltiples interrupciones, agotamiento, activación repetida, cancelación, destinos dinámicos, D.1 reconexión activada/desactivada, permisos de encendido, fallos de envío, verificación, animaciones, grupos, cambios de autorización, configuración concurrente, traspaso fallido, recarga no controlada y reinicio. Verificar que las reglas temporales por evento no mantengan un temporizador paralelo que termine o renueve indebidamente la ejecución. No adelantar D.3/D.4.

Capturar pantallas reales de Home Assistant Core 2026.11.3 con datos de laboratorio, comparar escritorio claro (1280 px) y móvil oscuro (390 px) con referencias aprobadas, conservar todas las pantallas C y D.1. Documentar diferencias obligadas por controles HA; no rediseñar libremente. Probar todos los controles, simulación sin efectos reales, guardado válido/inválido, error, concurrencia, navegación con borrador y reapertura con mismo ID. Capturar también la nueva información de diagnóstico y la edición de reglas de evento.

## 6. Registro histórico y entrega

No reabrir D.1: cierre documental `7fba4bc7`, validación del propietario 30/11/2026, Core 2026.11.3, 9/10 principales aprobadas, D1-04-A y B aprobadas, visual aprobada, cero fallos, D1-05 no reproducible en VM y aprobado por inyección automatizada; comprobación física pasa a D.4. Mantener M-06 pendiente con dos Zigbee reales; M-10, M-15, M-17 parciales y demás variantes físicas pendientes. Conservar 88/88 históricos C.2 y el antecedente de Alexa/Matter Hub ya documentado para D.3; no implementarlo.

Actualizar changelog, roadmap, arquitectura, documentación técnica/visual, plan HAOS y guía D2-01–D2-10 con pasos reproducibles, datos, resultados esperados y rollback al SHA funcional aprobado D.1. Registrar las limitaciones reales (incluida cualquier restricción de traspaso). Separar claramente aprobaciones automatizadas de prácticas y físicas.

Al finalizar, sube commits auditables a la rama existente y actualiza PR #3 en borrador, solo si la base y controles lo permiten. Entrega SHA funcional exacto y HEAD documental, ZIP de instalación del componente verificado archivo por archivo contra ese SHA y SHA-256, inventario de archivos, resultados de CI y cobertura, enlaces de validadores, capturas comparativas y guía de instalación/rollback para HAOS VirtualBox. Si algún paso falla o no es ejecutable, informa explícitamente. No marcar D.2 como aprobada por el propietario hasta su validación práctica/visual. Detenerse al concluir D.2; no implementar D.3, D.4 o beta.1.

Principio permanente: nuestro objetivo debe ser crear una integración que facilite usar las tiras LED inteligentes, no una integración que requiera estudiar cómo programar automatizaciones para poder utilizarlas.
