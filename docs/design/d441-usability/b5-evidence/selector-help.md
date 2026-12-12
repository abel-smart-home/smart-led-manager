# Actualizar las opciones en un selector de Home Assistant

1. Crea, renombra o elimina el modo, zona o aviso guardado en Smart LED Manager.
2. Espera la confirmación de la configuración aplicada.
3. Si estabas editando un script o automatización de Home Assistant, guarda los
   cambios válidos o descártalos conscientemente.
4. Recarga normalmente la página del editor y vuelve a abrir el selector.
5. Si tienes un borrador incompleto, déjalo abierto y consulta las opciones en
   otra pestaña de la misma sesión.

Si sigue faltando una opción, protege primero tus cambios y utiliza Ctrl+F5
como diagnóstico final. Si solo funciona con recarga forzada, registra el
Core, el navegador y el caso antes de aceptar ese procedimiento.

## Identidad y publicación

En `cd11efd`, `services.py` registra los esquemas de invocación y publica
opciones con `async_update_mode_schemas`, `async_update_notice_schema` y
la API oficial `async_set_service_schema`. `__init__.py` vuelve a publicar
tras aplicar la configuración. El catálogo aporta las etiquetas y los
identificadores estables. `services.yaml` describe las acciones, `config_flow.py`
conserva los selectores nativos y `visual_editor.py` valida acceso, IDs y
revisión de los cambios. La consulta `get_services` permite distinguir los
metadatos del servidor de la colección ya cargada por el editor.

Se comprueban `activate_mode`, `deactivate_mode`, `set_zone_mode` y
`run_notice`. El modo se muestra como «Nombre — Zona». Los scripts y las
automatizaciones guardan el ID y conservan sus referencias al renombrar.

## Niveles comprobados en A

| Core | Frontend | Instalación de A | Recarga normal |
| --- | --- | --- | --- |
| 2026.11.0 | 20261028.4 | Contenedor oficial | 7 de 7 |
| 2026.11.2 | 20261028.6 | Contenedor oficial | 7 de 7 |
| 2026.11.3 | 20261028.8 | Contenedor oficial | 7 de 7 |
| 2026.12.0 | 20261125.4 | HAOS VirtualBox | 7 de 7 |
| 2026.12.2 | 20261125.5 | Sin recorrido de A | Pendiente |

A significa actualización en el editor abierto. B significa reapertura
de la acción o editor. C significa recarga normal. D significa recarga
forzada. La reapertura sola resultó insuficiente en cuatro ensayos
representativos de A. El recorrido instalado de B.5 conserva esos
resultados históricos y aporta su propia evidencia del SHA final.
[Investigación original](../research/ux03-selector-results.md).
