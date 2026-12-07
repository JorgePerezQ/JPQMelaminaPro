# Plan de implementación — Despiece, Planchas y Hoja de Corte

> **Alcance acordado:** (1) todo dentro de SketchUp (Ruby + UI HtmlDialog), (2) además portar el algoritmo guillotina real a JS para que funcione también fuera de SketchUp, y (4) este plan detallado antes de tocar código.
> **Decisiones ya tomadas:** formatos de plancha por material — melamina **2750 × 1830 mm**, MDF **2440 × 1220 mm**; refilado **10 mm** perimetral.
> **Regla rectora:** evolución aditiva (Regla 3.5). No se elimina ni degrada ninguna funcionalidad existente.

---

## 1. Estado actual (verificado en el repositorio)

### Lo que ya existe y funciona (Ruby)

| Componente | Qué hace |
| :--- | :--- |
| [`CutlistExtractor.extract`](jpq_melamina_pro/core/cutlist_extractor.rb:25) | Extrae del modelo las piezas con bruto/neto, cantos L1/L2/A1/A2, veta, material, espesor, cantidad, `ranura`, `mecanizados` (JSON) y `mecanizado_led`. Devuelve también `metricas`. |
| [`GuillotinePacker.pack`](jpq_melamina_pro/optimizer/guillotine_packer.rb:31) | Agrupa por material, empaqueta con heurística Best Short Side Fit + FFD, respeta kerf y veta, y devuelve `total_tableros`, m² y `tableros[]` con piezas ubicadas (`x, y, w, h, rotada, orden_corte`). |
| [`CsvExporter.export`](jpq_melamina_pro/exporters/csv_exporter.rb:23) | Exporta la **lista de despiece** (formatos estándar/Pelíkano/Masisa/Sodimac). Usa `UI.savepanel`. |
| [`ExcelExporter.export`](jpq_melamina_pro/exporters/excel_exporter.rb:22) | Exporta la lista de despiece a XML Spreadsheet 2003 (.xls). Usa `UI.savepanel`. |

### Lo que existe pero está desconectado (JS)

| Componente | Problema |
| :--- | :--- |
| [`optimizer_canvas.js`](jpq_melamina_pro/web/js/optimizer_canvas.js:31) | Ya dibuja plancha, refilado, piezas con orden de corte y cazoletas Ø35, pero busca `#optimizerCanvas`, `#lblPlanchaActual` y `#lblAprovechamientoPlancha`, que **no existen** en `index.html`. |
| `optimizarCorte` (Ruby) | Nunca se invoca desde JS y no existe `window.onCorteOptimizado`. |
| `exportarArchivo` (Ruby) | Nunca se invoca desde JS y no existe `window.onArchivoExportado`. |

### Defectos previos que bloquean el flujo (comprobados)

1. `WorkshopConstants::TABLERO_LARGO_MM` y `TABLERO_ANCHO_MM` **no están definidos** → `pack` lanza `NameError` si no recibe `tablero_largo`/`tablero_ancho`.
2. El refilado por defecto de `pack` es `REFILADO_POR_BORDE_MM = 2.0`; la Regla 2.7 exige **10 mm** (`REFILADO_PERIMETRAL_MM = 10.0` existe y nadie la usa).
3. `pack` descarta silenciosamente las piezas que no caben: las junta en `piezas_no_cupieron` pero **no las devuelve** en el resultado.
4. Las piezas ubicadas no devuelven `material`, `espesor`, `ranura`, `es_puerta` ni `perforaciones` (el renderizador los infiere por nombre o los genera).
5. `onDespieceExtraido` ([`app.js`](jpq_melamina_pro/web/js/app.js:8882)) no conserva `veta`, `mecanizados`, `mecanizado_led` ni `cantidad` real: sin `veta` el optimizador no puede decidir rotaciones.

---

## 2. Arquitectura propuesta

### 2.1 Capa Ruby (mínima y aditiva)

| Archivo | Cambio |
| :--- | :--- |
| [`core/constants.rb`](jpq_melamina_pro/core/constants.rb) | Añadir `TABLERO_LARGO_MELAMINA_MM = 2750.0`, `TABLERO_ANCHO_MELAMINA_MM = 1830.0`, `TABLERO_LARGO_MDF_MM = 2440.0`, `TABLERO_ANCHO_MDF_MM = 1220.0` y `REFILADO_PERIMETRAL_MM` como valor oficial del optimizador. |
| [`optimizer/guillotine_packer.rb`](jpq_melamina_pro/optimizer/guillotine_packer.rb:31) | **Aditivo:** incluir `piezas_no_cupieron` en la respuesta; propagar `material`, `espesor`, `ranura`, `es_puerta` y `mecanizados` a cada pieza ubicada; aceptar `tableros_por_material` opcional (si no se envía, comportamiento actual). No se cambia la heurística. |
| `optimizer/guillotine_packer.rb` | Usar `REFILADO_PERIMETRAL_MM` como respaldo (no `REFILADO_POR_BORDE_MM`). |
| **Nuevo** `exporters/optimizacion_exporter.rb` | Exporta la **hoja de corte** (por plancha: material, formato, piezas, coordenadas, orden, mermas, cortes especiales) a CSV y a XML Spreadsheet. Reutiliza el formato de los exporters actuales. |
| [`controller.rb`](jpq_melamina_pro/controller.rb:230) | Añadir acción `exportarOptimizacion` → `onOptimizacionExportada` (aditiva). Mantener `exportarArchivo` intacta. |

