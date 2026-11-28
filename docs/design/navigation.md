# Navegación
Una ConfigEntry y un centro de administración. Acceso por Options Flow y barra lateral opcional; conservar identificadores y ruta existente. No duplicar motores ni catálogos.

```text
Smart LED Manager
├─ Luces administradas → selección múltiple autorizada
├─ Zonas → listado → crear / editar
├─ Modos de iluminación → agrupados por zona → crear / editar / activar / desactivar
├─ Iluminación inteligente
│  ├─ Mis automatizaciones → listado unificado → editar / habilitar / deshabilitar / eliminar
│  ├─ Temperatura → editor numérico
│  ├─ Humedad → editor numérico
│  ├─ Energía → potencia / consumo → editor numérico
│  ├─ Seguridad → editor de estados
│  ├─ Presencia → editor de estados
│  ├─ Notificaciones → catálogo de avisos → crear / editar / duplicar / eliminar / simular / probar
│  ├─ Horarios → editor temporal
│  └─ Regla avanzada → condiciones simples + horario opcional
└─ Configuración
   ├─ General → barra lateral, versión y acceso al centro
   ├─ Prioridades → desempate, control manual y protección de la red
   ├─ Recuperación → explicación y demostración en pantalla
   ├─ Diagnóstico → lectura, actualización y descarga
   └─ Configuración nativa → ajustes de la misma entrada en Home Assistant
```

Guardar correctamente vuelve al listado pertinente y muestra confirmación. Atrás o Cancelar con cambios abre el diálogo con **Continuar editando**, **Descartar cambios y salir** y **Guardar y salir**. Sin cambios, la navegación es directa. Ante un error de validación o del servidor, el formulario conserva el borrador. La ruta del panel se mantiene. Las escenas y los efectos forman parte de Modos de iluminación.

C.2.3 abre **Iluminación inteligente** con las nueve entradas del árbol.
**Energía** ofrece potencia instantánea y energía acumulada por separado.
**Mis automatizaciones** usa el catálogo común. Desde C.2.4,
**Notificaciones** muestra los avisos guardados de ese catálogo, **Horarios**
abre el formulario sin fuente y **Regla avanzada** abre el editor de
condiciones. El editor compatible sigue disponible para árboles anidados y
configuraciones avanzadas. En C.2.5, **Configuración** reúne cinco opciones.
General y Prioridades usan el mismo diálogo de borrador y la misma
confirmación de guardado que los demás formularios. Con la barra lateral
oculta, el enlace de **Centro de administración** en Options Flow sigue
entrando al mismo panel.

Desde C.2.6, cada submenú, listado y formulario muestra **Volver** a la
izquierda e **Inicio**, con un icono de casa, a la derecha. Volver sigue
la jerarquía del panel. Potencia instantánea y Energía acumulada vuelven al
menú Energía cuando se abrieron desde allí. Inicio abre directamente las
cinco tarjetas de Smart LED Manager; la URL del panel se conserva. El menú
principal muestra las tarjetas sin un botón Inicio adicional.

En un borrador, Inicio abre el mismo diálogo que Volver o Cancelar.
Continuar editando devuelve el foco al control que lo abrió. Descartar
vuelve al destino elegido. Guardar y salir conserva ese destino hasta que
el coordinador confirma la revisión aplicada. Un fallo deja el borrador y
el formulario abiertos, y se puede reintentar el guardado.
