# Smart LED Manager — Cierre documental D.3 y ampliación D.3.1

Repositorio oficial https://github.com/abel-smart-home/smart-led-manager
Rama feat/v0.1.0-alpha.3-c2; PR #3 abierto en borrador; versión 0.1.0-alpha.3.
Consulta estado remoto y AGENTS.md antes de modificar nada. La base funcional D.3 aprobada es `657dc731d12a3afa9ef0ecb331cfb7fcfc6bcc44`, HEAD documental consultado `fcef8b6cb71ac9e6ee7ebeb8ea4600d8af3390b1`. No modificar main (`a04e925b9fea426464742644943fd79bb4ed9550` al consultar).

## Fase 1 — Cerrar documentalmente D.3
Resultados del propietario, 3 de diciembre de 2026, HAOS VirtualBox, Core 2026.11.3, mismo SHA funcional D.3:
- D3-01 selectores sin interruptor: Aprobada.
- D3-02 activar/desactivar/liberar: Aprobada.
- D3-03 modos por zona: Aprobada.
- D3-04 renombrar sin romper scripts: Aprobada.
- D3-05 persistencia después del script: Aprobada.
- D3-06 avisos y recuperación: Aprobada.
- D3-07 ambiente completo: Aprobada.
- D3-08 interruptores y aliases: Aprobada.
- D3-09 persistencia y actualización: Aprobada.
- D3-10 Matter Hub y Alexa reales: pendiente externo, trasladar a D.4.
- Validación visual: Aprobada.
Observación literal del propietario: «al ejecutar los scripts las luces funcionan tal como se esperaba, todo bien, pero si quiero apagar las tiras como lo hago? tomando en cuenta que serian comandos de voz».
Registrar 9/9 casos de laboratorio (9/10 principales contando externo), 0 fallos, 0 pendientes ordinarios de laboratorio, visual aprobada. La observación constituye una nueva necesidad de alcance (apagado explícito por motor), no un fallo de los casos aprobados. Mantener pendiente D3-10. Actualizar changelog, roadmap, guía, plan de pruebas, evidencia y PR según corresponda. Conservar las diez referencias originales de D.3 y su historial CI. Confirmar árbol del componente idéntico al SHA funcional, publicar commit exclusivamente documental, CI y SHA de cierre separado antes de cambios funcionales.

## Fase 2 — Implementar solo D.3.1
El propietario aceptó la propuesta de añadir modos apagados. Extrae el paquete adjunto Smart_LED_Manager_D31_paquete_Codex.zip, verifica los seis archivos listados en SHA256SUMS_D31.txt y archiva los siete originales intactos en docs/design/d31-reference/. Consulta íntegramente Smart_LED_Manager_D31_diseno_funcional.md, HTML v1.3.2 y las tres capturas. Conserva el diseño D.3 (guía, selector, aliases, entidades) y D.1/D.2. El contrato funcional prevalece sobre los ejemplos de maqueta. No sustituir arbitrariamente una función por otra si la API limita su implementación; informar y solicitar aprobación.

Añadir estado Encendida/Apagada a modo persistente usando motor/controlador existente. No confundir `turn_on` deseado con `allow_turn_on`. El modo apagado gana o pierde por prioridad y puede ser temporalmente enmascarado. No utilizar color negro, brillo cero, envío directo ni apagado de alimentación. No cambiar semántica de liberar/desactivar. Reutilizar catálogo y servicios nativos con IDs estables, sin switch adicional obligatorio. Probar los diez casos D31-01 a D31-10 del contrato. Documentar especialmente la reversión segura: D.3 no reconoce apagado de modos, restaurar copia anterior compatible en VM y no interpretar automáticamente modos apagados como encendidos en una instalación en uso. Conservar prueba de actualización de caché y configuración compatible.

Mantener matriz base 296 pruebas/Core 2026.11.0, .2, .3; 21 frontend; 86.28% cobertura ramas como referencia. Añadir pruebas específicas, ejecutar Ruff, pytest con cobertura, frontend, Chromium, browser_update, Hassfest y HACS/Marketplace. No reducir cobertura sin explicación. Conservar histórico D1-05, M-06, M-10/M-15/M-17, D3-10 y variantes físicas. Registrar por separado simulación, Demo, prueba externa y hardware real.

Entregar SHA funcional exacto, ZIP de instalación verificado byte por byte contra Git, SHA256 del ZIP, HEAD documental separado con árbol idéntico, CI y cobertura, inventario, comparación visual de Core con capturas escritorio claro y móvil oscuro, guía práctica D31-01 a D31-10 y reversión segura, incidencias y limitaciones. Incluir cómo seleccionar Apagado desde script nativo y conservar control de voz sin duplicados. No declarar aprobación del propietario de la implementación hasta su prueba.

Restricciones: no fusionar, cerrar PR, modificar main, publicar release, etiquetar, eliminar ramas, cambiar versión ni implementar D.4/beta.1. No crear otro motor, otro editor de scripts, interruptores momentáneos, control de luces tradicionales ni integración automática con Matter Hub. Detenerse al finalizar D.3.1 y entregar resultados para validación.

Principio permanente: Home Assistant coordina la casa; Smart LED Manager administra las tiras LED. Nuestro objetivo es facilitar el uso de tiras inteligentes sin exigir estudiar programación de automatizaciones.