### 2.2 Capa JS (nueva, modular)

```
web/js/corte/
  corte_core.js        constantes (formatos, kerf, refilado), agrupación por material+espesor,
                       construcción del payload y fusión de resultados
  corte_guillotine.js  PORT REAL del algoritmo (FFD + Best Short Side Fit + guillotina + kerf + veta)
  corte_optimizador.js cliente: llama optimizarCorte por grupo; si no hay SketchUp usa corte_guillotine.js
  corte_vista.js       vista de planchas (canvas, navegación, resumen, piezas fuera de plancha)
  corte_hoja.js        hoja de corte imprimible (diagrama + secuencia + cortes especiales)
  corte_export.js      CSV / Excel (lista y hoja de corte) + manejo de onArchivoExportado
  corte_init.js        arranque y registro de acciones en NS.Eventos
```

```
web/css/corte/
  corte_tokens.css     variables y primitivas del módulo
  corte_vista.css      modal, canvas, navegación, resumen
  corte_hoja.css       hoja imprimible + @media print
```

Todo se registra en el despachador existente (`NS.registrar`) y se inicializa desde `ui_lienzo.js` (una línea aditiva).

### 2.3 HTML (aditivo)

Nuevo modal `#modalHojaCorte` en [`index.html`](jpq_melamina_pro/web/index.html), con:

- Resumen: **planchas totales**, planchas por material/espesor, m² útiles/brutos, **% aprovechamiento**, **% merma**, piezas que no cupieron.
- `#optimizerCanvas` + `#lblPlanchaActual` + `#lblAprovechamientoPlancha` + botones anterior/siguiente (el renderizador actual queda funcional).
- Tabla de **secuencia de corte** de la plancha visible (paso, tipo, coordenada, longitud).
- Tabla de **cortes especiales**: ranura de fondo, cazoletas Ø35, minifix, canal LED, calado eléctrico.
- Botones: **Optimizar**, **Imprimir hoja**, **Exportar CSV**, **Exportar Excel**.

Puntos de entrada: cabecera del modal de despiece, panel «Despiece» del dock y paso 5 del modo guiado.

---

## 3. Contratos de datos

### 3.1 Petición `optimizarCorte` (una llamada por material + espesor)

```json
{
  "tablero_largo": 2750, "tablero_ancho": 1830,
  "refilado": 10, "kerf": 4, "estrategia_corte": "longitudinal",
  "piezas": [
    { "id": "PZA-1", "nombre": "Costado Izquierdo", "largo_neto": 1800.0, "ancho_neto": 580.0,
      "cantidad": 2, "veta": "longitudinal", "material": "Pelikano Blanco Nieve 18mm",
      "espesor": 18, "es_puerta": false, "ranura": "R (18mm)",
      "mecanizados": "[]", "mecanizado_led": "" }
  ]
}
```

### 3.2 Respuesta `onCorteOptimizado` (se conserva y se amplía)

```json
{
  "ok": true, "total_tableros": 3,
  "superficie_total_m2": 15.1, "superficie_util_m2": 11.9, "desperdicio_total_pct": 21.2,
  "tableros": [
    { "numero": 1, "material": "...", "largo": 2750, "ancho": 1830, "refilado": 10, "kerf": 4,
      "aprovechamiento": 78.4, "desperdicio_pct": 21.6,
      "piezas": [ { "id": "PZA-1-1", "nombre": "Costado Izquierdo", "x": 10, "y": 10,
                    "w": 1800, "h": 580, "rotada": false, "orden_corte": 1,
                    "es_puerta": false, "ranura": "R (18mm)" } ] }
  ],
  "piezas_no_cupieron": [ { "nombre": "...", "w": 2800, "h": 600, "motivo": "excede plancha útil" } ]
}
```

### 3.3 Estado en el frontend (aditivo)

```js
AppState.corteOptimizado = {
  grupos: [ { material, espesor, formato: {largo, ancho}, resultado } ],
  resumen: { total_planchas, por_material: [...], m2_utiles, merma_pct },
  piezas_no_cupieron: []
};
```

---

## 4. Flujo de usuario

1. El usuario diseña el mueble y pulsa **Despiece**.
2. Al abrirse la lista, se calcula sola la optimización (o con el botón **Optimizar**).
3. La app muestra el resumen: *«3 planchas de melamina 18 mm + 1 plancha de MDF 3 mm · 21 % de merma»*.
4. El usuario recorre las planchas (1/N) y ve el diagrama con el orden de corte.
5. Pulsa **Hoja de corte** → vista imprimible por plancha con secuencia, medidas, veta y cortes especiales.
6. Exporta **CSV/Excel** de la lista y/o de la hoja de corte.

---

## 5. Decisiones de cálculo (fijadas)

