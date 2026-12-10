# Guía de instalación y prueba en SketchUp — JPQMelaminaPro 2.5.10

Esta guía permite instalar la extensión y validar de punta a punta el flujo
**diseño → despiece → planchas → hoja de corte → exportación**.

---

## 1. Requisitos

| Elemento | Requisito |
|---|---|
| SketchUp | 2017 o superior (necesita `UI::HtmlDialog`) |
| Sistema | Windows 10/11 o macOS 11+ |
| Navegador interno | CEF incluido en SketchUp (no requiere Chrome) |
| Empaquetado | `zip` disponible si se regenera el `.rbz` |

---

## 2. Instalación

### Opción A — Instalador `.rbz` (recomendada)

Hay dos paquetes:

| Archivo | Tamaño | Uso |
|---|---|---|
| `jpq_melamina_pro.rbz` | ~0.5 MB | **Actualizar** una instalación existente (código Ruby + web, sin texturas) |
| `jpq_melamina_pro_full.rbz` | ~474 MB | **Instalación limpia** (incluye el catálogo de texturas) |

1. Generar el paquete (desde la raíz del repositorio):

   ```bash
   ruby package_extension.rb                    # ligero (actualización)
   INCLUIR_TEXTURAS=1 ruby package_extension.rb # completo (instalación limpia)
   ```

2. En SketchUp: **Ventana → Gestor de extensiones → Instalar extensión**.
3. Seleccionar el `.rbz` y aceptar.
4. Reiniciar SketchUp.

> **Actualizar sin perder texturas:** instalar `jpq_melamina_pro.rbz` (ligero).
> El Gestor de extensiones sobrescribe el código y conserva las carpetas de
> texturas ya presentes en `Plugins/jpq_melamina_pro/textures`.

### Opción B — Copia manual (desarrollo)

Copiar a la carpeta de plugins:

