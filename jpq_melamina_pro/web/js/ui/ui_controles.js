/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_controles.js
 * Descripción: Biblioteca de controles compactos reutilizables de la capa de
 *              interfaz moderna (deslizadores de cota, segmentados, contadores,
 *              muestras de material, interruptores y botones de icono).
 *              Todos los controles delegan en NS.Acciones, de modo que cualquier
 *              vista (dock, inspector, modo guiado) comparta el mismo comportamiento.
 *
 *              Capa ADITIVA: no modifica el marcado ni la lógica existente.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  var Controles = {

    /**
     * Genera un campo deslizante para una cota general del mueble.
     * @param {string} dim - 'w' | 'h' | 'd'.
     * @param {string} etiqueta - Etiqueta corta del campo.
     * @param {string} icono - Identificador del símbolo SVG.
     * @returns {string} Marcado HTML.
     */
    campoDimension: function (dim, etiqueta, icono) {
      var s = NS.estado() || {};
      var lim = NS.limitesDimension(dim);
      var valor = dim === 'w' ? s.anchoTotal : (dim === 'h' ? s.altoTotal : s.profTotal);

      return '<div class="uil-field">' +
        '<div class="uil-lbl">' + NS.icono(icono, 'uil-ic-sm') + '<span>' + NS.esc(etiqueta) + '</span></div>' +
        '<div class="uil-row">' +
        '<input type="range" class="uil-range" data-uil-accion="dim" data-uil-arg="' + dim + '" ' +
        'min="' + lim.min + '" max="' + lim.max + '" step="' + C.PASO_COTA_MM + '" value="' + NS.num(valor, lim.min) + '">' +
        '<span class="uil-val" data-uil-val="' + dim + '">' + NS.mm(valor) + '</span>' +
        '</div></div>';
    },

    /**
     * Genera un control segmentado de opciones.
     * @param {string} accion - Acción asociada a cada opción.
     * @param {Array<object>} opciones - Lista de {v, t, icono, titulo}.
     * @param {string|number} activo - ValorCurrently activo.
     * @returns {string} Marcado HTML.
     */
    segmentado: function (accion, opciones, activo) {
      return '<div class="uil-seg">' + opciones.map(function (o) {
        var on = String(o.v) === String(activo);
        return '<button type="button" class="' + (on ? 'on' : '') + '" data-uil-accion="' + accion + '" ' +
          'data-uil-arg="' + NS.esc(o.v) + '"' + (o.titulo ? ' title="' + NS.esc(o.titulo) + '"' : '') + '>' +
          (o.icono ? NS.icono(o.icono, 'uil-ic-sm') : '') +
          (o.t ? '<span>' + NS.esc(o.t) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    },

    /**
     * Genera un contador con botones de incremento y decremento.
     * @param {string} accion - Acción asociada.
     * @param {number|string} valor - Valor actual.
     * @param {string} clave - Clave del valor mostrado (data-uil-val).
     * @param {string} [ayudaMas] - Tooltip del botón de incremento.
     * @param {string} [ayudaMenos] - Tooltip del botón de decremento.
     * @returns {string} Marcado HTML.
     */
    contador: function (accion, valor, clave, ayudaMas, ayudaMenos) {
      return '<div class="uil-stepper">' +
        '<button type="button" class="uil-step-btn" data-uil-accion="' + accion + '" data-uil-arg="-1" title="' + NS.esc(ayudaMenos || 'Quitar') + '">−</button>' +
        '<span class="uil-num" data-uil-val="' + clave + '">' + NS.esc(valor) + '</span>' +
        '<button type="button" class="uil-step-btn" data-uil-accion="' + accion + '" data-uil-arg="1" title="' + NS.esc(ayudaMas || 'Agregar') + '">+</button>' +
        '</div>';
    },

    /**
     * Genera la muestra visual de un material real (textura del catálogo o color).
     * @param {object} mat - Material del catálogo.
     * @param {boolean} activo - Indica si está aplicado actualmente.
     * @param {string} accion - Acción a ejecutar al tocarla.
     * @returns {string} Marcado HTML.
     */
    muestraMaterial: function (mat, activo, accion) {
      var archivo = NS.archivoTextura(mat);
      var estilo = archivo
        ? 'background-image:url(\'textures/' + NS.esc(archivo) + '\');background-size:cover;'
        : 'background:' + NS.esc(mat.color || '#F5F6F8') + ';';

      return '<button type="button" class="uil-swatch' + (activo ? ' on' : '') + '" data-uil-accion="' + accion + '" ' +
        'data-uil-arg="' + NS.esc(mat.nombre) + '" title="' + NS.esc(mat.nombre) + '" style="' + estilo + '"></button>';
    },

    /**
     * Genera un interruptor (switch) accesible.
     * @param {string} accion - Acción asociada.
     * @param {boolean} activo - Estado inicial.
     * @param {string} ayuda - Tooltip del interruptor.
     * @returns {string} Marcado HTML.
     */
    interruptor: function (accion, activo, ayuda) {
      return '<label class="uil-switch" title="' + NS.esc(ayuda || '') + '">' +
        '<input type="checkbox" data-uil-accion="' + accion + '"' + (activo ? ' checked' : '') + '><span></span></label>';
    },

    /**
     * Genera un botón de acción con icono y texto corto.
     * @param {string} accion - Acción asociada.
     * @param {string} texto - Texto del botón.
     * @param {string} [icono] - Identificador del símbolo SVG.
     * @param {string} [arg] - Argumento de la acción.
     * @param {string} [clase] - Clase CSS adicional.
     * @returns {string} Marcado HTML.
     */
    boton: function (accion, texto, icono, arg, clase) {
      return '<button type="button" class="uil-btn' + (clase ? ' ' + clase : '') + '" data-uil-accion="' + accion + '"' +
        (arg !== undefined && arg !== null ? ' data-uil-arg="' + NS.esc(arg) + '"' : '') + '>' +
        (icono ? NS.icono(icono, 'uil-ic-sm') : '') +
        (texto ? '<span>' + NS.esc(texto) + '</span>' : '') + '</button>';
    },

    /**
     * Genera una etiqueta de sección compacta con icono.
     * @param {string} texto - Texto de la etiqueta.
     * @param {string} [icono] - Identificador del símbolo SVG.
     * @returns {string} Marcado HTML.
     */
    etiqueta: function (texto, icono) {
      return '<div class="uil-lbl">' + (icono ? NS.icono(icono, 'uil-ic-sm') : '') + '<span>' + NS.esc(texto) + '</span></div>';
    }
  };

  NS.Controles = Controles;
})();
