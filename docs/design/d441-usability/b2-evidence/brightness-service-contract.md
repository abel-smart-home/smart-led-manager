# Brillo porcentual en las acciones

Las cuatro acciones `activate`, `notify`, `set_scene` y
`set_manual_override` publican dos campos opcionales e independientes.
El editor nativo muestra primero **Brillo en porcentaje** (1–100 %)
y luego **Brillo técnico (compatibilidad)** (1–255). Los campos
conservan su nombre en YAML y se habilitan por separado en Home Assistant.
[Editor gráfico oficial](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-service-control.ts).

| Configuración enviada | Resultado |
| --- | --- |
| `brightness: 127` o `128` | Exactamente el raw histórico. Se conserva su coerción y rango. |
| `brightness_pct: 1/30/50/75/100` (un valor por llamada) | Raw 3, 77, 128, 191 o 255. |
| Ambos campos explícitos | Error traducido de conflicto antes de crear la solicitud. |
| Porcentaje booleano, null, vacío, fraccionario, no finito o fuera de rango | Error traducido de porcentaje inválido. |
| Entero representado por una plantilla | Entero JSON, número numéricamente entero o cadena de dígitos decimales de hasta tres posiciones. |
| Ambos campos omitidos | `notify` usa raw 255. `activate` y `set_scene` dejan el brillo sin configurar. El control manual conserva la distinción entre copiar el estado y recibir color explícito. |

La validación de presencia ocurre antes de aplicar defaults y el
porcentaje se convierte a raw en el schema de entrada. `notify`
establece 255 al construir el comando cuando ambas claves se omiten.
Los metadatos ya no publican un default de brillo, por lo que el
editor no añade 255 al abrir una acción nueva. Una acción antigua
con 255 explícito conserva el campo. Las acciones que consumen
definiciones guardadas siguen usando el catálogo. Se conservan los
demás defaults y los permisos y la rama de liberación manual actuales.

Ejemplo de acción porcentual:

```yaml
action: smart_led_manager.notify
data:
  targets: [light.demo]
  rgb_color: [255, 0, 0]
  brightness_pct: 50
  duration: 5
```
