# D.4.4.1 — Contrato de diseño aprobado

## Decisión del propietario
7/12/2026: «UX-01 — Liberar control manual: Aprobado; UX-02 — Brillo en porcentaje: Aprobado; UX-03 — Actualización de selectores: Aprobado; UX-04 — Eliminar modos: Aprobado; PLAN — Plan de aceptación: Aprobado; Observaciones: Sin observaciones adicionales. No autorizo todavía la implementación.»

Objetivo: facilitar el uso de tiras LED inteligentes sin que el usuario deba estudiar programación de automatizaciones. Mantener cinco secciones: Luces administradas, Zonas, Modos de iluminación, Iluminación inteligente, Configuración. No añadir otra sección principal, modificar el motor por conveniencia visual ni alterar pantallas no afectadas.

## UX-01 | Diagnóstico
En Configuración > Diagnóstico, conservar el resumen, modos activos, estado del sistema, controles activos, control por luz, tiempos, envío/recuperación, actividad, actualización y descarga. En control por luz: nombre amigable, zona cuando sea inequívoca (si varias, listar o indicar), disponibilidad, modo(s) seleccionado(s), control actual, prioridad, control manual activo/desplazado/ausente y acción individual. La vista previa representa intención, no estado físico confirmado. Mostrar botón **Liberar control manual** solo si existe solicitud manual explícita o detectada para esa luz autorizada, incluso enmascarada; bloquear durante operación y confirmar solo con estado real. No confundir detección histórica con solicitud vigente. Mantener el aviso superior, otros destinos, preferencias, temporizadores e identidad. No forzar modo Base ni apagado; reevaluar el ganador actual. Si no hay ganador, respetar la política existente. Mostrar error o resultado incierto ante fallo, recargar estado y no afirmar éxito. Mantener diagnósticos técnicos descargables sin pérdida y redacción de secretos.

| Texto actual | Texto de interfaz propuesto | Inglés |
|---|---|---|
| Ganadoras por luz | Control de iluminación por luz | Lighting control by light |
| Solicitudes activas | Controles de iluminación activos | Active lighting controls |
| Ganadora en | Controla actualmente | Currently controls |
| Enmascarada en | Desplazada temporalmente en | Temporarily overridden on |
| Intenciones retenidas | Iluminación conservada | Retained lighting intent |
| Estado del coordinador | Estado del sistema de iluminación | Lighting system status |
| Detected manual control | Control manual detectado | Detected manual control |
| Manual override | Control manual solicitado | Requested manual control |
| Agotado | Reintentos agotados | Retries exhausted |
| Estado reportado coincidente | Estado reportado coincidente (Home Assistant) | Reported state matches (Home Assistant) |

Los dos últimos refinamientos semánticos (intención retenida no equivale a pendiente; coincidencia de estado HA no prueba entrega física) ya fueron señalados en la auditoría. Mantener significado técnico. Etiquetas adicionales: «Liberar control manual» / «Release manual control»; «Control manual liberado correctamente» / «Manual control released»; «No se pudo confirmar la operación» / «Could not confirm the operation». Traducir por tipo/origen estructurado, no reemplazar arbitrariamente nombres elegidos por usuarios.

## UX-02 | Brillo
En iluminación encendida, deslizador 1–100 %, valor visible y vista previa. El 0 % conceptual corresponde a Apagada, opción independiente; no introducir 0 en reglas/avisos que exigen encendido. Conservar brillo únicamente donde el modelo lo admita. Ocultar/inhabilitar controles que no aplican al apagado de acuerdo al editor vigente. Conservar controles existentes de color, efectos, reglas, destinos, prioridad, temporización, exposición y navegación.

Conversión de presentación: `max(1, floor(raw*100/255 + 0.5))` para valores positivos; entrada explícita: `floor(pct*255/100 + 0.5)`. Ejemplos: 1%→3, 50%→128, 75%→191, 100%→255. Valores anteriores 1, 2, 127, 128, 254 se conservan exactamente si el campo no cambia; no normalizar al abrir, guardar otros campos ni convertir repetidamente. Null/ausencia, valores técnicos y apagado conservan el contrato. La maqueta muestra intensidad ilustrativa, no fotometría ni animación real. No cambiar límites, valores predeterminados o esquema de reglas. Definir y revisar antes de implementar cómo restaurar valor al alternar «Conservar brillo» y cómo distinguir un campo tocado del valor redondeado original; propuesta: mantener valor de borrador previo, no sobrescribirlo al alternar. No introducir migración masiva.