- **Windows:** `%APPDATA%\SketchUp\SketchUp 20XX\SketchUp\Plugins\`
- **macOS:** `~/Library/Application Support/SketchUp 20XX/SketchUp/Plugins/`

Deben quedar:

```
Plugins/jpq_melamina_pro.rb
Plugins/jpq_melamina_pro/   (carpeta completa)
```

5. Reiniciar SketchUp.

> Si se actualiza el código, usar **Extensiones → Recargar extensiones** o
> reiniciar. Los scripts web llevan `?v=2.5.10` para invalidar la caché de CEF.

### Opción C — Actualización directa desde WSL (sin reinstalar)

Con el repositorio en WSL y SketchUp en Windows, se puede sincronizar el código
sobre la instalación existente sin generar ni instalar el `.rbz`:

```bash
./actualizar_sketchup.sh
# o con una ruta distinta:
SKETCHUP_PLUGINS="/mnt/c/Users/<usuario>/AppData/Roaming/SketchUp/SketchUp 2026/SketchUp/Plugins" ./actualizar_sketchup.sh
```

El script:

1. Hace backup del código instalado en `~/backup_jpq_<fecha>`.
2. Copia Ruby + web con `rsync`, **excluyendo `textures/` y `scratch/`** (las
   texturas instaladas se conservan).
3. Verifica versión, `MODULO_PROF_MIN_MM`, exportador, `?v=2.5.10` y que no
   falte ninguna constante `WorkshopConstants::`.

Después basta con **Extensiones → Recargar extensiones** o reiniciar SketchUp.

---

## 3. Abrir la suite

- Barra de herramientas **JPQMelaminaPro**, o
- Menú **Extensiones → JPQMelaminaPro**, o
- Consola Ruby: `JPQMelaminaPro.abrir_dialogo_principal`

Se abre un diálogo de 1360 × 860 con los 5 hubs.

---

## 4. Checklist de prueba

### Paso 1 — Crear geometría de prueba

1. Ir al hub **Estudio Espacial**.
2. Crear un módulo base (ancho 800, alto 720, profundidad 560, espesor 18).
3. Añadir interior: 2 repisas y 1 cajonera de 3 cajones.
4. Añadir puertas batientes.
5. Pulsar **Construir en SketchUp**.

**Esperado:** el mueble aparece en el modelo 3D sin errores en la consola Ruby
(**Ventana → Consola Ruby**).

### Paso 2 — Extraer despiece

1. Abrir **Lista Despiece & 2D** (cabecera o hub Despiece).
2. Pulsar **Actualizar**.

**Esperado:**
- Tabla con piezas, medidas bruta/neta, cantos, material, espesor y ranura.
- Badge de total de piezas y metros de canto.
- Sin `ReferenceError` en la consola.

### Paso 3 — Calcular planchas

1. En el mismo modal, localizar la barra **Corte y planchas**.
2. Pulsar **Calcular planchas**.

> Si aún no se ha extraído el despiece, la app lo solicita automáticamente a
> SketchUp y espera hasta 10 s antes de calcular. También se puede usar el
> botón **Calcular planchas** dentro de la ventana de planchas.

**Esperado:**
- Se abre la vista de planchas con el canvas 2D.
- Badge de resumen: `N plancha(s) · X m² útiles · merma Y %`.
- Si hay piezas mayores que la plancha, aparece la alerta y el contador «fuera».

### Paso 4 — Navegar planchas

1. Usar **◀ Anterior** / **Siguiente ▶**.

**Esperado:** la etiqueta cambia a `Plancha i de N`, el aprovechamiento se
actualiza y la tabla muestra las piezas de esa plancha con su orden de corte.

### Paso 5 — Veta y formato de plancha

1. En **Veta**, alternar `Estricta` y `Libre` y recalcular.
2. En **Plancha**, probar:
   - `Auto por marca` (melamina 2750×1830, MDF 2440×1220).
   - `Melamina 2750 × 1830`.
   - `MDF 2440 × 1220`.
   - `Personalizado…` con largo/ancho propios (p. ej. 3050 × 1850).

**Esperado:** el número de planchas y la merma cambian de forma coherente; el
formato personalizado se refleja en la cabecera de cada plancha.

### Paso 6 — Hoja de corte imprimible

1. Pulsar **Hoja de corte**.

**Esperado:**
- Se abre un HTML en el visor del sistema (vía `UI.openURL`).
- Página 1: resumen de material y m².
- Una página por plancha, con plano a escala, refilado punteado, cazoletas Ø35,
  luz LED, ranura y rieles de puertas corredizas.
- Tabla de piezas con la columna «Cortes especiales».

### Paso 7 — Exportaciones

1. **CSV planchas** → guardar y abrir en Excel.
2. **CSV resumen** → verificar una fila por material y la fila TOTAL.
3. **Excel** → abrir el `.xls` (dos hojas: Planchas y Resumen).
4. **CSV despiece** → verificar 20 columnas, incluida «Herraje».
5. **Excel despiece** → usa el exportador Ruby (`ExcelExporter`).

**Esperado:**
- Diálogo nativo de guardado (`UI.savepanel`).
- Notificación «Archivo exportado: …».
- CSV con separador `;`, acentos correctos y 20 columnas en planchas.

### Paso 8 — Puertas corredizas (corte especial)

1. Crear un módulo con **Puertas Corredizas (2 hojas con riel doble)**.
2. Extraer despiece y calcular planchas.
3. Abrir la hoja de corte.

**Esperado:** las piezas con `Tipo_Herraje = puerta_corrediza` muestran
«Herraje: Puerta corrediza (riel doble)» y los dos rieles dibujados en el plano.

---

## 5. Verificación rápida sin SketchUp

Los motores y exportadores pueden validarse en consola:

```bash
node pruebas/vista_smoke.js
node pruebas/hoja_smoke.js
node pruebas/export_smoke.js
ruby pruebas/export_ruby_smoke.rb
```

Resultado esperado: `VISTA OK`, `HOJA OK`, `EXPORT OK` y
`Paridad Ruby/JS: identica byte a byte`.

---

## 6. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| No aparece el menú | Extensión no cargada | Revisar consola Ruby; reinstalar `.rbz` |
| Diálogo en blanco | Ruta de `index.html` incorrecta | Verificar `jpq_melamina_pro/web/index.html` |
| Cambios no visibles | Caché de CEF | Subir `?v=` en `index.html` y reiniciar |
| «No hay motor de optimización» | Faltan scripts de corte | Verificar los 7 `<script>` de `js/corte/` |
| Exportación no abre diálogo | `UI.savepanel` cancelado | Repetir y elegir ruta |
| Hoja no imprime | CEF sin diálogo de impresión | Se abre en el visor del sistema; imprimir desde ahí |
| Piezas «fuera de plancha» | Medida mayor que la plancha útil | Usar formato personalizado o dividir la pieza |

---

## 7. Limitaciones conocidas

- `FORMATOS_MDF_POR_MARCA` está vacío: MDF usa 2440×1220 hasta que se registren
  medidas verificadas por proveedor; usar «Personalizado» si difieren.
- La veta se configura de forma global (estricta/libre); la veta individual de
  cada pieza se respeta en modo estricta, sin edición pieza a pieza.
- El Excel del despiece requiere SketchUp; fuera de él se exporta CSV.
- La hoja de corte se abre en el visor del sistema porque el motor CEF de
  `HtmlDialog` no siempre expone el diálogo de impresión.
