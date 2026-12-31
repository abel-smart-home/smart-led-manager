# Smart LED Manager

<img src="custom_components/smart_led_manager/brand/icon@2x.png" alt="Smart LED Manager" width="112">

**Organiza tus tiras LED en Home Assistant y deja que cada luz muestre la iluminación que corresponde en cada momento.**

Smart LED Manager es una integración comunitaria de funcionamiento local. Aprovecha
las entidades de luz que ya tienes en Home Assistant y coordina modos, reglas,
avisos y cambios manuales según tus preferencias. Toda la configuración habitual
se realiza desde la interfaz gráfica.

> **Versión estable `0.1.0`.** Primera release estable del alcance funcional
> acreditado en alpha.3. Haz una copia de seguridad antes de actualizar.
> [Release](https://github.com/abel-smart-home/smart-led-manager/releases/tag/0.1.0) ·
> [Validación y alcance](docs/marketplace-validacion.md).

## Qué puedes hacer

- **Modos y zonas.** Organiza tus luces por habitación y guarda ambientes como Cine,
  Lectura o Luz ambiente con colores, brillo y efectos.
- **Reglas inteligentes.** Vincula temperaturas, humedad, energía, presencia y
  otras entidades de Home Assistant a cambios de iluminación.
- **Prioridades y avisos temporales.** Un aviso puede interrumpir un modo y,
  al terminar, se muestra la solicitud que siga vigente para cada luz.
- **Brillo y persistencia.** Un modo puede conservar el brillo actual.
  Zonas, modos, reglas y solicitudes persistentes se recuperan al reiniciar.
- **Control manual.** Decide cómo respetar los cambios manuales. Puedes habilitar
  la liberación del control manual detectado cuando solicites un modo de nuevo.
- **Automatizaciones y voz.** Activa modos y avisos desde scripts y
  automatizaciones. Los interruptores opcionales de modos pueden exponerse
  a Alexa mediante Matter Hub, cuando el puente está configurado para ello.
- **Administración centralizada.** Gestiona las luces autorizadas, zonas, modos,
  reglas y preferencias desde un panel con diagnóstico y simulación de reglas.

![Centro de administración de Smart LED Manager](docs/design/d45-evidence/desktop-home.png)

## Requisitos

| | |
| --- | --- |
| Home Assistant | Mínimo 2026.11.0. Matriz automatizada de `main`: 2026.11.0, 2026.11.2, 2026.11.3 y 2026.12.3. |
| Luces | Al menos una entidad `light` configurada y autorizada. Las funciones dependen de las capacidades de esa entidad. |
| Instalación | Marketplace integrado desde 2026.11 o instalación manual. |
| Cuenta | Administrador de Home Assistant. GitHub para añadir el repositorio a Marketplace. |

Se ha validado físicamente con una Raspberry Pi 5, HAOS, ZHA y un controlador
RGB GLEDOPTO GL-C-007P, así como en laboratorio HAOS con luces Demo.
Las funciones de Smart LED Manager se ejecutan localmente, sin un servicio
propio en la nube. La distribución desde Marketplace y los puentes de voz
pueden requerir sus propias conexiones.

## Instalar desde Marketplace

[![Abrir Smart LED Manager en Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=abel-smart-home&repository=smart-led-manager&category=integration)

1. Abre **Ajustes → Marketplace → Agregar desde enlace**.
2. Introduce `https://github.com/abel-smart-home/smart-led-manager` y conecta
   GitHub si se solicita. Selecciona el tipo **Integración** si es necesario.
3. Abre Smart LED Manager en Marketplace, instala la estable `0.1.0` y
   reinicia Core cuando se solicite. Puedes mantener desactivado el canal
   de versiones preliminares.
4. Para una instalación nueva, ve a **Ajustes → Dispositivos y servicios → Añadir integración**,
   busca **Smart LED Manager** y selecciona tus luces.

El canal de distribución es el repositorio personalizado. Consulta las
[releases](https://github.com/abel-smart-home/smart-led-manager/releases) y la
[guía de instalación y actualización](docs/installation.md) para usar el ZIP
manual o conservar una configuración existente.

Desde alpha.3, aplica la actualización sobre la entrada existente. Si
Marketplace identifica la instalación como `25495e1`, abre **Instalar
otra versión** en la ficha y selecciona `0.1.0` explícitamente.

## Primeros pasos

1. Abre **Smart LED Manager** desde la barra lateral.
2. Crea una zona con las luces que quieres administrar.
3. Guarda un modo habitual y actívalo. Añade otros modos o reglas según tus
   necesidades.
4. Ajusta las prioridades y el control manual desde **Configuración**.

![Modos de iluminación](docs/design/d45-evidence/desktop-modes.png)

## Ejemplos cotidianos

| Necesidad | Configuración |
| --- | --- |
| «Alexa, enciende Cine» | Crea un modo Cine y expón su interruptor a través de Matter Hub. |
| Color según la temperatura | Usa una regla inteligente con el sensor de temperatura, puntos de color y prioridad. |
| Aviso de lavadora terminada | Crea un aviso temporal verde de mayor prioridad desde la automatización de la lavadora. |
| Recuperar la iluminación habitual | Al vencer el aviso, el motor recupera la solicitud vigente por prioridad. |
| Alternar ambiente y control manual | En Prioridades, selecciona respetar cambios manuales detectados y habilita la liberación al activar un modo. |

![Regla de temperatura](docs/design/d45-evidence/desktop-temperature.png)

Las [capturas del componente instalado](docs/design/d45-evidence/README.md)
corresponden al candidato aprobado `ff5408c` en Core 2026.11.3 con datos de
laboratorio.

## Limitaciones actuales

- El arbitraje se realiza por entidad de luz autorizada. El control específico
  de segmentos y píxeles de tiras direccionables, WLED y ESPHome Addressable
  Light está previsto para etapas futuras.
- La validación con dos controladores Zigbee sigue aplazada. D42-11 es
  parcial, F4-06 quedó sin reproducir y la medición de tráfico Zigbee está
  pendiente. [Registro físico](docs/haos-d46-consolidacion.md).
- La detección de control manual y las órdenes de voz dependen de los cambios
  de estado y órdenes que realmente reciba Home Assistant.
- Las escenas avanzadas y las animaciones adicionales quedan en la
  [hoja de ruta](docs/roadmap.md). La iluminación de seguridad es orientativa
  y requiere un sistema certificado para alarmas, incendios o emergencias.

## Documentación y soporte

La [campaña de mantenimiento posterior a alpha.3](docs/mantenimiento-alpha3.md)
registra las dependencias de desarrollo y los resultados de CI.

- [Instalación y actualización](docs/installation.md) · [Configuración](docs/configuration.md) · [Acciones](docs/actions.md)
- [Diagnóstico y solución de problemas](docs/troubleshooting.md) · [Reportar un problema](https://github.com/abel-smart-home/smart-led-manager/issues)
- [Validación de alpha.3](docs/haos-d46-consolidacion.md) · [Historial de cambios](CHANGELOG.md) · [Hoja de ruta](docs/roadmap.md)
- [Arquitectura](docs/architecture.md) · [Requisitos](docs/requirements.md) · [Contribuir](CONTRIBUTING.md)

## Licencia

Apache License 2.0. Consulta [LICENSE](LICENSE), los
[avisos de terceros](THIRD_PARTY_NOTICES.md) y la
[política de seguridad](SECURITY.md).
