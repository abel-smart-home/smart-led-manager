# Smart LED Manager — Contrato técnico aprobado de D.4.4.1-A

**Registro de aprobación del propietario: 8 de diciembre de 2026.** Abel aprueba DEC-D441-01 a DEC-D441-11, sin observaciones adicionales. Investigación revisada; cierre documental pendiente. **No se autoriza D.4.4.1-B, D.4.4.1-C ni una intervención en CI.**

## Base y jerarquía

- Repositorio: https://github.com/abel-smart-home/smart-led-manager
- Rama: `feat/v0.1.0-alpha.3-c2`; PR #3 abierto en borrador.
- Base documental: `97b2966db31b9d3e722c73f9dfd01810bb730435`.
- Main: `a04e925b9fea426464742644943fd79bb4ed9550`.
- Candidato funcional: `ea39287f7a8f508966c4c48f68470ad6b024684e`; árbol del componente: `b08444002901c99b6df291627f42675ba8b7fa19`; versión `0.1.0-alpha.3`.
- Fuente de investigación: `Smart_LED_Manager_D441-A_Investigacion.zip`, 740951 bytes, 42 archivos, SHA-256 `b1f8f44d663fc50353d56b0291542d393fd24f369b4cbf6bacd797c3a18f8287`. Las 36 referencias de investigación se conservan como evidencia histórica de A, no como código de producción.
- Fuente de diseño: `docs/design/d441-usability/` y su contrato `diseno_aprobado.md`, las 28 capturas y el plan D441-01–25. Este registro complementa el diseño, no lo reemplaza. La seguridad y AGENTS.md prevalecen; ante contradicciones no resueltas, consultar al propietario. Las decisiones aprobadas aquí prevalecen sobre las recomendaciones preliminares de `research/decision-matrix.md` y `research/proposed-implementation-scope.md`.

## Decisiones del propietario (texto aprobado)

| ID | Decisión aprobada | Casos principales |
|---|---|---|
| DEC-D441-01 | Nueva ruta administrativa para liberar ambas solicitudes manuales de una luz. | 01, 04, 05 |
| DEC-D441-02 | Operación conjunta, confirmación de persistencia y lógica interna compartida con el servicio histórico. | 01–05 |
| DEC-D441-03 | Glosario ES/EN, intención conservada, entrega y estado reportado claramente diferenciados. | 02–05, 24 |
| DEC-D441-04 | Redondeo determinista, conservar raw original si el porcentaje final no cambia. | 06–08, 10–12 |
| DEC-D441-05 | Investigar edición porcentual explícita sin perder precisión. Cualquier excepción requerirá aprobación. | 09–11 |
| DEC-D441-06 | Autorizar el contrato alternativo de 1–100 %, exclusión mutua y compatibilidad histórica, sujeto a validación. | 09–12 |
| DEC-D441-07 | Aceptar recarga normal como procedimiento soportado en los entornos comprobados. | 13–16 |
| DEC-D441-08 | Documentar recarga normal u otra pestaña, protegiendo borradores. | 13–16 |
| DEC-D441-09 | Conservar avisos guardados y ad hoc compatibles mediante traspaso acotado, sin modificar la persistencia histórica. | 17–21, 23 |
| DEC-D441-10 | Diálogo compartido, Cancelar inicialmente y siguiente control lógico tras borrar. | 17, 21–22 |
| DEC-D441-11 | Instrumentación y correcciones justificadas como intervención independiente y posteriormente autorizada. | 22–25, regresiones históricas |

Los once IDs están aprobados como decisiones de contrato, no como pruebas ni autorización de código. Las siguientes especificaciones recogen las garantías y límites de la auditoría aprobada; la arquitectura concreta, si exige una nueva decisión, se somete al propietario.

## UX-01 — Operación administrativa, consistencia y diagnóstico

