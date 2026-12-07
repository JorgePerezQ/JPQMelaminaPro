/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_guiado.js
 * Descripción: Modo Guiado (Propuesta B): asistente paso a paso para usuarios
 *              nuevos o para cotizar rápido. Presenta una sola decisión por
 *              pantalla (tipo → tamaño → material → módulos → listo) mientras el
 *              viewport 3D real permanece visible y se actualiza en vivo.
 *
 *              Comparte el mismo motor visual y las mismas acciones que el dock
 *              y el inspector (NS.Acciones / NS.Controles): no duplica lógica.
 *
 *              Capa ADITIVA: no modifica ni oculta funcionalidades existentes.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  var contenedor = null;
  var paso = 1;
  var firmaEstructura = '';

  /** Definición de los pasos del asistente. */
  var PASOS = [
    { id: 1, titulo: '¿Qué vas a construir?', ayuda: 'Elige una base del catálogo; todo se ajusta después.' },
    { id: 2, titulo: 'Tamaño', ayuda: 'Arrastra los deslizadores o usa una medida rápida.' },
    { id: 3, titulo: 'Material', ayuda: 'Toca una muestra del catálogo real.' },
    { id: 4, titulo: 'Módulos', ayuda: 'Define cuántos son y de qué tipo.' },
    { id: 5, titulo: 'Todo listo', ayuda: 'Revisa el resumen y genera el despiece.' }
  ];

  /** Anchos rápidos offer como atajos (mm). */
  var ANCHOS_RAPIDOS = [600, 900, 1200, 1800, 2400];

  /* ============================================================================
   * CONSTRUCCIÓN
   * ========================================================================== */

  /**
   * Inyecta la tarjeta del asistente como hijo de <body>.
   */
  function construir() {
    if (NS.$('uilGuiado')) return;

    contenedor = NS.crear('section', 'uil-guiado');
    contenedor.id = 'uilGuiado';
    contenedor.setAttribute('aria-label', 'Asistente guiado');
    document.body.appendChild(contenedor);

    NS.registrar('paso-anterior', { click: function () { irPaso(paso - 1); } });
    NS.registrar('paso-siguiente', { click: function () { irPaso(paso + 1); } });
    NS.registrar('paso-ir', { click: function (c) { irPaso(NS.num(c.arg, 1)); } });
    NS.registrar('quick-ancho', { click: function (c) { NS.Acciones.dimension('w', NS.num(c.arg, 0)); } });
  }

  /* ============================================================================
   * CONTENIDO DE CADA PASO
   * ========================================================================== */

  /**
   * Paso 1: selección de mueble prediseñado del catálogo real.
   * @returns {string} Marcado HTML.
   */
  function pasoTipo() {
    var s = NS.estado() || {};
    var catalogo = NS.catalogoPerfiles().slice(0, 9);

    var tiles = catalogo.map(function (p) {
      var activo = (s.mueblePresetActivoId === p.id);
      var w = p.ancho_sugerido || 0, h = p.alto_sugerido || 0, d = p.prof_baja || p.prof_alta || 0;
      return '<button type="button" class="uil-tile uil-tile-lg' + (activo ? ' on' : '') + '" data-uil-accion="preset" ' +
        'data-uil-arg="' + NS.esc(p.id) + '" title="' + NS.esc(p.nombre) + '">' +
        '<span class="uil-tile-ico">' + NS.esc(p.icono || '🪵') + '</span>' +
        '<span class="uil-tile-txt">' + NS.esc(p.nombre) + '</span>' +
        '<span class="uil-tile-dim">' + w + ' × ' + h + ' × ' + d + '</span>' +
        '</button>';
    }).join('');

    return '<div class="uil-grid-3">' + (tiles || '<span class="uil-empty">Catálogo en carga…</span>') + '</div>';
  }

  /**
   * Paso 2: cotas generales, medidas rápidas y zócalo.
   * @returns {string} Marcado HTML.
   */
  function pasoTamano() {
    var s = NS.estado() || {};
    var K = NS.Controles;

    var rapidos = ANCHOS_RAPIDOS.map(function (v) {
      return '<button type="button" class="uil-chip-btn' + (s.anchoTotal === v ? ' on' : '') + '" data-uil-accion="quick-ancho" ' +
        'data-uil-arg="' + v + '" title="Ancho ' + v + ' mm">' + v + '</button>';
    }).join('');

    return K.campoDimension('w', 'Ancho', 'icon-regla') +
      K.campoDimension('h', 'Alto', 'icon-diseno') +
      K.campoDimension('d', 'Profundidad', 'icon-layers') +
      '<div class="uil-row uil-mt uil-chips">' + rapidos + '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Zócalo</span>' +
      K.interruptor('zocalo-toggle', !!s.tieneZocalo, 'Activar zócalo perimétrico') +
      '<span class="uil-val" data-uil-val="zocalo">' + NS.mm(s.altoZocalo) + '</span>' +
      '</div>';
  }

  /**
   * Paso 3: material exterior, esquema de color e interior.
   * @returns {string} Marcado HTML.
   */
  function pasoMaterial() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var catalogo = NS.catalogoMateriales();

    var exteriores = catalogo.slice(0, C.MAX_MUESTRAS_MATERIAL).map(function (m) {
      return K.muestraMaterial(m, s.materialFrentes === m.nombre, 'material');
    }).join('');

    var interiores = catalogo.slice(0, 8).map(function (m) {
      return K.muestraMaterial(m, s.materialEstructura === m.nombre, 'material-interior');
    }).join('');

    return K.etiqueta('Frontis / exterior', 'icon-palette') +
      '<div class="uil-grid-4 uil-mt">' + exteriores + '</div>' +
      '<div class="uil-row uil-mt">' +
      K.segmentado('esquema', [{ v: 'unicolor', t: 'Unicolor' }, { v: 'bicolor', t: 'Bicolor' }], s.esquemaColor) +
      '</div>' +
      '<div class="uil-mt">' + K.etiqueta('Interior', 'icon-layers') + '</div>' +
      '<div class="uil-grid-4 uil-mt">' + interiores + '</div>';
  }

  /**
   * Paso 4: cantidad, tipo de módulos y luz entre frentes.
   * @returns {string} Marcado HTML.
   */
  function pasoModulos() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var modulos = s.modulos || [];

    var chips = modulos.map(function (m, i) {
      var emoji = m.tipo_interior === 'cajonera' ? '🗄️'
        : (m.tipo_interior === 'puertas' ? '🚪' : (m.tipo_interior === 'repisas' ? '📚' : '📦'));
      return '<button type="button" class="uil-chip-btn" data-uil-accion="mod-tipo" data-uil-arg="' + i + '" ' +
        'title="Módulo ' + (i + 1) + ' · ' + NS.esc(m.tipo_interior || 'carcasa') + ' — toca para cambiar">' +
        '<span>' + emoji + '</span><span>' + (i + 1) + '</span></button>';
    }).join('');

    return '<div class="uil-row">' +
      '<span class="uil-lbl-inline">Cantidad de módulos</span>' +
      K.contador('mod-cant', modulos.length, 'nmod', 'Agregar módulo', 'Quitar módulo') +
      '</div>' +
      '<div class="uil-row uil-mt uil-chips">' + (chips || '<span class="uil-empty">Agrega al menos un módulo</span>') + '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Luz entre frentes</span>' +
      '<span class="uil-val" data-uil-val="luz">' + NS.num(s.luzFrentes, 3) + ' mm</span>' +
      '</div>' +
      '<input type="range" class="uil-range" data-uil-accion="luz" min="0.5" max="10" step="0.5" value="' + NS.num(s.luzFrentes, 3) + '">' +
      '<div class="uil-row uil-mt">' + K.boton('mod-igualar', 'Distribuir equitativo', 'icon-regla') + '</div>';
  }

  /**
   * Paso 5: resumen y acciones finales.
   * @returns {string} Marcado HTML.
   */
  function pasoListo() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var piezas = (s.despieceActual || []).length;

    return '<div class="uil-row uil-chips">' +
      '<span class="uil-chip">' + NS.icono('icon-regla', 'uil-ic-sm') + '<span>' + s.anchoTotal + ' × ' + s.altoTotal + ' × ' + s.profTotal + ' mm</span></span>' +
      '<span class="uil-chip">' + NS.icono('icon-palette', 'uil-ic-sm') + '<span>' + NS.esc(s.materialFrentes) + '</span></span>' +
      '<span class="uil-chip">' + NS.icono('icon-cubo', 'uil-ic-sm') + '<span>' + (s.modulos || []).length + ' módulos</span></span>' +
      (s.tieneZocalo ? '<span class="uil-chip">' + NS.icono('icon-stack', 'uil-ic-sm') + '<span>Zócalo ' + s.altoZocalo + ' mm</span></span>' : '') +
      '<span class="uil-chip">' + NS.icono('icon-table', 'uil-ic-sm') + '<span>' + piezas + ' piezas</span></span>' +
      '</div>' +
      '<div class="uil-grid-2 uil-mt">' +
      K.boton('cut-despiece', 'Ver despiece', 'icon-table', null, 'uil-btn-lg') +
      K.boton('cut-construir', 'Construir 3D', 'icon-build', null, 'uil-btn-lg') +
      K.boton('cut-actualizar', 'Actualizar despiece', 'icon-refresh', null, 'uil-btn-lg') +
      K.boton('ver-lienzo', 'Pasar a Modo Lienzo', 'icon-cubo', null, 'uil-btn-lg') +
      '</div>';
  }

  /** Mapa paso → generador. */
  var GENERADORES = {};
  GENERADORES[1] = pasoTipo;
  GENERADORES[2] = pasoTamano;
  GENERADORES[3] = pasoMaterial;
  GENERADORES[4] = pasoModulos;
  GENERADORES[5] = pasoListo;

  /* ============================================================================
   * RENDERIZADO Y SINCRONIZACIÓN
   * ========================================================================== */

  /**
   * Cambia el paso activo del asistente.
   * @param {number} n - Número de paso destino.
   */
  function irPaso(n) {
    paso = Math.max(1, Math.min(PASOS.length, n));
    firmaEstructura = '';
    render();
  }

  /**
   * Calcula la firma estructural del asistente.
   * @returns {string} Firma.
   */
  function firma() {
    var s = NS.estado();
    if (!s) return 'sin-estado';

    var modulos = (s.modulos || []).map(function (m) {
      return [m.tipo_interior, m.cant_repisas, m.cant_cajones].join(',');
    }).join('|');

    return [
      paso, s.estadoVisualizador, s.esquemaColor, s.materialFrentes, s.materialEstructura,
      s.tieneZocalo, (s.modulos || []).length, NS.catalogoPerfiles().length,
      NS.catalogoMateriales().length, (s.despieceActual || []).length,
      s.mueblePresetActivoId || '', modulos
    ].join('#');
  }

  /**
   * Renderiza la tarjeta del asistente.
   */
  function render() {
    if (!contenedor) return;
    var def = PASOS[paso - 1];

    var dots = PASOS.map(function (p) {
      var clase = p.id === paso ? 'on' : (p.id < paso ? 'done' : '');
      return '<button type="button" class="uil-dot ' + clase + '" data-uil-accion="paso-ir" data-uil-arg="' + p.id + '" ' +
        'title="' + NS.esc(p.titulo) + '"></button>';
    }).join('');

    contenedor.innerHTML =
      '<div class="uil-guiado-card">' +
      '<div class="uil-guiado-head">' +
      '<div class="uil-dots">' + dots + '</div>' +
      '<span class="uil-kbd">' + paso + ' / ' + PASOS.length + '</span>' +
      '</div>' +
      '<div class="uil-guiado-body">' +
      '<h3 class="uil-guiado-q">' + NS.esc(def.titulo) + '</h3>' +
      '<p class="uil-guiado-sub">' + NS.esc(def.ayuda) + '</p>' +
      (GENERADORES[paso] ? GENERADORES[paso]() : '') +
      '</div>' +
      '<div class="uil-guiado-foot">' +
      '<button type="button" class="uil-btn" data-uil-accion="paso-anterior"' + (paso === 1 ? ' disabled' : '') + '>Atrás</button>' +
      '<span class="uil-sp"></span>' +
      '<button type="button" class="uil-btn uil-btn-primary" data-uil-accion="paso-siguiente"' +
      (paso === PASOS.length ? ' disabled' : '') + '>Siguiente</button>' +
      '</div>' +
      '</div>';
  }

  /**
   * Actualiza los valores mostrados sin reconstruir el DOM.
   */
  function actualizarValores() {
    if (!contenedor) return;
    var s = NS.estado();
    if (!s) return;

    var mapa = {
      w: NS.mm(s.anchoTotal),
      h: NS.mm(s.altoTotal),
      d: NS.mm(s.profTotal),
      zocalo: NS.mm(s.altoZocalo),
      luz: NS.num(s.luzFrentes, 3) + ' mm',
      nmod: String((s.modulos || []).length)
    };

    Array.prototype.forEach.call(contenedor.querySelectorAll('[data-uil-val]'), function (el) {
      var k = el.getAttribute('data-uil-val');
      if (mapa[k] !== undefined) el.textContent = mapa[k];
    });

    Array.prototype.forEach.call(contenedor.querySelectorAll('input[data-uil-accion="dim"]'), function (r) {
      var dim = r.getAttribute('data-uil-arg');
      var v = dim === 'w' ? s.anchoTotal : (dim === 'h' ? s.altoTotal : s.profTotal);
      if (document.activeElement !== r) r.value = NS.num(v, r.min);
    });
  }

  /**
   * Sincroniza el asistente con el estado real.
   */
  function sincronizar() {
    if (!contenedor) return;
    var f = firma();
    if (f !== firmaEstructura) {
      firmaEstructura = f;
      render();
    } else {
      actualizarValores();
    }
  }

  /* ============================================================================
   * API DEL MÓDULO
   * ========================================================================== */
  NS.Guiado = {

    /**
     * Inicializa el Modo Guiado.
     */
    init: function () {
      construir();
      NS.suscribir(sincronizar);
      render();
    },

    /**
     * Va a un paso específico del asistente.
     * @param {number} n - Número de paso.
     */
    irPaso: irPaso,

    /**
     * Devuelve el paso activo.
     * @returns {number} Número de paso.
     */
    getPaso: function () {
      return paso;
    }
  };
})();
