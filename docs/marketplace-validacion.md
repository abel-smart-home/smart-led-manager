# Validación focalizada de Marketplace

**Estado:** pendiente de ejecutar en una instancia aislada con Marketplace
y conexión GitHub operativos. El resultado se registra después de publicar
`0.1.0-alpha.3`.

1. En Home Assistant 2026.11 o posterior con Demo, abre
   [Smart LED Manager desde My Home Assistant](https://my.home-assistant.io/redirect/marketplace_repository/?owner=abel-smart-home&repository=smart-led-manager&category=integration)
   o usa **Ajustes → Marketplace → Agregar desde enlace**. Conecta GitHub
   y acepta el alta como integración.
2. Habilita la entidad e interruptor de pre-release del repositorio y
   selecciona la versión `0.1.0-alpha.3` en su página. Instala y
   reinicia Core cuando lo solicite.
3. Añade Smart LED Manager desde **Dispositivos y servicios**, selecciona
   una única luz Demo autorizada, crea una zona y activa un modo.
4. Abre el centro de administración, comprueba la versión en la entrada,
   revisa registros y verifica la instalación y entidad de actualización
   de Smart LED Manager en Marketplace.

| Comprobación | Resultado |
| --- | --- |
| Enlace y alta de repositorio personalizado | Pendiente |
| Clasificación integración y disponibilidad de la pre-release | Pendiente |
| Descarga, instalación y reinicio | Pendiente |
| Versión instalada e integración añadida | Pendiente |
| Selección Demo, activación del modo y administración | Pendiente |
| Registros y seguimiento de actualizaciones | Pendiente |

Registra Core, fecha, SHA/tag instalado, resultado y errores si los hubiera.
La comprobación utiliza una instancia de laboratorio y no acredita nuevas
variantes Zigbee o voz física.
