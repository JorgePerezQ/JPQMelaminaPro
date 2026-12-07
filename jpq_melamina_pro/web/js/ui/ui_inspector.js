/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_inspector.js
 * Descripción: Inspector contextual del Modo Lienzo (Propuesta C).
 *              Muestra únicamente los controles que corresponden al contexto activo:
 *                - Mueble completo (sin módulo seleccionado).
 *                - Módulo seleccionado (al tocar un módulo en el viewport).
 *                - Pieza específica (al tocar una cara del modelo 3D).
 *              El picking de piezas usa las caras proyectadas que expone el motor
 *              real Preview3D (obtenerCarasRenderizadas), sin modificar su render.
 *
 *              Capa ADITIVA: todas las acciones delegan en NS.Acciones y en los
 *              handlers originales de app.js.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  var panel = null;
  var pieza = null;
  var firmaEstructura = '';
  var aperturas = {};

  /* ============================================================================
   * PICKING DE PIEZAS SOBRE EL VIEWPORT REAL
   * ========================================================================== */

  /**
   * Verifica si un punto 2D cae dentro de un polígono proyectado (ray-casting).
   * @param {number} px - Coordenada X en píxeles CSS del canvas.
   * @param {number} py - Coordenada Y en píxeles CSS del canvas.
   * @param {Array} puntos - Vértices proyectados [{px, py}].
   * @returns {boolean} true si el punto está dentro.
   */
  function puntoEnPoligono(px, py, puntos) {
    if (!puntos || puntos.length < 3) return false;
    var dentro = false;
    for (var i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
      var xi = puntos[i].px, yi = puntos[i].py;
      var xj = puntos[j].px, yj = puntos[j].py;
      var intersecta = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
      if (intersecta) dentro = !dentro;
    }
    return dentro;
  }

  /**
   * Devuelve la cara visible más cercana al punto clicado.
   * @param {number} mx - X relativa al canvas.
   * @param {number} my - Y relativa al canvas.
   * @returns {object|null} Cara encontrada o null.
   */
  function caraEnPunto(mx, my) {
    var motor = NS.motor();
    if (!motor || typeof motor.obtenerCarasRenderizadas !== 'function') return null;

    var caras = motor.obtenerCarasRenderizadas();
    for (var i = caras.length - 1; i >= 0; i--) {
      var cara = caras[i];
      if (cara.estaOculta) continue;
      if (puntoEnPoligono(mx, my, cara.puntos)) return cara;
    }
    return null;
  }

  /**
   * Engancha el clic del canvas para seleccionar piezas y módulos.
   * No interfiere con el modo simulación ni con el modo ocultar piezas.
   */
  function engancharPicking() {
    var canvas = NS.$('preview3DCanvas');
    if (!canvas) return;

    canvas.addEventListener('click', function (e) {
      var motor = NS.motor();
      if (!motor) return;
      if ((motor.getModoSimulacion && motor.getModoSimulacion()) ||
          (motor.getModoOcultarPiezas && motor.getModoOcultarPiezas())) {
        return;
      }

      var rect = canvas.getBoundingClientRect();
      var cara = caraEnPunto(e.clientX - rect.left, e.clientY - rect.top);

      if (!cara) {
        pieza = null;
        NS.emitir();
        return;
      }

      pieza = {
        idPieza: cara.idPieza || null,
        nombrePieza: cara.nombrePieza || 'Pieza',
        moduloIndex: (typeof cara.moduloIndex === 'number') ? cara.moduloIndex : -1,
        esMovil: !!cara.esMovil,
        tipoMovil: cara.tipoMovil || null
      };

      if (pieza.moduloIndex >= 0) {
        NS.Acciones.seleccionarModulo(pieza.moduloIndex);
      }
      NS.emitir();
    });
  }

  /* ============================================================================
   * ACCIONES PROPIAS DEL INSPECTOR
   * ========================================================================== */

  /**
   * Registra las acciones específicas del inspector.
   */
  function registrarAcciones() {
    NS.registrar('pieza-limpiar', {
      click: function () {
        pieza = null;
      }
    });

    NS.registrar('pieza-toggle', {
      click: function () {
        var motor = NS.motor();
        if (!motor || !pieza || !pieza.idPieza || typeof motor.animarAperturaPieza !== 'function') return;
        var abierto = aperturas[pieza.idPieza] ? 1 : 0;
        var meta = abierto ? 0 : 1;
        aperturas[pieza.idPieza] = meta;
        motor.animarAperturaPieza(pieza.idPieza, meta);
      }
    });

    NS.registrar('mod-ancho', { input: function (c) { NS.llamar('onEditarAnchoModulo', [c.valor]); } });
    NS.registrar('mod-alto', { input: function (c) { NS.llamar('onEditarAltoModulo', [c.valor]); } });
    NS.registrar('mod-prof', { input: function (c) { NS.llamar('onEditarProfModulo', [c.valor]); } });
  }

  /* ============================================================================
   * CONSTRUCCIÓN DEL MARCADO
   * ========================================================================== */

  /**
   * Construye el bloque de la pieza seleccionada (si existe).
   * @returns {string} Marcado HTML.
   */
  function bloquePieza() {
    if (!pieza) return '';

    var acciones = '';
    if (pieza.esMovil && pieza.idPieza) {
      var abierto = !!aperturas[pieza.idPieza];
      acciones += '<button type="button" class="uil-btn uil-btn-sm" data-uil-accion="pieza-toggle" title="Abrir o cerrar la pieza">' +
        NS.icono('icon-refresh', 'uil-ic-sm') + '<span>' + (abierto ? 'Cerrar' : 'Abrir') + '</span></button>';
    }

    return '<div class="uil-pieza">' +
      '<span class="uil-chip">' + NS.icono('icon-cubo', 'uil-ic-sm') + '<span>' + NS.esc(pieza.nombrePieza) + '</span></span>' +
      acciones +
      '<button type="button" class="uil-icon-btn uil-icon-btn-sm" data-uil-accion="pieza-limpiar" title="Quitar selección de pieza">' +
      NS.icono('icon-cerrar', 'uil-ic-sm') + '</button>' +
      '</div>';
  }

  /**
   * Construye el bloque de contexto del mueble completo.
   * @returns {string} Marcado HTML.
   */
  function bloqueMueble() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var catalogo = NS.catalogoMateriales().slice(0, 8);

    var muestras = catalogo.map(function (m) {
      return K.muestraMaterial(m, s.materialFrentes === m.nombre, 'material');
    }).join('');

    return '<div class="uil-sec">' +
      K.campoDimension('w', 'Ancho', 'icon-regla') +
      K.campoDimension('h', 'Alto', 'icon-diseno') +
      K.campoDimension('d', 'Profundidad', 'icon-layers') +
      '</div>' +
      '<div class="uil-sec">' +
      '<div class="uil-row"><span class="uil-lbl-inline">Espesor</span>' +
      K.segmentado('espesor', NS.espesoresDisponibles().map(function (v) { return { v: v, t: v }; }), s.espesorMelamina) +
      '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Zócalo</span>' +
      K.interruptor('zocalo-toggle', !!s.tieneZocalo, 'Activar zócalo perimétrico') +
      '<span class="uil-val" data-uil-val="zocalo">' + NS.mm(s.altoZocalo) + '</span></div>' +
      '</div>' +
      '<div class="uil-sec">' + K.etiqueta('Material', 'icon-palette') +
      '<div class="uil-grid-4 uil-mt">' + muestras + '</div></div>' +
      '<div class="uil-sec">' +
      '<div class="uil-row"><span class="uil-lbl-inline">Módulos</span>' +
      K.contador('mod-cant', (s.modulos || []).length, 'nmod', 'Agregar módulo', 'Quitar módulo') +
      '</div></div>';
  }

  /**
   * Construye el bloque de contexto del módulo seleccionado.
   * @returns {string} Marcado HTML.
   */
  function bloqueModulo() {
    var s = NS.estado() || {};
    var K = NS.Controles;
    var modulos = s.modulos || [];
    var idx = s.moduloActivoIndex;
    var m = modulos[idx];

    if (!m) return bloqueMueble();

    var selector = modulos.length > 1 ? '<div class="uil-row uil-chips">' + modulos.map(function (mod, i) {
      return '<button type="button" class="uil-chip-btn' + (i === idx ? ' on' : '') + '" data-uil-accion="mod-sel" ' +
        'data-uil-arg="' + i + '" title="' + NS.esc(mod.nombre || ('Módulo ' + (i + 1))) + '">' + (i + 1) + '</button>';
    }).join('') + '</div>' : '';

    var tipos = C.TIPOS_INTERIOR.map(function (t) {
      return { v: t, t: t === 'carcasa' ? 'Vano' : (t === 'puertas' ? 'Puertas' : (t === 'repisas' ? 'Repisas' : 'Cajones')) };
    });

    return selector +
      '<div class="uil-sec">' +
      campoModulo('mod-ancho', 'Ancho', 'icon-regla', m.ancho, 'modAncho') +
      campoModulo('mod-alto', 'Alto', 'icon-diseno', m.alto, 'modAlto') +
      campoModulo('mod-prof', 'Profundidad', 'icon-layers', m.profundidad, 'modProf') +
      '</div>' +
      '<div class="uil-sec">' +
      '<div class="uil-row"><span class="uil-lbl-inline">Equipamiento</span></div>' +
      '<div class="uil-row uil-mt">' + K.segmentado('int-tipo', tipos, m.tipo_interior) + '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Repisas</span>' +
      K.contador('int-repisas', m.cant_repisas || 0, 'repisas', 'Agregar repisa', 'Quitar repisa') + '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Cajones</span>' +
      K.contador('int-cajones', m.cant_cajones || 0, 'cajones', 'Agregar cajón', 'Quitar cajón') + '</div>' +
      '<div class="uil-row uil-mt"><span class="uil-lbl-inline">Puertas</span>' +
      K.interruptor('int-puertas', !!m.tiene_puertas, 'Activar puertas del módulo') + '</div>' +
      '</div>' +
      '<div class="uil-sec">' +
      K.boton('mod-diseno', 'Volver al mueble completo', 'icon-diseno') +
      K.boton('ver-clasico', 'Configuración avanzada', 'icon-layers') +
      '</div>';
  }

  /**
   * Genera un campo deslizante para una cota del módulo activo.
   * @param {string} accion - Acción declarativa.
   * @param {string} etiqueta - Etiqueta corta.
   * @param {string} icono - Símbolo SVG.
   * @param {number} valor - Valor actual.
   * @param {string} idClasico - ID del campo clásico del que se leen los límites.
   * @returns {string} Marcado HTML.
   */
  function campoModulo(accion, etiqueta, icono, valor, idClasico) {
    var ref = NS.$(idClasico);
    var min = ref ? NS.num(ref.getAttribute('min'), 150) : 150;
    var max = ref ? NS.num(ref.getAttribute('max'), 3000) : 3000;

    return '<div class="uil-field">' +
      '<div class="uil-lbl">' + NS.icono(icono, 'uil-ic-sm') + '<span>' + NS.esc(etiqueta) + '</span></div>' +
      '<div class="uil-row">' +
      '<input type="range" class="uil-range" data-uil-accion="' + accion + '" min="' + min + '" max="' + max + '" ' +
      'step="' + C.PASO_COTA_MM + '" value="' + NS.num(valor, min) + '">' +
      '<span class="uil-val" data-uil-val="' + accion + '">' + NS.mm(valor) + '</span>' +
      '</div></div>';
  }

  /* ============================================================================
   * RENDERIZADO Y SINCRONIZACIÓN
   * ========================================================================== */

  /**
   * Calcula la firma estructural del inspector.
   * @returns {string} Firma.
   */
  function firma() {
    var s = NS.estado();
    if (!s) return 'sin-estado';

    var m = (s.modulos || [])[s.moduloActivoIndex];
    return [
      s.estadoVisualizador, s.modoSeleccion, s.moduloActivoIndex, (s.modulos || []).length,
      s.espesorMelamina, s.materialFrentes, s.tieneZocalo,
      m ? [m.tipo_interior, m.cant_repisas, m.cant_cajones, m.tiene_puertas ? 1 : 0].join(',') : '',
      pieza ? (pieza.idPieza || pieza.nombrePieza) : ''
    ].join('#');
  }

  /**
   * Renderiza el inspector completo.
   */
  function render() {
    if (!panel) return;
    var s = NS.estado() || {};
    var esModulo = (s.modoSeleccion === 'modulo') && (s.modulos || []).length > 0;

    var titulo = esModulo
      ? NS.esc((s.modulos[s.moduloActivoIndex] || {}).nombre || ('Módulo ' + (s.moduloActivoIndex + 1)))
      : 'Mueble completo';

    panel.innerHTML =
      '<div class="uil-insp-head">' +
      NS.icono(esModulo ? 'icon-cubo' : 'icon-diseno') +
      '<span class="uil-insp-ttl">' + titulo + '</span>' +
      '</div>' +
      bloquePieza() +
      '<div class="uil-insp-body">' + (esModulo ? bloqueModulo() : bloqueMueble()) + '</div>';
  }

  /**
   * Actualiza los valores mostrados sin reconstruir el DOM.
   */
  function actualizarValores() {
    if (!panel) return;
    var s = NS.estado();
    if (!s) return;

    var mapa = {
      w: NS.mm(s.anchoTotal),
      h: NS.mm(s.altoTotal),
      d: NS.mm(s.profTotal),
      zocalo: NS.mm(s.altoZocalo),
      nmod: String((s.modulos || []).length)
    };

    var m = (s.modulos || [])[s.moduloActivoIndex];
    if (m) {
      mapa['mod-ancho'] = NS.mm(m.ancho);
      mapa['mod-alto'] = NS.mm(m.alto);
      mapa['mod-prof'] = NS.mm(m.profundidad);
      mapa.repisas = String(m.cant_repisas || 0);
      mapa.cajones = String(m.cant_cajones || 0);
    }

    Array.prototype.forEach.call(panel.querySelectorAll('[data-uil-val]'), function (el) {
      var k = el.getAttribute('data-uil-val');
      if (mapa[k] !== undefined) el.textContent = mapa[k];
    });

    Array.prototype.forEach.call(panel.querySelectorAll('input[data-uil-accion="dim"]'), function (r) {
      var dim = r.getAttribute('data-uil-arg');
      var v = dim === 'w' ? s.anchoTotal : (dim === 'h' ? s.altoTotal : s.profTotal);
      if (document.activeElement !== r) r.value = NS.num(v, r.min);
    });

    if (m) {
      var rangos = { 'mod-ancho': m.ancho, 'mod-alto': m.alto, 'mod-prof': m.profundidad };
      Object.keys(rangos).forEach(function (k) {
        var r = panel.querySelector('input[data-uil-accion="' + k + '"]');
        if (r && document.activeElement !== r) r.value = NS.num(rangos[k], r.min);
      });
    }
  }

  /**
   * Sincroniza el inspector con el estado real.
   */
  function sincronizar() {
    if (!panel) return;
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
  NS.Inspector = {

    /**
     * Inicializa el inspector contextual y el picking de piezas.
     */
    init: function () {
      if (!NS.$('uilInspector')) {
        panel = NS.crear('aside', 'uil-inspector');
        panel.id = 'uilInspector';
        panel.setAttribute('aria-label', 'Inspector contextual');
        document.body.appendChild(panel);
      }
      registrarAcciones();
      engancharPicking();
      NS.suscribir(sincronizar);
      sincronizar();
    },

    /**
     * Devuelve la pieza actualmente seleccionada en el viewport.
     * @returns {object|null} Datos de la pieza o null.
     */
    getPieza: function () {
      return pieza;
    },

    /**
     * Limpia la selección de pieza.
     */
    limpiarPieza: function () {
      pieza = null;
      NS.emitir();
    }
  };
})();