- Nueva ruta WebSocket administrativa (`require_admin`), mutación de runtime sin recarga de ConfigEntry. Un solo `entity_id` literal de luz administrada; no resolver grupos, zonas, etiquetas o nombres amigables en esa ruta. Revalidar autorización e identidad del coordinador vigente bajo el bloqueo existente. No confiar en ocultación de UI.
- Retirar conjuntamente los IDs exactos `manual:<target>` y `manual:detected:<target>`; una reevaluación lógica de la intención vigente, sin aplicar un ganador manual intermedio. Compartir la operación interna con `set_manual_override` para liberar, sin cambiar su esquema público, política de permisos histórica ni semántica de destinos admitidos. No modificar otras solicitudes, políticas de detección ni destinos.
- Confirmar persistencia cuando proceda, incluida una reparación pendiente incluso si ya no hay IDs en RAM. No confundir una escritura aceptada con entrega física. Distinguir confirmado, sin cambios confirmado, rechazo y parcial/incierto. Si falla persistencia, exponer el desajuste y permitir recuperación deliberada; no afirmar éxito, ni reintentar una mutación automáticamente. No prometer atomicidad distribuida entre RAM, Store y luz. La técnica concreta de publicación/persistencia debe probarse ante fallos, recarga y concurrencia.
- Tras la operación consultar diagnóstico vigente. Si aparece un manual nuevo posterior, distinguirlo del ya liberado. No restaurar instantáneas obsoletas ni llamar directamente a `light.turn_on/off` desde el botón.
- Usar nombres amigables e identificación inequívoca; conservar información técnica y redacción del diagnóstico descargable. Aplicar el glosario ES/EN de `research/ux01-manual-release.md`: modos seleccionados, controles activos, control por luz, control manual solicitado/detectado, desplazado temporalmente, iluminación/intención conservada, órdenes realmente pendientes, estado del sistema, entrega y coincidencia del estado reportado por HA. No presentar una intención conservada como orden pendiente ni coincidencia de HA como confirmación física independiente. Mantener nombres de usuario y distinguir historial de estado activo.
- Evidencia de A: dos cancelaciones separadas, divergencia RAM/Store por fallos inyectados en primera y segunda escritura, reactivación intercalada, contexto de solo lectura aceptado por servicio en proceso (no prueba de explotación HTTP), y prueba Demo autenticada de liberación individual bajo aviso. No reclasificar como pruebas de hardware ni declarar solucionado.

## UX-02 — Porcentaje, precisión y compatibilidad

- Para raw entero de 1 a 255: porcentaje mostrado `max(1, floor((200*raw+255)/510))`. Para porcentaje entero editado p de 1 a 100: raw `floor((255*p+50)/100)`. Redondeo al más cercano con mitades hacia arriba; una política equivalente común en Python y JS. No redondear ni migrar datos históricos indiscriminadamente.
- Conservar el raw exacto si el porcentaje final coincide con el inicial, incluso si se movió el deslizador y se volvió al porcentaje inicial. Raw 127 y 128 se muestran como 50 %, pero son distintos. Cambiar a 50 % desde otro porcentaje usa raw 128. Preservar omisión/null cuando corresponda. Apagada es una intención separada; no introducir 0 % en acciones/reglas/avisos que exigen encendido. Conservar brillo de la luz es distinto de conservar la configuración original.
- Aplicar el porcentaje a las superficies gráficas pertinentes conforme al inventario de `research/ux02-brightness-contract.md`. Etiquetar unidades reales sin modificar rangos, defaults o semántica. Prioridad 0–100 no es un porcentaje. Mantener unidades nativas de sensores.
- DEC-05: la alternativa de edición explícita nativa debe distinguir mantener valor configurado, establecer nuevo porcentaje y conservar brillo de la luz (solo si admite null). Investigar mediante APIs oficiales; verificar precisión, limpieza/omisión, revisión, reabrir, conflicto, guardados reiterados y persistencia. La evidencia de A solo acredita formularios raw existentes, no el futuro control porcentual. No convertir el aplazamiento de porcentaje nativo en excepción automática; si no es viable, presentar evidencia y obtener aprobación específica.
- DEC-06: contrato candidato aprobado condicionado a validación. En las acciones históricas `activate`, `notify`, `set_scene`, `set_manual_override`, revisar el soporte aplicable de `brightness_pct` entero 1–100. Solo `brightness`: conservar coerción/rango/valor histórico; solo `brightness_pct`: convertir una vez; ambos explícitos: rechazar con error claro; ninguna clave: comportamiento histórico de cada acción; 0, fuera de rango y porcentaje no entero: rechazar. No introducir precedencia silenciosa ni nueva acción separada sin aprobación.
- Distinguir claves explícitas antes de inyectar defaults. `notify` conserva default histórico 255 cuando faltan ambas claves; `activate` y `set_scene` conservan omisión/null; control manual conserva sus ramas actuales de copia de estado, RGB con brillo omitido y deshabilitación. Verificar serialización del editor nativo, descripciones y esquemas para que no materialice simultáneamente los dos campos, scripts/automatizaciones YAML históricos y llamadas existentes. Si no se demuestra compatibilidad, detener esa parte y solicitar decisión; no eliminar el alcance unilateralmente.

## UX-03 — Selectores nativos

