/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_vista.js
 * Descripción: Vista de planchas y hoja de corte (Fase 3 del plan).
 *
 *              Responsabilidades:
 *                - Abrir/cerrar la ventana de planchas.
 *                - Reutilizar SIN MODIFICARES el renderizador existente
 *                  (optimizer_canvas.js) cargándole los tableros reales.
 *                - Navegar entre planchas (anterior/siguiente) y mostrar el
 *                  resumen real: nº de planchas, m² útil/bruta y merma.
 *                - Alertar de las piezas que no caben y de los errores del
 *                  motor, sin inventar datos.
 *                - Lanzar la optimización desde la propia vista.
 *
 *              Módulo ADITIVO (Regla 3.5): no altera ninguna función existente.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});
  var Core = NS.Core;

  /** Identificadores del DOM de la vista. */
  var IDS = {
    modal: 'modalPlanchasCorte',
    canvas: 'optimizerCanvas',
    lblPlancha: 'lblPlanchaActual',
    lblAprov: 'lblAprovechamientoPlancha',
    resumen: 'corteResumen',
    alertas: 'corteAlertas',
    tabla: 'corteTablaPiezas',
    btnPrevio: 'cortePlanchaPrevio',
    btnSiguiente: 'cortePlanchaSiguiente'
  };

  /** Clave del resultado en AppState. */
  var ESTADO_CLAVE = 'corteOptimizado';

  /**
   * Opciones del motor recordadas por la vista.
   * - veta: 'estricta' (respeta la veta de cada pieza) | 'libre' (permite girar).
   * - formatoPorTipo: override manual de plancha {melamina:{largo,ancho}, mdf:{...}}
   *   o null para resolver el formato comercial por marca (corte_formatos.js).
   */
  var opciones = { veta: 'estricta', formatoPorTipo: null };

  /** Formatos comerciales de referencia para el selector manual. */
  var FORMATOS_UI = {
    melamina: { largo: 2750, ancho: 1830 },
    mdf: { largo: 2440, ancho: 1220 }
  };

  /* -------------------------------------------------------------------------- */
  /* Utilidades                                                                 */
  /* -------------------------------------------------------------------------- */

  function el(id) {
    return document.getElementById(id);
  }

  function notificar(mensaje, tipo) {
    var UI = window.JPQ_UI;
    if (UI && typeof UI.notificar === 'function') {
      UI.notificar(mensaje, tipo || 'info');
      return;
    }
    if (typeof window.mostrarNotificacion === 'function') {
      window.mostrarNotificacion(mensaje, tipo || 'info');
    }
  }

  function esc(valor) {
    var UI = window.JPQ_UI;
    if (UI && typeof UI.esc === 'function') return UI.esc(valor);
    return String(valor === undefined || valor === null ? '' : valor)
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"');
  }

  /** Número con hasta dos decimales, sin ceros sobrantes. */
  function fmt(valor) {
    var n = parseFloat(valor);
    if (isNaN(n)) return '0';
    return String(Math.round(n * 100) / 100);
  }

  /* datos() */
  function datos() {
    var s = Core && Core.estado ? Core.estado() : null;
    if (s && s[ESTADO_CLAVE] && s[ESTADO_CLAVE].tableros) return s[ESTADO_CLAVE];
    if (NS.Optimizador && typeof NS.Optimizador.ultimoResultado === 'function') {
      var r = NS.Optimizador.ultimoResultado();
      if (r && r.tableros) return r;
    }
    return null;
  }

  function renderer() {
    if (window.optimizerRenderer) return window.optimizerRenderer;
    if (typeof OptimizerCanvasRenderer !== 'undefined' && el(IDS.canvas)) {
      window.optimizerRenderer = new OptimizerCanvasRenderer(IDS.canvas);
    }
    return window.optimizerRenderer || null;
  }

  function tablerosParaRender(d) {
    return (d.tableros || []).map(function (t, i) {
      var copia = Object.assign({}, t);
      copia.numero = (typeof t.numero_global === 'number') ? t.numero_global : (i + 1);
      copia.piezas = (t.piezas || []).map(function (p) {
        var pc = Object.assign({}, p);
        pc.esPuerta = (p.es_puerta === true || p.esPuerta === true);
        return pc;
      });
      return copia;
    });
  }

  function chip(texto, clase) {
    return '<span class="' + clase + '">' + esc(texto) + '</span>';
  }

  /**
   * Sincroniza los controles de veta y formato con las opciones activas.
   */
  function sincronizarControles() {
    var selVeta = el('selectVetaCorte');
    if (selVeta) selVeta.value = opciones.veta;

    var selFormato = el('selectFormatoCorte');
    var largo = el('inputFormatoLargo');
    var ancho = el('inputFormatoAncho');
    var modo = 'auto';
    if (opciones.formatoPorTipo) {
      var f = opciones.formatoPorTipo.melamina || opciones.formatoPorTipo.mdf;
      if (f && f.largo === FORMATOS_UI.melamina.largo && f.ancho === FORMATOS_UI.melamina.ancho) {
        modo = 'melamina';
      } else if (f && f.largo === FORMATOS_UI.mdf.largo && f.ancho === FORMATOS_UI.mdf.ancho) {
        modo = 'mdf';
      } else {
        modo = 'personalizado';
      }
    }
    if (selFormato) selFormato.value = modo;
    if (largo) {
      largo.style.display = (modo === 'personalizado') ? '' : 'none';
      if (modo === 'personalizado' && opciones.formatoPorTipo) {
        var fp = opciones.formatoPorTipo.melamina || opciones.formatoPorTipo.mdf;
        if (fp) largo.value = fp.largo;
      }
    }
    if (ancho) {
      ancho.style.display = (modo === 'personalizado') ? '' : 'none';
      if (modo === 'personalizado' && opciones.formatoPorTipo) {
        var fa = opciones.formatoPorTipo.melamina || opciones.formatoPorTipo.mdf;
        if (fa) ancho.value = fa.ancho;
      }
    }
  }

  /**
   * Actualiza el badge de resumen de corte del modal de despiece.
   * @param {object} d - Resultado fusionado.
   */
  function actualizarBadge(d) {
    var badge = el('badgeResumenCorte');
    if (!badge) return;
    if (!d || !d.tableros || !d.tableros.length) {
      badge.textContent = 'Sin calcular';
      badge.className = 'badge badge-secondary';
      return;
    }
    var fuera = (d.piezas_no_cupieron || []).length;
    badge.textContent = d.tableros.length + ' plancha(s) · ' +
      fmt(d.m2_util) + ' m² útiles · merma ' + fmt(d.merma_pct) + ' %' +
      (fuera ? ' · ' + fuera + ' fuera' : '');
    badge.className = 'badge ' + (fuera ? 'badge-warning' : 'badge-success');
  }

  function renderResumen(d) {
    var cont = el(IDS.resumen);
    if (!cont) return;
    var tableros = d.tableros || [];
    var fuera = (d.piezas_no_cupieron || []).length;
    var errores = (d.errores || []).length;
    var grupos = (d.grupos || []).length;
    var partes = [];
    partes.push(chip(tableros.length + ' plancha(s)', 'corte-chip'));
    partes.push(chip('Util ' + fmt(d.m2_util) + ' m2', 'corte-chip corte-chip-ok'));
    partes.push(chip('Bruta ' + fmt(d.m2_bruta) + ' m2', 'corte-chip'));
    partes.push(chip('Merma ' + fmt(d.merma_pct) + ' %', 'corte-chip'));
    partes.push(chip(grupos + ' grupo(s)', 'corte-chip'));
    if (fuera) partes.push(chip(fuera + ' fuera de plancha', 'corte-chip corte-chip-alerta'));
    if (errores) partes.push(chip(errores + ' error(es)', 'corte-chip corte-chip-error'));
    partes.push(chip('Motor: ' + (d.motor || 'n/d'), 'corte-chip'));
    cont.innerHTML = '<span class="corte-resumen-titulo">Resumen</span>' + partes.join('');
  }

  function renderAlertas(d) {
    var cont = el(IDS.alertas);
    if (!cont) return;
    var html = [];
    (d.piezas_no_cupieron || []).forEach(function (p) {
      html.push('<div class="corte-alerta"><span class="corte-alerta-msg">' +
        '<strong>' + esc(p.nombre || p.id) + '</strong> - ' +
        Math.round(p.w) + ' x ' + Math.round(p.h) + ' mm - ' +
        esc(p.material || '') + ' ' + fmt(p.espesor) + ' mm: ' +
        esc(p.motivo || 'No cabe en la plancha') + '</span></div>');
    });
    (d.errores || []).forEach(function (e) {
      html.push('<div class="corte-alerta corte-alerta-error"><span class="corte-alerta-msg">' +
        esc(e.mensaje || 'Error de optimizacion') +
        (e.grupo ? ' - ' + esc(e.grupo) : '') + '</span></div>');
    });
    if (!html.length) {
      cont.className = 'corte-alertas corte-oculto';
      cont.innerHTML = '';
      return;
    }
    cont.className = 'corte-alertas';
    cont.innerHTML = html.join('');
  }

  function renderTabla(indice) {
    var tbody = el(IDS.tabla);
    if (!tbody) return;
    var d = datos();
    var tableros = (d && d.tableros) ? d.tableros : [];
    var t = tableros[indice];
    if (!t) {
      tbody.innerHTML = '<tr><td colspan="7" class="corte-vacio">Sin optimizacion calculada.</td></tr>';
      return;
    }
    var numero = (typeof t.numero_global === 'number') ? t.numero_global : (indice + 1);
    var filas = (t.piezas || []).map(function (p) {
      var mec = [];
      if (p.ranura && p.ranura !== 'Ninguna') mec.push('Ranura: ' + p.ranura);
      if (p.mecanizados && p.mecanizados !== '[]') mec.push('Mecanizados');
      if (p.mecanizado_led) mec.push('Luz LED');
      if (p.es_puerta) mec.push('Puerta (cazoletas 35)');
      return '<tr>' +
        '<td>' + esc(p.orden_corte) + '</td>' +
        '<td>' + esc(numero) + '</td>' +
        '<td>' + esc(p.nombre) + '</td>' +
        '<td>' + Math.round(p.w) + ' x ' + Math.round(p.h) + '</td>' +
        '<td>' + esc(p.material) + '</td>' +
        '<td>' + fmt(p.espesor) + '</td>' +
        '<td>' + (mec.join(' - ') || 'Sin mecanizar') + '</td>' +
        '</tr>';
    });
    tbody.innerHTML = filas.join('') || '<tr><td colspan="7" class="corte-vacio">Plancha sin piezas.</td></tr>';
  }

  function indiceActual() {
    var r = renderer();
    return (r && typeof r.tableroActualIndex === 'number') ? r.tableroActualIndex : 0;
  }

  function sincronizarNavegacion() {
    var d = datos();
    var total = (d && d.tableros) ? d.tableros.length : 0;
    var i = indiceActual();
    var prev = el(IDS.btnPrevio);
    var next = el(IDS.btnSiguiente);
    if (prev) prev.disabled = (i <= 0);
    if (next) next.disabled = (i >= total - 1);
    var lbl = el(IDS.lblPlancha);
    if (lbl && total === 0) lbl.textContent = 'Sin planchas calculadas';
  }

  function dibujar(indice) {
    var d = datos();
    if (!d) {
      renderTabla(0);
      sincronizarNavegacion();
      return;
    }
    var tableros = tablerosParaRender(d);
    var r = renderer();
    if (!r || typeof r.cargarTableros !== 'function') {
      renderTabla(indice || 0);
      return;
    }
    r.cargarTableros(tableros);
    var destino = Math.max(0, Math.min(indice || 0, tableros.length - 1));
    for (var i = 0; i < destino; i++) r.cambiarPlancha(1);
    sincronizarNavegacion();
    renderTabla(destino);
  }

  function marcarCargando(activo) {
    var lbl = el(IDS.lblPlancha);
    if (!lbl) return;
    if (activo) {
      lbl.textContent = 'Calculando planchas...';
      return;
    }
    sincronizarNavegacion();
  }

  function abrir() {
    var modal = el(IDS.modal);
    if (!modal) {
      notificar('No se encontro la ventana de planchas.', 'error');
      return;
    }
    modal.style.display = 'flex';
    sincronizarControles();
    var d = datos();
    renderResumen(d || { tableros: [], grupos: [], errores: [], piezas_no_cupieron: [] });
    renderAlertas(d || {});
    actualizarBadge(d);
    dibujar(0);
  }

  function cerrar() {
    var modal = el(IDS.modal);
    if (modal) modal.style.display = 'none';
  }

  function plancha(delta) {
    var r = renderer();
    if (!r || typeof r.cambiarPlancha !== 'function') return;
    r.cambiarPlancha(delta);
    sincronizarNavegacion();
    renderTabla(indiceActual());
  }

  function avisoFuera(res) {
    var fuera = (res && res.piezas_no_cupieron) ? res.piezas_no_cupieron.length : 0;
    if (fuera) notificar(fuera + ' pieza(s) no caben en la plancha.', 'warning');
  }

  /**
   * Garantiza que exista despiece antes de optimizar. Si AppState.despieceActual
   * está vacío, solicita la extracción a SketchUp y espera a que llegue
   * onDespieceExtraido (máx. 10 s). Así «Calcular planchas» funciona con el
   * mueble seleccionado sin obligar a pulsar antes «Actualizar».
   * @returns {Promise<boolean>} true si hay piezas para optimizar.
   */
  function asegurarDespiece() {
    if (Core.piezasActuales().length) return Promise.resolve(true);

    var puedeExtraer = (typeof window.solicitarDespiece === 'function') ||
      (Core.haySketchup && Core.haySketchup('extraerDespiece'));
    if (!puedeExtraer) return Promise.resolve(false);

    return new Promise(function (resolve) {
      var inicio = Date.now();
      var limite = 10000;

      if (typeof window.solicitarDespiece === 'function') {
        window.solicitarDespiece();
      } else {
        Core.invocarSketchup('extraerDespiece', [JSON.stringify({ solo_seleccion: false })]);
      }

      var temporizador = setInterval(function () {
        if (Core.piezasActuales().length) {
          clearInterval(temporizador);
          resolve(true);
          return;
        }
        if (Date.now() - inicio > limite) {
          clearInterval(temporizador);
          resolve(false);
        }
      }, 150);
    });
  }

  function optimizarYVer(nuevas) {
    if (nuevas) opciones = Object.assign({}, opciones, nuevas);
    if (!NS.Optimizador || typeof NS.Optimizador.ejecutar !== 'function') {
      notificar('El optimizador de cortes no esta disponible.', 'error');
      return;
    }
    if (NS.Optimizador._ocupado) {
      notificar('Ya hay una optimizacion en curso.', 'info');
      abrir();
      return;
    }
    var modal = el(IDS.modal);
    if (modal) modal.style.display = 'flex';
    marcarCargando(true);

    asegurarDespiece().then(function (hayPiezas) {
      if (!hayPiezas) {
        marcarCargando(false);
        notificar('No hay despiece extraido. Selecciona el mueble en SketchUp y pulsa Actualizar, o vuelve a intentar Calcular planchas.', 'warning');
        return null;
      }
      return NS.Optimizador.ejecutar(opciones).then(function (res) {
        marcarCargando(false);
        renderResumen(res);
        renderAlertas(res);
        actualizarBadge(res);
        dibujar(0);
        avisoFuera(res);
      }, function (err) {
        marcarCargando(false);
        notificar('No se pudo optimizar el corte: ' + (err && err.message ? err.message : err), 'error');
      });
    });
  }

  /**
   * Cambia el modo de veta global.
   * @param {string} modo - 'estricta' | 'libre'.
   */
  function veta(modo) {
    opciones.veta = (modo === 'libre') ? 'libre' : 'estricta';
    sincronizarControles();
    notificar('Veta: ' + (opciones.veta === 'libre' ? 'libre (permite girar)' : 'estricta (respeta la veta)'), 'info');
  }

  /**
   * Cambia el formato de plancha usado al optimizar.
   * @param {string} modo - 'auto' | 'melamina' | 'mdf' | 'personalizado'.
   */
  function formato(modo) {
    if (modo === 'melamina') {
      opciones.formatoPorTipo = {
        melamina: { largo: FORMATOS_UI.melamina.largo, ancho: FORMATOS_UI.melamina.ancho }
      };
    } else if (modo === 'mdf') {
      opciones.formatoPorTipo = {
        mdf: { largo: FORMATOS_UI.mdf.largo, ancho: FORMATOS_UI.mdf.ancho }
      };
    } else if (modo === 'personalizado') {
      var largo = parseFloat((el('inputFormatoLargo') || {}).value);
      var ancho = parseFloat((el('inputFormatoAncho') || {}).value);
      if (!(largo > 0) || !(ancho > 0)) {
        notificar('Indica largo y ancho de plancha en mm para el formato personalizado.', 'warning');
        sincronizarControles();
        return;
      }
      opciones.formatoPorTipo = {
        melamina: { largo: largo, ancho: ancho },
        mdf: { largo: largo, ancho: ancho }
      };
    } else {
      opciones.formatoPorTipo = null;
    }
    sincronizarControles();
    notificar('Formato de plancha: ' + (modo === 'auto' ? 'automático por marca' : modo), 'info');
  }

  function refrescar() {
    var d = datos() || {};
    renderResumen(d);
    renderAlertas(d);
    actualizarBadge(d);
    dibujar(indiceActual());
  }

  NS.Vista = {
    abrir: abrir,
    cerrar: cerrar,
    plancha: plancha,
    optimizarYVer: optimizarYVer,
    veta: veta,
    formato: formato,
    refrescar: refrescar,
    opciones: function () { return Object.assign({}, opciones); }
  };
})();
