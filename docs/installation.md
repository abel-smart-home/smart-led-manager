# Instalación

## Requisitos

- Home Assistant `2026.11.0` o posterior, mínimo declarado para alpha.3.
- Al menos una entidad `light` ya configurada y operativa.
- Copia de seguridad reciente de la configuración de Home Assistant.

Smart LED Manager es una capa sobre entidades existentes. No instala firmware,
no se comunica directamente con una tira y no sustituye ZHA, Matter, ESPHome,
WLED u otra integración de dispositivo.

## Marketplace

Marketplace de Home Assistant 2026.11+ es el canal autorizado por
**repositorio personalizado**. Usa la pre-release `0.1.0-alpha.3`
disponible en [GitHub Releases](https://github.com/abel-smart-home/smart-led-manager/releases).

[![Abrir Smart LED Manager en Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=abel-smart-home&repository=smart-led-manager&category=integration)

1. Abre **Ajustes > Marketplace > Agregar desde enlace**.
2. Introduce `https://github.com/abel-smart-home/smart-led-manager` y
   conecta GitHub si Marketplace lo solicita.
3. Agrega el repositorio como integración. En **Ajustes > Dispositivos y
   servicios > Marketplace**, abre el dispositivo del repositorio y
   habilita la entidad Pre-release, deshabilitada de inicio. Enciende
   su interruptor.
4. Abre la ficha del repositorio y selecciona `0.1.0-alpha.3`.
   Instálala y reinicia Core si Marketplace lo solicita.
5. Ve a **Ajustes > Dispositivos y servicios > Añadir integración**.
   Busca Smart LED Manager y selecciona las luces autorizadas.

Para actualizar una instalación registrada en Marketplace, crea un
respaldo, aplica la actualización desde **Ajustes > Actualizaciones**
y reinicia Core. Conserva la entrada existente.
[Documentación oficial de Marketplace](https://www.home-assistant.io/integrations/marketplace/).

Si la integración ya fue instalada manualmente, conserva un respaldo de
la entrada y de `.storage`; verifica que Marketplace registra la
instalación y que la versión es la esperada antes de gestionar sus futuras
actualizaciones por ese canal. Consulta el
[registro de validación focalizada](marketplace-validacion.md).

## Instalación manual mediante ZIP

1. Descarga el ZIP manual de la pre-release publicada. Compara su SHA-256
   con el archivo de huellas adjunto a la release y descomprímelo.
2. Copia la carpeta completa:

   ```text
   custom_components/smart_led_manager/
   ```

   a:

   ```text
   <config>/custom_components/smart_led_manager/
   ```

3. Verifica que `manifest.json`, `services.yaml`, `translations/`, `core/`,
   `controllers/`, `modules/` y `frontend/` estén presentes.
4. Reinicia Home Assistant y revisa los registros.
5. Añade la integración desde la interfaz. No se requiere YAML.

## Actualización manual

Para actualizar a alpha.3 desde una instalación manual, crea un respaldo,
conserva la ConfigEntry y reemplaza la carpeta del componente completa por
la del ZIP verificado con Core detenido. Inicia Core, refresca el navegador
y confirma catálogo, entidades y comportamiento habitual. Las comprobaciones
históricas detalladas de una actualización desde alpha.2 o los Bloques A/B/B.1
al Bloque C se mantienen como referencia:

1. Crea una copia de seguridad de Home Assistant y conserva una copia de la
   carpeta instalada.
2. **No elimines la entrada** de Smart LED Manager ni sus entidades.
3. Detén Home Assistant Core y reemplaza únicamente
   `custom_components/smart_led_manager/` por la carpeta completa del commit
   candidato; no mezcles archivos de distintos commits.
4. Inicia Core de nuevo. El mismo dominio y ConfigEntry conservan el `entry_id`,
   luces autorizadas, opciones, reglas, zonas, modos y solicitudes del Store.
5. Verifica que el dispositivo central conserve el sensor del motor y que cada
   zona tenga su dispositivo con el mismo selector y switches. Los `entity_id`
   y nombres personalizados deben permanecer iguales.
6. Abre **Configurar > Reglas inteligentes** y confirma que las reglas antiguas
   aparecen habilitadas, conservan sus valores y se pueden editar. Una regla
   duplicada debe usar un identificador nuevo y comenzar deshabilitada.
7. Abre el centro de administración y comprueba el catálogo unificado. Abre una
   regla numérica, revisa sus puntos y descarta sin guardar; no debe producir
   cambios físicos. Guarda después una edición controlada y comprueba la
   recarga.
8. Abre **Configurar** con el perfil en Español o Español (Latinoamérica). Si el
   navegador conservaba recursos anteriores, recarga la página sin caché o
   cierra y vuelve a abrir la aplicación.
9. Asigna un área opcional desde la edición de la zona. No edites archivos de
   `.storage` ni cambies el área de las luces físicas para completar esta
   prueba.
10. Con una cuenta administradora abre **Configurar > Centro de administración**
    y sigue el enlace interno, usa la barra lateral o entra en
    `/smart-led-manager-editor`. Si el panel no aparece, comprueba
    que copiaste `frontend/`, reinicia Core y recarga el navegador sin caché.
11. Simula un valor antes de guardar: la luz no debe cambiar. Guarda después una
    edición controlada, espera la recarga normal y confirma que la regla
    conserva su identificador y metadatos.

## Acceso al centro de administración

El panel se registra automáticamente cuando carga la única ConfigEntry y exige
administrador. No requiere añadir un recurso Lovelace ni configuración YAML.
Hay tres referencias de acceso:

1. **Barra lateral > Smart LED Manager**.
2. **Ajustes > Dispositivos y servicios > Smart LED Manager > Configurar >
   Centro de administración**, con enlace interno y el ajuste **Mostrar Smart
   LED Manager en la barra lateral**.
3. **Configurar > Reglas inteligentes > Abrir editor gráfico avanzado**, que
   conserva otro enlace al mismo centro.

Home Assistant 2026.11 no ofrece una API pública estable para redirigir
automáticamente desde un Options Flow; usa el enlace Markdown compatible. Si
se oculta la entrada lateral, `/smart-led-manager-editor` continúa disponible.
El panel administra reglas de estado, numéricas y de eventos. Permite CRUD
completo, destinos avanzados, condiciones, horarios, estilo, prioridad y
duración, y conserva el editor numérico. El Options Flow nativo sigue disponible
como alternativa compatible.

La interfaz `es-419` fue comprobada físicamente; el catálogo `es` tiene
cobertura automatizada, pero no una ejecución física independiente registrada.

La migración alpha.3 añade un campo de área opcional a cada zona, conserva sus
identificadores y no cambia el almacenamiento de solicitudes. Para volver a
alpha.2 restaura la copia de seguridad completa; no sustituyas sólo el código
después de migrar a un `minor_version` más reciente.

El Bloque B no incrementa el esquema: añade un campo opcional `enabled` a las
definiciones que se guarden. Aun así, una reversión de sólo código al Bloque A
no es segura si existen copias o reglas deshabilitadas, porque ese código las
trataría como activas. Restaura la copia completa anterior a Bloque B. Si debes
preparar una reversión manual, elimina primero las copias y reglas
deshabilitadas desde la versión nueva y verifica prioridades y destinos antes
de detener Core.

El Bloque B.1 tampoco cambia ConfigEntry ni Store. Para revertir únicamente el
panel, detén Core, restaura la carpeta completa del commit `f8b9fc9` y reinicia.
Las reglas y los puntos guardados siguen siendo compatibles, pero el rollback
de código no deshace ediciones: restaura la copia de seguridad si también
quieres recuperar los valores anteriores.

El Bloque C tampoco incrementa ConfigEntry ni Store, pero sí guarda campos que
el código B.1 no interpreta: `target_selection`, condiciones, horarios,
permanencia, activación numérica y reglas de evento. Para actualizar desde B.1,
detén Core y copia la carpeta completa; no elimines la entrada ni edites
`.storage`. Para revertir de forma segura, deshabilita o elimina primero las
reglas que usen campos del Bloque C y restaura la copia de seguridad completa.
Volver sólo a `6ad79e0` puede ignorar esas reglas nuevas y no deshace cambios de
opciones.

Después de actualizar, ejecuta C-01 a C-20 en una instancia aislada. Confirma
primero la compatibilidad de reglas antiguas y después crea reglas avanzadas.
No marques destinos dinámicos, triggers de dispositivo o hardware Zigbee como
aprobados por el solo hecho de que el formulario permita guardarlos.

## Desinstalación

1. Elimina primero la entrada desde **Dispositivos y servicios** para que se
   cancelen listeners y tareas.
2. Reinicia si Home Assistant lo solicita.
3. Si fue una instalación manual, elimina después
   `custom_components/smart_led_manager/` y reinicia de nuevo.

La descarga no fuerza una restauración ciega de las luces. Comprueba su estado
final y ajústalo con la integración física correspondiente si es necesario.
