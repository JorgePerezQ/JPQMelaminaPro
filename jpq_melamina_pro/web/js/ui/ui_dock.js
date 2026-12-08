/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_dock.js
 * Descripción: Dock flotante de iconos y paneles contextuales del Modo Lienzo
 *              (Propuesta A). Cada icono abre un panel corto con únicamente los
 *              controles necesarios para esa tarea, evitando la saturación visual
 *              del panel clásico.
 *
 *              Los paneles se construyen con NS.Controles y ejecutan acciones
 *              declarativas (data-uil-accion) despachadas por NS.Eventos, que a su
 *              vez delegan en los handlers reales de app.js. Los valores se
 *              escriben también en los campos clásicos para que el Modo Clásico
 *              permanezca siempre sincronizado.
 *
 *              No hay datos ficticios: plantillas y materiales provienen de los
 *              catálogos reales (perfiles_config.json y catálogo de texturas).
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  var dock = null;
  var pop = null;
  var panelActivo = null;
  var firmaEstructura = '';
  var filtroPlantillas = '';

  /** Definición declarativa de los botones del dock. */
  var DEFINICION_DOCK = [
    { panel: C.PANEL_DIMS, icono: 'icon-regla', ayuda: 'Dimensiones generales' },
    { panel: C.PANEL_TPL, icono: 'icon-stack', ayuda: 'Muebles prediseñados' },
    { panel: C.PANEL_MAT, icono: 'icon-palette', ayuda: 'Melamina y materiales' },
    { panel: C.PANEL_MOD, icono: 'icon-cubo', ayuda: 'Módulos del mueble' },
    { panel: C.PANEL_INT, icono: 'icon-layers', ayuda: 'Interior del módulo' },
    { panel: C.PANEL_CUT, icono: 'icon-table', ayuda: 'Despiece y construcción 3D' }
  ];

  /** Títulos cortos de cada panel. */
  var TITULOS = {};
  TITULOS[C.PANEL_DIMS] = 'Dimensiones';
  TITULOS[C.PANEL_TPL] = 'Plantillas';
  TITULOS[C.PANEL_MAT] = 'Material';
  TITULOS[C.PANEL_MOD] = 'Módulos';
  TITULOS[C.PANEL_INT] = 'Interior';
  TITULOS[C.PANEL_CUT] = 'Despiece';

  /* ============================================================================
   * CONSTRUCCIÓN DEL DOCK Y DEL PANEL
   * ========================================================================== */

  /**
   * Inyecta el dock y el contenedor de panel como hijos de <body>.
   * No se modifica el marcado original de index.html.
   */
  function construir() {
    if (NS.$('uilDock')) return;

    dock = NS.crear('nav', 'uil-dock');
    dock.id = 'uilDock';
    dock.setAttribute('aria-label', 'Herramientas del mueble');
    dock.innerHTML = DEFINICION_DOCK.map(function (d) {
      return '<button type="button" class="uil-dock-btn" data-uil-panel="' + d.panel + '" title="' + NS.esc(d.ayuda) + '">' +
        NS.icono(d.icono) + '</button>';
    }).join('');
    document.body.appendChild(dock);

    pop = NS.crear('div', 'uil-pop');
    pop.id = 'uilPop';
    pop.setAttribute('role', 'dialog');
    document.body.appendChild(pop);

    dock.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-uil-panel]') : null;
      if (b) Dock.abrir(b.getAttribute('data-uil-panel'));
    });
  }

  /**
   * Registra las acciones propias del dock en el despachador global.
   */
  function registrarAcciones() {
    NS.registrar('cerrar-pop', { click: function () { Dock.cerrar(); } });

    NS.registrar('filtro-tpl', {
      input: function (c) {
        filtroPlantillas = String(c.valor || '');
        firmaEstructura = '';
        renderPop();
        var campo = pop.querySelector('[data-uil-accion="filtro-tpl"]');
        if (campo) {
          campo.focus();
          if (typeof campo.setSelectionRange === 'function') {
            campo.setSelectionRange(campo.value.length, campo.value.length);
          }
        }
      }
    });
  }

  /* ============================================================================
   * PANELES
   * ========================================================================== */

  /**
   * Panel de dimensiones generales, espesor, resistencia y zócalo.
   * @returns {string} Marcado HTML.
   */
  function panelDimensiones() {
    var s = NS.estado() || {};
    var K = NS.Controles;

    var espesores = NS.espesoresDisponibles().map(function (v) { return { v: v, t: v }; });

    return K.campoDimension('w', 'Ancho', 'icon-regla') +
      K.campoDimension('h', 'Alto', 'icon-diseno') +
      K.campoDimension('d', 'Profundidad', 'icon-layers') +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Espesor</span>' +
      K.segmentado('espesor', espesores, s.espesorMelamina) +
      '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Tablero</span>' +
      K.segmentado('resistencia', [{ v: 'Normal', t: 'Estándar' }, { v: 'RH', t: 'RH' }], s.resistencia) +
      '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Zócalo</span>' +
      K.interruptor('zocalo-toggle', !!s.tieneZocalo, 'Activar zócalo perimétrico') +
      '<span class="uil-val" data-uil-val="zocalo">' + NS.mm(s.altoZocalo) + '</span>' +
      '</div>' +
      '<input type="range" class="uil-range" data-uil-accion="zocalo-alto" min="10" max="300" step="5" ' +
      'value="' + NS.num(s.altoZocalo, 100) + '" title="Altura del zócalo">' +
      '<div class="uil-row">' +
      '<input type="range" class="uil-range" data-uil-accion="zocalo-retrans" min="0" max="120" step="5" ' +
      'value="' + NS.num(s.retransZocalo, 35) + '" title="Retranqueo frontal del zócalo">' +
      '<span class="uil-val" data-uil-val="retrans">' + NS.mm(s.retransZocalo) + '</span>' +
      '</div>';
  }

  /**
   * Panel de muebles prediseñados (catálogo real de perfiles JSON).
   * @returns {string} Marcado HTML.
   */
  function panelPlantillas() {
    var catalogo = NS.catalogoPerfiles();
    var s = NS.estado() || {};
    var filtro = filtroPlantillas.trim().toLowerCase();

    var lista = catalogo.filter(function (p) {
      if (!filtro) return true;
      return String(p.nombre || '').toLowerCase().indexOf(filtro) >= 0 ||
        String(p.ambiente || '').toLowerCase().indexOf(filtro) >= 0;
    }).slice(0, C.MAX_PLANTILLAS_DOCK);

    var tiles = lista.map(function (p) {
      var activo = (s.mueblePresetActivoId === p.id);
      var w = p.ancho_sugerido || 0, h = p.alto_sugerido || 0, d = p.prof_baja || p.prof_alta || 0;
      return '<button type="button" class="uil-tile' + (activo ? ' on' : '') + '" data-uil-accion="preset" ' +
        'data-uil-arg="' + NS.esc(p.id) + '" title="' + NS.esc(p.nombre) + ' — ' + w + ' × ' + h + ' × ' + d + ' mm">' +
        '<span class="uil-tile-ico">' + NS.esc(p.icono || '🪵') + '</span>' +
        '<span class="uil-tile-txt">' + NS.esc(p.nombre) + '</span>' +
        '<span class="uil-tile-dim">' + w + '×' + h + '×' + d + '</span>' +
        '</button>';
    }).join('');

    return '<div class="uil-row">' +
      '<input type="text" class="uil-input" data-uil-accion="filtro-tpl" placeholder="Buscar mueble…" value="' + NS.esc(filtroPlantillas) + '">' +
      '</div>' +
      '<div class="uil-grid-3 uil-mt">' + (tiles || '<span class="uil-empty">Sin resultados</span>') + '</div>' +
      '<div class="uil-row uil-mt">' + NS.Controles.boton('ver-clasico', 'Catálogo completo', 'icon-stack') + '</div>';
  }

  /**
   * Panel de melamina y materiales (catálogo real de texturas).
   * @returns {string} Marcado HTML.
   */
  function panelMaterial() {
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
      '<div class="uil-grid-4 uil-mt">' + interiores + '</div>' +
      '<div class="uil-row uil-mt">' + K.boton('ver-clasico', 'Catálogo completo de texturas', 'icon-palette') + '</div>';
  }

  /**
   * Panel de cantidad, tipo y holgura de módulos.
   * @returns {string} Marcado HTML.
   */
  function panelModulos() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var modulos = s.modulos || [];

    var chips = modulos.map(function (m, i) {
      var activo = (s.modoSeleccion === 'modulo' && s.moduloActivoIndex === i);
      var emoji = m.tipo_interior === 'cajonera' ? '🗄️'
        : (m.tipo_interior === 'puertas' ? '🚪' : (m.tipo_interior === 'repisas' ? '📚' : '📦'));

      return '<button type="button" class="uil-chip-btn' + (activo ? ' on' : '') + '" data-uil-accion="mod-tipo" ' +
        'data-uil-arg="' + i + '" title="Módulo ' + (i + 1) + ' · ' + NS.esc(m.tipo_interior || 'carcasa') + ' — toca para cambiar">' +
        '<span>' + emoji + '</span><span>' + (i + 1) + '</span></button>';
    }).join('');

    return '<div class="uil-row">' +
      '<span class="uil-lbl-inline">Cantidad</span>' +
      K.contador('mod-cant', modulos.length, 'nmod', 'Agregar módulo', 'Quitar módulo') +
      '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Tipo de cada módulo</span></div>' +
      '<div class="uil-row uil-chips">' + (chips || '<span class="uil-empty">Agrega módulos para configurarlos</span>') + '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Luz entre frentes</span>' +
      '<span class="uil-val" data-uil-val="luz">' + NS.num(s.luzFrentes, 3) + ' mm</span>' +
      '</div>' +
      '<input type="range" class="uil-range" data-uil-accion="luz" min="0.5" max="10" step="0.5" value="' + NS.num(s.luzFrentes, 3) + '">' +
      '<div class="uil-row uil-mt">' + K.boton('mod-igualar', 'Distribuir equitativo', 'icon-regla') + '</div>';
  }

  /**
   * Panel de equipamiento interior del módulo activo.
   * @returns {string} Marcado HTML.
   */
  function panelInterior() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var modulos = s.modulos || [];

    if (!modulos.length) {
      return '<div class="uil-empty">Aún no hay módulos configurados.</div>' +
        '<div class="uil-row uil-mt">' + K.boton('mod-cant', 'Agregar módulo', 'icon-cubo', 1) + '</div>';
    }

    var idx = (s.modoSeleccion === 'modulo') ? s.moduloActivoIndex : 0;
    var m = modulos[idx] || modulos[0];

    var selector = modulos.map(function (mod, i) {
      return '<button type="button" class="uil-chip-btn' + (i === idx ? ' on' : '') + '" data-uil-accion="mod-sel" ' +
        'data-uil-arg="' + i + '" title="' + NS.esc(mod.nombre || ('Módulo ' + (i + 1))) + '">' + (i + 1) + '</button>';
    }).join('');

    var tipos = C.TIPOS_INTERIOR.map(function (t) {
      return {
        v: t,
        t: t === 'carcasa' ? 'Vano' : (t === 'puertas' ? 'Puertas' : (t === 'repisas' ? 'Repisas' : 'Cajones'))
      };
    });

    return '<div class="uil-row uil-chips">' + selector + '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Equipamiento</span></div>' +
      '<div class="uil-row">' + K.segmentado('int-tipo', tipos, m.tipo_interior) + '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Repisas</span>' + K.contador('int-repisas', m.cant_repisas || 0, 'repisas', 'Agregar repisa', 'Quitar repisa') +
      '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Cajones</span>' + K.contador('int-cajones', m.cant_cajones || 0, 'cajones', 'Agregar cajón', 'Quitar cajón') +
      '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-lbl-inline">Puertas</span>' + K.interruptor('int-puertas', !!m.tiene_puertas, 'Activar puertas del módulo') +
      '</div>' +
      '<div class="uil-row uil-mt">' + K.boton('ver-clasico', 'Configuración avanzada', 'icon-diseno') + '</div>';
  }

  /**
   * Panel de despiece, tapacantos y construcción en SketchUp.
   * @returns {string} Marcado HTML.
   */
  function panelDespiece() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var piezas = (s.despieceActual || []).length;
    var planchas = (s.corteOptimizado && s.corteOptimizado.total_planchas) || 0;

    return '<div class="uil-grid-2">' +
      K.boton('cut-despiece', 'Ver despiece', 'icon-table', null, 'uil-btn-lg') +
      K.boton('cut-actualizar', 'Actualizar', 'icon-refresh', null, 'uil-btn-lg') +
      K.boton('cut-construir', 'Construir 3D', 'icon-build', null, 'uil-btn-lg') +
      K.boton('cut-cargar', 'Cargar SKP', 'icon-cubo', null, 'uil-btn-lg') +
      '</div>' +
      '<div class="uil-grid-2 uil-mt">' +
      K.boton('cut-planchas', 'Ver planchas', 'icon-layers', null, 'uil-btn-lg') +
      K.boton('cut-optimizar', 'Optimizar cortes', 'icon-stack', null, 'uil-btn-lg') +
      '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Tapacantos</span></div>' +
      '<div class="uil-row">' +
      K.segmentado('tapacanto', [
        { v: 'estandar', t: 'Estándar' },
        { v: 'economico', t: 'Económico' },
        { v: 'premium', t: 'Premium' }
      ], s.modoTapacanto) +
      '</div>' +
      '<div class="uil-row uil-mt">' +
      '<span class="uil-chip">' + NS.icono('icon-info', 'uil-ic-sm') + '<span>' + piezas + ' piezas en la lista</span></span>' +
      (planchas > 0 ? '<span class="uil-chip">' + planchas + ' planchas calculadas</span>' : '') +
      '</div>';
  }

  /** Mapa panel → generador de contenido. */
  var GENERADORES = {};
  GENERADORES[C.PANEL_DIMS] = panelDimensiones;
  GENERADORES[C.PANEL_TPL] = panelPlantillas;
  GENERADORES[C.PANEL_MAT] = panelMaterial;
  GENERADORES[C.PANEL_MOD] = panelModulos;
  GENERADORES[C.PANEL_INT] = panelInterior;
  GENERADORES[C.PANEL_CUT] = panelDespiece;

  /* ============================================================================
   * RENDERIZADO Y SINCRONIZACIÓN
   * ========================================================================== */

  /**
   * Calcula la firma estructural del panel abierto (define si hay que reconstruir el DOM).
   * @returns {string} Firma estructural.
   */
  function firmaPanel() {
    var s = NS.estado();
    if (!s) return 'sin-estado';

    var modulos = (s.modulos || []).map(function (m) {
      return [m.tipo_interior, m.cant_repisas, m.cant_cajones, m.tiene_puertas ? 1 : 0].join(',');
    }).join('|');

    return [
      panelActivo, s.estadoVisualizador, s.esquemaColor, s.materialFrentes, s.materialEstructura,
      s.espesorMelamina, s.resistencia, s.modoTapacanto, s.tieneZocalo,
      (s.modulos || []).length, s.modoSeleccion, s.moduloActivoIndex,
      NS.catalogoPerfiles().length, NS.catalogoMateriales().length,
      (s.despieceActual || []).length, modulos, s.mueblePresetActivoId || ''
    ].join('#');
  }

  /**
   * Renderiza el contenido del panel abierto.
   */
  function renderPop() {
    if (!pop || !panelActivo) return;
    var gen = GENERADORES[panelActivo];
    if (!gen) return;

    pop.innerHTML =
      '<div class="uil-pop-head">' +
      '<span class="uil-pop-ttl">' + NS.esc(TITULOS[panelActivo] || '') + '</span>' +
      '<span class="uil-sp"></span>' +
      '<button type="button" class="uil-icon-btn uil-icon-btn-sm" data-uil-accion="cerrar-pop" title="Cerrar panel">' +
      NS.icono('icon-cerrar', 'uil-ic-sm') + '</button>' +
      '</div>' +
      '<div class="uil-pop-body">' + gen() + '</div>';
  }

  /**
   * Actualiza los valores mostrados sin reconstruir el DOM (preserva el arrastre en curso).
   */
  function actualizarValores() {
    if (!pop || !panelActivo) return;
    var s = NS.estado();
    if (!s) return;

    var mapa = {
      w: NS.mm(s.anchoTotal),
      h: NS.mm(s.altoTotal),
      d: NS.mm(s.profTotal),
      zocalo: NS.mm(s.altoZocalo),
      retrans: NS.mm(s.retransZocalo),
      luz: NS.num(s.luzFrentes, 3) + ' mm',
      nmod: String((s.modulos || []).length)
    };

    var m = (s.modulos || [])[s.moduloActivoIndex];
    if (m) {
      mapa.repisas = String(m.cant_repisas || 0);
      mapa.cajones = String(m.cant_cajones || 0);
    }

    Array.prototype.forEach.call(pop.querySelectorAll('[data-uil-val]'), function (el) {
      var k = el.getAttribute('data-uil-val');
      if (mapa[k] !== undefined) el.textContent = mapa[k];
    });

    Array.prototype.forEach.call(pop.querySelectorAll('input[data-uil-accion="dim"]'), function (r) {
      var dim = r.getAttribute('data-uil-arg');
      var v = dim === 'w' ? s.anchoTotal : (dim === 'h' ? s.altoTotal : s.profTotal);
      if (document.activeElement !== r) r.value = NS.num(v, r.min);
    });

    var chkZ = pop.querySelector('input[data-uil-accion="zocalo-toggle"]');
    if (chkZ && document.activeElement !== chkZ) chkZ.checked = !!s.tieneZocalo;

    var chkP = pop.querySelector('input[data-uil-accion="int-puertas"]');
    if (chkP && m && document.activeElement !== chkP) chkP.checked = !!m.tiene_puertas;
  }

  /**
   * Sincroniza el panel abierto con el estado real de la aplicación.
   */
  function sincronizar() {
    if (!pop || !panelActivo) return;
    var f = firmaPanel();
    if (f !== firmaEstructura) {
      firmaEstructura = f;
      renderPop();
    } else {
      actualizarValores();
    }
  }

  /**
   * Marca el botón activo del dock.
   */
  function actualizarDock() {
    if (!dock) return;
    Array.prototype.forEach.call(dock.querySelectorAll('[data-uil-panel]'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-uil-panel') === panelActivo);
    });
  }

  /* ============================================================================
   * API DEL MÓDULO
   * ========================================================================== */
  var Dock = {

    /**
     * Inicializa el dock y sus paneles contextuales.
     */
    init: function () {
      construir();
      registrarAcciones();
      NS.suscribir(sincronizar);
      if (NS.Modos) {
        NS.Modos.onChange(function (modo) {
          if (modo !== C.MODO_LIENZO) Dock.cerrar();
        });
      }
    },

    /**
     * Abre (o alterna) un panel del dock.
     * @param {string} panel - Identificador del panel.
     */
    abrir: function (panel) {
      if (!pop) return;
      if (panelActivo === panel && pop.classList.contains('open')) {
        Dock.cerrar();
        return;
      }
      panelActivo = panel;
      firmaEstructura = '';
      renderPop();
      firmaEstructura = firmaPanel();
      pop.classList.add('open');
      actualizarDock();
    },

    /**
     * Cierra el panel abierto.
     */
    cerrar: function () {
      if (!pop) return;
      panelActivo = null;
      firmaEstructura = '';
      pop.classList.remove('open');
      actualizarDock();
    },

    /**
     * Devuelve el panel abierto actualmente.
     * @returns {string|null} Identificador del panel o null.
     */
    getPanelActivo: function () {
      return panelActivo;
    }
  };

  NS.Dock = Dock;
})();
