/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_modos.js
 * Descripción: Gestor de modos de interfaz de JPQMelaminaPro.
 *              Permite conmutar en caliente entre:
 *                - MODO LIENZO  (Propuesta A): viewport expandido + dock de iconos.
 *                - MODO GUIADO  (Propuesta B): asistente paso a paso.
 *                - MODO CLÁSICO: panel lateral original, sin ningún cambio.
 *              El modo se persiste en localStorage y se refleja en el atributo
 *              data-ui-modo del elemento <html> (no se usan clases en <body>
 *              porque cambiarTema() reescribe body.className).
 *
 *              Capa ADITIVA: el Modo Clásico conserva íntegro el panel original.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  /** Suscriptores notificados cuando cambia el modo activo. */
  var observers = [];

  /** Definición declarativa de los botones del selector de modo. */
  var DEFINICION_MODOS = [
    { modo: C.MODO_LIENZO, icono: 'icon-cubo', titulo: 'Lienzo', ayuda: 'Modo Lienzo: el mueble a pantalla completa con dock de iconos' },
    { modo: C.MODO_GUIADO, icono: 'icon-stack', titulo: 'Guiado', ayuda: 'Modo Guiado: asistente paso a paso' },
    { modo: C.MODO_CLASICO, icono: 'icon-diseno', titulo: 'Clásico', ayuda: 'Modo Clásico: panel lateral original' }
  ];

  /** Mapa hub de navegación → panel del dock equivalente en modos modernos. */
  var MAPA_HUB_A_PANEL = {
    diseno: C.PANEL_DIMS,
    materiales: C.PANEL_MAT
  };

  /* ============================================================================
   * CONSTRUCCIÓN DEL SELECTOR EN EL HEADER
   * ========================================================================== */

  /**
   * Inyecta el selector de modo dentro de los controles del header existente.
   * No modifica el marcado original: solo inserta un bloque nuevo al inicio.
   */
  function construirSelector() {
    var header = document.querySelector('.header-controls');
    if (!header || NS.$('uilModoSwitch')) return;

    var cont = NS.crear('div', 'uil-modo-switch');
    cont.id = 'uilModoSwitch';
    cont.setAttribute('role', 'group');
    cont.setAttribute('aria-label', 'Modo de interfaz');
    cont.innerHTML = DEFINICION_MODOS.map(function (d) {
      return '<button type="button" class="uil-modo-btn" data-ui-modo="' + d.modo + '" title="' + NS.esc(d.ayuda) + '">' +
        NS.icono(d.icono) + '<span class="uil-modo-txt">' + NS.esc(d.titulo) + '</span></button>';
    }).join('');

    header.insertBefore(cont, header.firstChild);

    cont.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ui-modo]') : null;
      if (b) Modos.set(b.getAttribute('data-ui-modo'), true);
    });
  }

  /**
   * Marca visualmente el botón del modo activo.
   */
  function actualizarSelector() {
    var cont = NS.$('uilModoSwitch');
    if (!cont) return;
    var modo = Modos.get();
    Array.prototype.forEach.call(cont.querySelectorAll('[data-ui-modo]'), function (b) {
      var activo = b.getAttribute('data-ui-modo') === modo;
      b.classList.toggle('on', activo);
      b.setAttribute('aria-pressed', activo ? 'true' : 'false');
    });
  }

  /* ============================================================================
   * INTERCEPCIÓN ADITIVA DE LA BARRA DE HUBS
   * ========================================================================== */

  /**
   * En modos modernos la barra de hubs desplaza el panel clásico (oculto).
   * Se intercepta el clic en fase de captura para abrir el panel equivalente
   * del dock sin alterar el comportamiento del Modo Clásico.
   */
  function interceptarHubNav() {
    var hub = NS.$('hubNavBar');
    if (!hub) return;

    hub.addEventListener('click', function (e) {
      if (!NS.esModoModerno()) return;
      var item = e.target.closest ? e.target.closest('[data-hub]') : null;
      if (!item) return;
      var panel = MAPA_HUB_A_PANEL[item.getAttribute('data-hub')];
      if (!panel) return;

      e.preventDefault();
      e.stopPropagation();

      if (NS.Dock && typeof NS.Dock.abrir === 'function') {
        NS.Dock.abrir(panel);
      }
    }, true);
  }

  /* ============================================================================
   * API DEL MÓDULO
   * ========================================================================== */
  var Modos = {

    /**
     * Inicializa el gestor de modos: inyecta el selector, restaura el modo
     * persistido y engancha la intercepción de hubs.
     */
    init: function () {
      construirSelector();
      interceptarHubNav();

      var guardado = null;
      try {
        guardado = window.localStorage.getItem(C.LS_KEY_MODO);
      } catch (err) {
        guardado = null;
      }

      var modoInicial = (guardado === C.MODO_LIENZO || guardado === C.MODO_GUIADO || guardado === C.MODO_CLASICO)
        ? guardado
        : C.MODO_POR_DEFECTO;

      Modos.set(modoInicial, false);
    },

    /**
     * Activa un modo de interfaz.
     * @param {string} modo - 'lienzo' | 'guiado' | 'clasico'.
     * @param {boolean} [persistir] - Si debe guardarse en localStorage.
     */
    set: function (modo, persistir) {
      if (modo !== C.MODO_LIENZO && modo !== C.MODO_GUIADO && modo !== C.MODO_CLASICO) return;

      NS.setModoInterno(modo);
      document.documentElement.setAttribute('data-ui-modo', modo);

      if (persistir) {
        try {
          window.localStorage.setItem(C.LS_KEY_MODO, modo);
        } catch (err) {
          /* Almacenamiento no disponible: el modo queda solo en sesión. */
        }
      }

      actualizarSelector();

      /* El viewport cambia de tamaño al ocultar/mostrar el panel: reajustar motor. */
      var motor = NS.motor();
      if (motor) {
        if (typeof motor.resize === 'function') motor.resize();
        if (typeof motor.render === 'function') motor.render();
      }

      for (var i = 0; i < observers.length; i++) {
        try {
          observers[i](modo);
        } catch (err) {
          if (window.console && console.error) console.error('[JPQ_UI] Error en observador de modo:', err);
        }
      }

      NS.emitir();
    },

    /**
     * Devuelve el modo activo.
     * @returns {string} Modo actual.
     */
    get: function () {
      return NS.getModo();
    },

    /**
     * Registra un callback que se ejecuta al cambiar de modo.
     * @param {Function} fn - Callback que recibe el modo activo.
     */
    onChange: function (fn) {
      if (typeof fn === 'function') observers.push(fn);
    }
  };

  NS.Modos = Modos;
})();