| Parámetro | Valor | Fuente |
| :--- | :--- | :--- |
| Plancha melamina | 2750 × 1830 mm | Decisión del usuario |
| Plancha MDF | 2440 × 1220 mm | Decisión del usuario |
| Refilado | 10 mm por borde | Regla 2.7 |
| Kerf | 4 mm | Regla 2.7 |
| Agrupación | material + espesor | Cada compra es una plancha distinta |
| Veta | `longitudinal` por defecto; rotación solo si `libre` | Regla 3.3 |
| Estrategia | guillotina longitudinal (configurable) | Implementación actual |
| Piezas fuera de plancha | Se listan como alerta; nunca se descartan en silencio | Nuevo |
| Cortes especiales | ranura de fondo, cazoletas Ø35, minifix, canal LED, calado eléctrico | Datos reales del extractor |

---

## 6. Plan por fases

### Fase 0 — Correcciones previas (bloqueantes)
- Constantes de plancha y refilado.
- `pack` devuelve `piezas_no_cupieron` y propaga material/espesor/ranura/es_puerta.
- `onDespieceExtraido` conserva `veta`, `cantidad`, `mecanizados`, `mecanizado_led`.
- **Criterio de aceptación:** `pack` con piezas de prueba devuelve 0 excepciones y las piezas fuera de plancha aparecen en la respuesta.

### Fase 1 — Optimizador JS real
- Portar el algoritmo con la misma heurística y constantes.
- **Criterio:** con el mismo fixture, JS y Ruby dan el mismo número de planchas y la misma merma (±0.1 %).

### Fase 2 — Motor de optimización en la UI
- `corte_optimizador.js` + `corte_core.js`; llamada por grupo y fusión.
- `window.onCorteOptimizado` y fallback local.
- **Criterio:** en SketchUp usa Ruby; en navegador usa JS; ambos llenan `AppState.corteOptimizado`.

### Fase 3 — Vista de planchas
- Modal, canvas, navegación, resumen y alertas de piezas fuera de plancha.
- **Criterio:** se ven N planchas, aprovechamiento y merma; el renderizador existente dibuja sin cambios.

### Fase 4 — Hoja de corte imprimible
- Diagrama + secuencia + cortes especiales + datos del proyecto.
- **Criterio:** `@media print` produce una hoja por plancha, sin controles.

### Fase 5 — Exportación
- CSV/Excel de la lista (existente) y de la hoja de corte (nuevo exporter).
- **Criterio:** archivo generado y ruta devuelta por `onArchivoExportado`/`onOptimizacionExportada`.

### Fase 6 — Verificación
- Ruby: `ruby -c` y prueba del packer con fixture real.
- JS: comparación Ruby vs JS y prueba de la UI en Chromium headless con respuestas simuladas (solo para test; el código de producción no simula nada).
- Capturas finales en `documentos/capturas_corte/`.

---

## 7. Riesgos y límites

1. **Impresión dentro de `UI::HtmlDialog`**: `window.print()` puede no estar disponible según la versión de CEF. Mitigación: generar un HTML imprimible y abrirlo con el navegador del sistema (`UI.openURL`), o exportarlo. Se validará en SketchUp real.
2. **`UI.savepanel` / `UI.messagebox`**: bloquean el hilo y abren diálogos nativos; se mantienen (comportamiento actual) y se documentan.
3. **Cortes especiales**: el extractor entrega `ranura`, `mecanizados` y `mecanizado_led` como texto/JSON; hay que parsearlos y, si algún dato viene vacío, mostrarlo como «sin mecanizado» (nunca inventarlo).
4. **Piezas mayores que la plancha útil**: se listan como alerta; no se recortan ni se rotan contra la veta.
5. **Compatibilidad CEF**: CSS conservador (sin `color-mix`, `:has`, flex-`gap`) como en la capa de UI ya entregada.

---

## 8. Decisiones pendientes (para ti)

1. **Alcance de «cortes especiales»**: ¿ranura de fondo, cazoletas Ø35, minifix, canal LED y calado eléctrico, o también ingletes y perforaciones de estante?
2. **Veta por defecto**: hoy el extractor marca `longitudinal`; en melaminas unicolores podría permitirse `libre` para mejorar el aprovechamiento. ¿Lo dejamos estricto o lo hacemos configurable?
3. **Impresión**: ¿basta con `window.print()` y, si falla, exportar HTML/PDF desde el navegador?
4. **Formato de la hoja**: una plancha por página (recomendado) o dos planchas por A4/A3.
5. **Exportación**: ¿la hoja de corte va en CSV/Excel junto a la lista, o en archivos separados?

---

## 9. Archivos que se tocarán (resumen)

**Nuevos:** `web/js/corte/*.js` (7), `web/css/corte/*.css` (3), `exporters/optimizacion_exporter.rb`.

**Aditivos:** `core/constants.rb`, `optimizer/guillotine_packer.rb`, `controller.rb`, `web/index.html`, `web/js/app.js` (solo el mapeo de `onDespieceExtraido`), `web/js/ui/ui_lienzo.js` (una línea).

**Sin cambios:** `styles.css`, `preview_3d.js`, motores existentes, panel clásico.
