# Eliminación y continuidad durante recargas

## Confirmación de un modo

La tarjeta ofrece Activar o Desactivar, Editar y Eliminar. El diálogo
compartido usa la definición guardada de ese ID, su zona, el estado
seleccionado y la exposición propia en el registro. Avisa sobre
scripts, automatizaciones y rutinas externas que pueden depender de
ese modo. Cancelar y Escape conservan el borrador. Tras una eliminación
confirmada, se enfoca la tarjeta siguiente, la anterior o Nuevo modo.

El cliente usa `smart_led_manager/admin/mutate` con `kind: "mode"`,
`operation: "delete"`, `entry_id`, `item_id`, `revision`,
`mutation_id` y `selected`. Para borrar un modo, `selected` debe
coincidir con la selección vigente. La revisión comprueba la
definición guardada y el bloqueo del coordinador protege la comprobación
de selección y la escritura de opciones frente a acciones nativas.
Ante conflicto se consulta el catálogo y se solicita otra confirmación.
La ruta nativa conserva su selector y la protección de su revisión.

El recibo identifica el ID eliminado. La interfaz espera el recibo,
la revisión aplicada y la consulta en la que desapareció ese ID.
Una respuesta perdida se reconcilia con el identificador original.
Si el catálogo ya excluye el modo y falta una confirmación atribuible,
la interfaz informa que el modo ya no está disponible. Si Store tiene
un guardado pendiente, el borrado se rechaza para proteger la recuperación
de B.3. [Recuperación administrativa](../b3-evidence/administrative-recovery.md).

El catálogo reconcilia solo la selección propia del modo eliminado.
Apagada conserva su semántica de intención de apagado mientras existe.
Al retirarla, el motor calcula el ganador vigente por destino.
Si ya no hay ganador, se mantiene la política existente de liberación.
Los interruptores se reconcilian por su ID estable. Las referencias en
scripts, automatizaciones y clientes externos se conservan. Un ID
eliminado devuelve `mode_not_found`. Alexa y Matter Hub pueden seguir
mostrando temporalmente referencias anteriores.

## Traspaso de avisos

Los avisos guardados conservan la comparación de la definición y el
reloj de D.2, con presupuestos por destino, pausas y vencimiento
absoluto. Un aviso ad hoc solo entra al traspaso si su origen es
`action:notify`, su módulo es de notificación, su política es de
tiempo real, tiene vencimiento y es transitorio. Su identificación se
mantiene separada del catálogo y del diagnóstico de avisos guardados.
Conserva comando, brillo raw, ID, edades, prioridad y vencimiento.

El coordinador actualiza los destinos con la intersección autorizada,
consulta las capacidades conocidas de las luces disponibles y evita
sobrescribir una solicitud vigente del mismo ID. Una luz indisponible
conserva la recuperación habitual, con validación al volver a reportar.
El snapshot pertenece a la recarga explícita de la misma ConfigEntry.
Si se aceptan opciones más recientes antes de aplicarlo, pasa
sin consumir a la siguiente iteración de esa recarga. El coordinador
intermedio difiere los envíos y el id vigente prevalece ante colisión.
Al aplicar la revisión se consume una vez, se comprueba el vencimiento
y se aplica el último ganador por destino. Un fallo de inicialización
descarta el traspaso. Los avisos transitorios quedan fuera de Store y
del reinicio normal de Core.

Se utilizan el mismo coordinador, motor, Store y controlador.
El traspaso mantiene intención y reloj. La fase física de una
animación depende del dispositivo y de la comunicación durante la recarga.