- Nivel C aprobado en Core 2026.11.0/.2/.3 (contenedores oficiales) y 2026.12.0 (HAOS VirtualBox): 28/28 recargas normales, siete mutaciones por versión; otra pestaña con el mismo perfil obtuvo metadatos actuales. Reapertura de acción/editor insuficiente en cuatro ensayos de renombre representativo, no en todas las mutaciones.
- Conservar publicación dinámica soportada, etiquetas Nombre — Zona e IDs. Backend correcto y colección frontend antigua pueden coexistir. No modificar frontend HA, fabricar eventos, re-registrar servicios para refresco, interceptar acciones ni inyectar JS como solución.
- Ayuda discreta ES/EN en la superficie de ayuda existente: «Si acabas de crear, modificar o eliminar un modo y no ves el cambio en el selector de Home Assistant, guarda primero tus cambios y recarga la página del editor.» Documentar otra pestaña y mutaciones de zonas/avisos; no descartar borradores sin decisión. Ctrl+F5 solo diagnóstico final, no requisito habitual. Si un entorno exige nivel D, investigar y solicitar aceptación específica. Si ni D actualiza, fallo. Conservar comprobación posterior en instalación del propietario; no generalizar el mecanismo de laboratorio a su observación original.

## UX-04 — Borrado y continuidad

- Reutilizar ruta administrativa por ID/revisión/recibo donde cumpla garantías, con `kind: mode` explícito; compartir listado y editor. Confirmación con nombre/zona, si está seleccionado y advertencia sobre dependencias. No borrar scripts, automatizaciones ni rutinas externas, ni prometer detección completa de dependencias. Limpiar solo entidades opcionales propias del modo eliminado mediante ciclo de vida existente.
- No borrar optimistamente. Confirmar desaparición del ID y revisión aplicada; si respuesta perdida, consultar recibo/catálogo y distinguir resultado incierto, conflicto y modo ya no disponible. Nueva confirmación consciente tras cambios concurrentes. No reenviar mutaciones automáticamente con otro ID.
- Al borrar modo seleccionado retirar solo su intención. Preservar otras zonas, manuales y avisos guardados y `notify` ad hoc compatibles mediante traspaso acotado en recarga de configuración. Conservar ID, prioridad, tiempo de activación, vencimiento y temporización/pausa aplicable, destinos aún autorizados; no revivir vencidos, reiniciar duración, convertir transitorios en persistentes ni ampliar recuperación tras reinicio de Core. Mantener un coordinador y motor. La técnica debe ser probada antes de aceptación; no prometer continuidad física sin evidencia. Si aparecen solicitudes de otro tipo o casos incompatibles que requieran ampliar alcance, solicitar decisión.
- Evidencia de A: aviso guardado compatible preservado, `notify` ad hoc perdido al recargar coordinador. No declarar corregido; cubrir regresión D.2 y borrado desde ambos accesos.
- Diálogo compartido: foco inicial visible en Cancelar, Escape cancela antes de confirmar; cancelación vuelve al origen por ID/rol o alternativa lógica si desapareció. Confirmado: enfocar siguiente tarjeta lógica de la zona, anterior o Nuevo modo; preservar contexto durante recarga/error y anunciar estado. La maqueta original deja foco en BODY tras borrar; preservar referencia original y exigir D441-21, no imitar el defecto.

## CI — Intervención independiente

- CI-01 importaciones dinámicas y CI-02 arranque Chromium: causas abiertas. CI-03: mecanismo local de pérdida de contexto por navegación reproducido 2/2 con target vivo; causa remota no demostrada. Push 97b2966d falló dos veces en browser; PR pasó. No declarar CI íntegramente verde.
- DEC-11 aprueba el enfoque, no autoriza modificar scripts de prueba o workflows. Futuro encargo independiente: campaña acotada, instrumentar eventos de navegación/target/contexto, red y tiempos Core/Chromium; conservar todos los resultados y aserciones, no aumentar timeout arbitrariamente, ignorar errores ni repetir mutaciones a ciegas. Correcciones justificadas por evidencia y autorización expresa. `panelNavigation` histórico esperado y warning de C.2.5 no se reclasifican como defectos actuales.

## Cierre documental y puertas posteriores

- Preservar los 36 archivos auditados de investigación del ZIP, la matriz inicial como recomendación histórica y este contrato como registro posterior de aprobación. Los documentos de investigación no equivalen a implementación ni aceptación.
- Clasificar A como investigación concluida en el alcance ejecutado, con limitaciones documentadas. Ruff y 21 frontend pasaron; pytest Windows parcial 294 aprobadas, 3 omitidas, 80,42 % de ramas por `fcntl`. Base CI previa 339 por cada Core 2026.11.0/.2/.3, 86,90 % ramas, no nueva ejecución. No recontar resultados ni reclasificar evidencia Demo/in-process/contenedores como física. Mantener retirada de VM desechable, apagado forzado y conservación de cinco VM y respaldo según informe.
- D441-01–25 permanecen 0/25 ejecutados sobre futura implementación. D.4.4 sigue cerrada (10/10, 69/69, 10/10 restauración); D.4.3 aplazada; D.4.5 72 h pendiente de candidato actualizado y aprobado; D.4.6 y publicación sin autorización. B, C y CI independiente requieren autorización propia. Ningún cambio de componente, API, pruebas oficiales, workflow, versión, referencias de diseño, main, candidato, release, tag ni Marketplace se autoriza por este documento.
