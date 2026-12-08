/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_eventos.js
 * Descripción: Despachador único de eventos de la capa de interfaz moderna.
 *              Cualquier vista (dock, inspector, modo guiado, paleta de comandos)
 *              declara sus acciones con atributos data-uil-accion y las registra
 *              aquí, de modo que exista un solo listener delegado en el documento.
 *
 *              Capa ADITIVA y AISLADA: solo reacciona ante elementos que declaran
 *              data-uil-accion, por lo que no interfiere con los handlers
 *              originales de app.js ni con los atributos onclick existentes.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  /** Registro de acciones: { nombre: { click, input, change } } */
  var registro = {};

  /**
   * Registra manejadores para una acción declarativa.
   * @param {string} nombre - Nombre de la acción (valor de data-uil-accion).
   * @param {object} mapa - Manejadores por tipo de evento: {click, input, change}.
   */
  NS.registrar = function (nombre, mapa) {
    if (!nombre || !mapa) return;
    registro[nombre] = Object.assign(registro[nombre] || {}, mapa);
  };

  /**
   * Ejecuta el manejador registrado para un elemento y un tipo de evento.
   * @param {HTMLElement} el - Elemento que declara la acción.
   * @param {string} tipo - 'click' | 'input' | 'change'.
   */
  function despachar(el, tipo) {
    var nombre = el.getAttribute('data-uil-accion');
    var entrada = registro[nombre];
    if (!entrada || typeof entrada[tipo] !== 'function') return;

    try {
      entrada[tipo]({
        el: el,
        arg: el.getAttribute('data-uil-arg'),
        arg2: el.getAttribute('data-uil-arg2'),
        valor: el.value,
        checked: el.checked
      });
    } catch (err) {
      if (window.console && console.error) console.error('[JPQ_UI] Error en acción ' + nombre + ':', err);
    }

    NS.emitir();
  }

  /**
   * Inicializa los listeners delegados del documento.
   */
  function init() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-uil-accion]') : null;
      if (el) despachar(el, 'click');
    });

    document.addEventListener('input', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-uil-accion')) despachar(el, 'input');
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-uil-accion')) despachar(el, 'change');
    });
  }

  /* ============================================================================
   * REGISTRO DE ACCIONES BASE (delegan en NS.Acciones)
   * ========================================================================== */
  function registrarAccionesBase() {
    var A = NS.Acciones;
    if (!A) return;

    NS.registrar('dim', { input: function (c) { A.dimension(c.arg, c.valor); } });
    NS.registrar('espesor', { click: function (c) { A.espesor(c.arg); } });
    NS.registrar('resistencia', { click: function (c) { A.resistencia(c.arg); } });
    NS.registrar('zocalo-toggle', { change: function (c) { A.zocalo(c.checked); } });
    NS.registrar('zocalo-alto', { input: function (c) { A.altoZocalo(c.valor); } });
    NS.registrar('zocalo-retrans', { input: function (c) { A.retransZocalo(c.valor); } });
    NS.registrar('luz', { input: function (c) { A.luz(c.valor); } });
    NS.registrar('preset', { click: function (c) { A.preset(c.arg); } });
    NS.registrar('material', { click: function (c) { A.material(c.arg, false); } });
    NS.registrar('material-interior', { click: function (c) { A.material(c.arg, true); } });
    NS.registrar('esquema', { click: function (c) { A.esquema(c.arg); } });
    NS.registrar('mod-cant', { click: function (c) { A.cantidadModulos(c.arg); } });
    NS.registrar('mod-igualar', { click: function () { A.igualarModulos(); } });
    NS.registrar('mod-tipo', { click: function (c) { A.ciclarTipoModulo(NS.num(c.arg, 0)); } });
    NS.registrar('mod-sel', { click: function (c) { A.seleccionarModulo(NS.num(c.arg, 0)); } });
    NS.registrar('mod-diseno', { click: function () { A.seleccionarDiseno(); } });
    NS.registrar('int-tipo', { click: function (c) { A.tipoInterior(c.arg); } });
    NS.registrar('int-repisas', { click: function (c) { A.repisas(NS.num(c.arg, 0)); } });
    NS.registrar('int-cajones', { click: function (c) { A.cajones(NS.num(c.arg, 0)); } });
    NS.registrar('int-puertas', { change: function (c) { A.puertas(c.checked); } });
    NS.registrar('tapacanto', { click: function (c) { A.tapacantos(c.arg); } });
    NS.registrar('cut-despiece', { click: function () { A.verDespiece(); } });
    NS.registrar('cut-planchas', { click: function () { A.verPlanchas(); } });
    NS.registrar('cut-optimizar', { click: function () { A.optimizarCortes(); } });
    NS.registrar('cut-actualizar', { click: function () { A.actualizarDespiece(); } });
    NS.registrar('cut-construir', { click: function () { A.construirSketchup(); } });
    NS.registrar('cut-cargar', { click: function () { A.cargarSketchup(); } });
    NS.registrar('vista', { click: function (c) { A.vista(c.arg); } });
    NS.registrar('render', { click: function (c) { A.render(c.arg); } });
    NS.registrar('cotas', { click: function () { A.alternarCotas(); } });
    NS.registrar('simulacion', { click: function () { A.alternarSimulacion(); } });
    NS.registrar('ocultar-piezas', { click: function () { A.alternarOcultarPiezas(); } });
    NS.registrar('tema', { click: function (c) { A.tema(c.arg); } });
    NS.registrar('reiniciar', { click: function () { A.reiniciar(); } });
    NS.registrar('ver-clasico', {
      click: function () {
        if (NS.Modos) NS.Modos.set(C.MODO_CLASICO, true);
      }
    });
    NS.registrar('ver-lienzo', {
      click: function () {
        if (NS.Modos) NS.Modos.set(C.MODO_LIENZO, true);
      }
    });
    NS.registrar('ver-guiado', {
      click: function () {
        if (NS.Modos) NS.Modos.set(C.MODO_GUIADO, true);
      }
    });
  }

  NS.Eventos = {

    /**
     * Inicializa el despachador y registra las acciones base.
     */
    init: function () {
      registrarAccionesBase();
      init();
    }
  };
})();
