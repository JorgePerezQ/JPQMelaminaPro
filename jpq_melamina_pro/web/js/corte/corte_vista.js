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

  /** Opciones del motor recordadas por la vista (vetas configurables). */
  var opciones = { veta: 'estricta' };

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
    var d = datos();
    renderResumen(d || { tableros: [], grupos: [], errores: [], piezas_no_cupieron: [] });
    renderAlertas(d || {});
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
    NS.Optimizador.ejecutar(opciones).then(function (res) {
      marcarCargando(false);
      renderResumen(res);
      renderAlertas(res);
      dibujar(0);
      avisoFuera(res);
    }, function (err) {
      marcarCargando(false);
      notificar('No se pudo optimizar el corte: ' + (err && err.message ? err.message : err), 'error');
    });
  }

  function veta(modo) {
    opciones.veta = (modo === 'libre') ? 'libre' : 'estricta';
    notificar('Veta: ' + (opciones.veta === 'libre' ? 'libre (permite girar)' : 'estricta (respeta la veta)'), 'info');
  }

  function refrescar() {
    var d = datos() || {};
    renderResumen(d);
    renderAlertas(d);
    dibujar(indiceActual());
  }

  NS.Vista = {
    abrir: abrir,
    cerrar: cerrar,
    plancha: plancha,
    optimizarYVer: optimizarYVer,
    veta: veta,
    refrescar: refrescar,
    opciones: function () { return Object.assign({}, opciones); }
  };
})();