Acciones HA: estudiar `brightness_pct` alternativo, no cambiar significado, rango o default de `brightness` ni romper YAML. Decisión técnica pendiente: combinación de ambos parámetros, defaults, omisión y representación de acciones guardadas. Candidato de diseño: rechazar ambos explícitos con error claro; aplicar default histórico solo cuando ambos estén ausentes; verificar posibilidad de ocultar/mostrar campos sin perder datos. No aprobado como cambio de API todavía.

Unidades: transición (segundos), duración del aviso (segundos), duración de cada ciclo (segundos), prioridad (0–100, sin símbolo %), tiempo mínimo entre órdenes (segundos). Temperatura, energía, potencia, humedad: usar unidad real de la entidad; no conversiones silenciosas. No modificar otras preferencias.

## UX-03 | Selectores
Investigar y reproducir antes de ofrecer solución. Nivel A: editor abierto se actualiza; B: reabrir editor; C: recarga normal; D: Ctrl+F5, limitación que debe documentarse y revisarse. El objetivo es el mejor nivel oficialmente soportado, no una garantía de A. No parches ni interceptación del frontend nativo; no retirar/re-registrar servicios para provocar refresco. Conservar ID, nombre—zona y validación del servidor. Véase selector-investigation.md. Si no se alcanza C, solicitar aceptación explícita de la limitación; no declarar defecto resuelto por diseño.

## UX-04 | Listado
Agrupar por zona como hoy, conservar color, nombre, brillo/efecto, exposición y estado (seleccionado no equivale necesariamente a ganador). Botones en orden Activar/Desactivar, Editar, Eliminar. Primario Activar; secundario Editar/Desactivar; destructivo de contorno Eliminar. Escritorio: acciones a la derecha si hay espacio; móvil: fila bajo contenido, envolver cuando sea necesario, objetivos táctiles accesibles. Diálogo compartido con editor: título «¿Eliminar modo de iluminación?», nombre y zona, advertencia de referencias externas, aviso específico si seleccionado, Cancelar y Eliminar modo. Foco inicial Cancelar, Escape cancela, devolver foco al origen o al siguiente elemento lógico si desaparece. No eliminar scripts, automatizaciones ni rutinas; no prometer descubrir todas las dependencias. Usar ID estable, revisión y mutación backend existente. Confirmar al persistir, refrescar catálogo/estado, no repetir automáticamente; ante conflicto mantener estado real y solicitar actualización y nueva confirmación. Modo activo o Apagada: retirar solo selección propia, reevaluar; enmascarado: no interrumpir aviso ni restaurar modo eliminado. Si expuesto, respetar ciclo de vida de entidad, sin tocar Matter Hub/Alexa.

## Reglas visuales
Conservar sistema visual oficial: fondo claro #f8f8f8, texto #111, superficie #fff, borde #ddd, acento #008eaa; oscuro #161616, texto #f2f2f2, superficie #202020, borde #444, acento #009fc1. En HA usar variables del tema y contraste accesible antes que valores fijos. Menú máximo 1000 px, tarjetas 145 px, 110 móvil, Configuración ancho completo 100 px mínimo; interiores máximo 1600 px, padding 34/24, radio 32, tarjetas interiores radio 16/padding 22, controles 8–9 px y foco visible. Volver izquierda, Inicio derecha. A <=800 px compactar; <=520 px una columna, acciones en segunda fila. Prototipo y capturas fijan jerarquía de controles, no sustituyen carcasa nativa ni otros campos. No copiar simulación a producción. Evidencia futura: escritorio 1280×900 y móvil 390×844, claro/oscuro, comparación con capturas; justificar diferencias de HA/accesibilidad. Evitar estados solo por color.

## Límites
D.4.3 aplazada; D.4.5, D.4.6, release y beta no iniciadas ni autorizadas. No añadir WLED, píxeles, segmentos, nuevos asistentes o cambios de motor. Mantener una ConfigEntry/coordinador/motor/catálogo, protección de borradores, concurrencia, permisos, rate limit, deduplicación, recuperación, persistencia, IDs, traducciones y compatibilidad. Investigación CI y deuda de API registradas aparte, sin corrección silenciosa. Las mejoras no han sido implementadas ni probadas en HAOS.
