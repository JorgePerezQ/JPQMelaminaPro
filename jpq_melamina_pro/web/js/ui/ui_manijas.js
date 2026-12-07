/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_manijas.js
 * Descripción: Manijas de arrastre de cotas sobre el viewport 3D real.
 *              Permiten cambiar ancho, alto y profundidad arrastrando directamente
 *              sobre el modelo, sin escribir en casilleros.
 *
 *              La posición de cada manija se calcula con la proyección oficial del
 *              motor (Preview3D.proyectarPuntoMundo), de modo que coincide píxel a
 *              píxel con el modelo dibujado. El arrastre escribe en los campos
 *              clásicos y ejecuta el handler real onDimensionesGeneralesChange.
 *
 *              Capa ADITIVA: no modifica el render ni los eventos del motor.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  var contenedor = null;
  var manijas = {};
  var arrastre = null;
  var rafPendiente = false;

  /** Definición de las tres manijas de cota. */
  var DEFINICION = [
    { dim: 'w', letra: 'W', icono: 'icon-regla', ayuda: 'Arrastra para cambiar el ancho (W)' },
    { dim: 'h', letra: 'H', icono: 'icon-diseno', ayuda: 'Arrastra para cambiar el alto (H)' },
    { dim: 'd', letra: 'D', icono: 'icon-layers', ayuda: 'Arrastra para cambiar la profundidad (D)' }
  ];

  /* ============================================================================
   * CONSTRUCCIÓN
   * ========================================================================== */

  /**
   * Inyecta el contenedor de manijas sobre el contenedor del canvas.
   */
  function construir() {
    if (NS.$('uilManijas')) return;

    var host = document.querySelector('.viewport-canvas-container') || document.body;

    contenedor = NS.crear('div', 'uil-manijas');
    contenedor.id = 'uilManijas';

    DEFINICION.forEach(function (d) {
      var el = NS.crear('div', 'uil-manija');
      el.setAttribute('data-uil-dim', d.dim);
      el.setAttribute('title', d.ayuda);
      el.innerHTML = '<span class="uil-manija-ico">' + NS.icono(d.icono, 'uil-ic-sm') + '</span>' +
        '<span class="uil-manija-letra">' + d.letra + '</span>' +
        '<span class="uil-manija-val" data-uil-val="manija-' + d.dim + '"></span>';
      contenedor.appendChild(el);
      manijas[d.dim] = el;

      el.addEventListener('pointerdown', function (e) { iniciarArrastre(e, d.dim, el); });
    });

    host.appendChild(contenedor);

    window.addEventListener('pointermove', enMovimiento);
    window.addEventListener('pointerup', finalizarArrastre);
    window.addEventListener('pointercancel', finalizarArrastre);
    window.addEventListener('resize', programarReposicion);

    /* La cámara del motor cambia al orbitar: reposicionar manijas en vivo. */
    var canvas = NS.$('preview3DCanvas');
    if (canvas) {
      canvas.addEventListener('mousemove', programarReposicion);
      canvas.addEventListener('wheel', programarReposicion, { passive: true });
      canvas.addEventListener('dblclick', programarReposicion);
    }
  }

  /* ============================================================================
   * POSICIONAMIENTO
   * ========================================================================== */

  /**
   * Obtiene el punto del mundo (mm) donde se ancla cada manija.
   * @param {string} dim - 'w' | 'h' | 'd'.
   * @returns {Array<number>} Coordenadas [x, y, z] en mm.
   */
  function ancla(dim) {
    var s = NS.estado() || {};
    var w = NS.num(s.anchoTotal, 0), h = NS.num(s.altoTotal, 0), d = NS.num(s.profTotal, 0);

    if (dim === 'w') return [w / 2, d, 0];
    if (dim === 'h') return [w, d, h / 2];
    return [w, h, d / 2];
  }

  /**
   * Calcula el desplazamiento en píxeles de cada manija respecto a su ancla.
   * @param {string} dim - 'w' | 'h' | 'd'.
   * @returns {Array<number>} Desplazamiento [dx, dy] en píxeles.
   */
  function desplazamiento(dim) {
    if (dim === 'w') return [0, C.OFFSET_MANIJA_PX];
    if (dim === 'h') return [C.OFFSET_MANIJA_PX, 0];
    return [C.OFFSET_MANIJA_PX, -C.OFFSET_MANIJA_PX];
  }

  /**
   * Reposiciona las manijas según la proyección actual del motor.
   */
  function reposicionar() {
    rafPendiente = false;
    if (!contenedor) return;

    var motor = NS.motor();
    var s = NS.estado();
    var visible = !!(motor && s && s.estadoVisualizador !== 'vacio' &&
      s.anchoTotal > 0 && s.altoTotal > 0 && s.profTotal > 0);

    contenedor.classList.toggle('vacio', !visible);
    if (!visible) return;

    DEFINICION.forEach(function (d) {
      var el = manijas[d.dim];
      if (!el) return;

      var p = motor.proyectarPuntoMundo.apply(motor, ancla(d.dim));
      if (!p) {
        el.style.display = 'none';
        return;
      }

      var off = desplazamiento(d.dim);
      el.style.display = 'block';
      el.style.left = Math.round(p.px + off[0]) + 'px';
      el.style.top = Math.round(p.py + off[1]) + 'px';

      var valor = d.dim === 'w' ? s.anchoTotal : (d.dim === 'h' ? s.altoTotal : s.profTotal);
      var etiqueta = el.querySelector('[data-uil-val="manija-' + d.dim + '"]');
      if (etiqueta) etiqueta.textContent = Math.round(valor);
    });
  }

  /**
   * Programa el reposicionamiento en el siguiente frame (evita trabajo redundante).
   */
  function programarReposicion() {
    if (rafPendiente) return;
    rafPendiente = true;
    window.requestAnimationFrame(reposicionar);
  }

  /* ============================================================================
   * ARRASTRE
   * ========================================================================== */

  /**
   * Inicia el arrastre de una manija.
   * @param {PointerEvent} e - Evento de puntero.
   * @param {string} dim - 'w' | 'h' | 'd'.
   * @param {HTMLElement} el - Elemento de la manija.
   */
  function iniciarArrastre(e, dim, el) {
    var s = NS.estado();
    var motor = NS.motor();
    if (!s || !motor || typeof motor.proyectarPuntoMundo !== 'function') return;

    var eje = calibrarEje(dim);
    if (!eje) return;

    arrastre = {
      dim: dim,
      x: e.clientX,
      y: e.clientY,
      inicio: dim === 'w' ? s.anchoTotal : (dim === 'h' ? s.altoTotal : s.profTotal),
      eje: eje
    };

    el.classList.add('arrastrando');
    if (el.setPointerCapture) {
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* Sin captura: el arrastre sigue en window. */ }
    }
    e.preventDefault();
    e.stopPropagation();
  }

  /**
   * Calcula el vector de pantalla por cada 100 mm del eje de una cota.
   * @param {string} dim - 'w' | 'h' | 'd'.
   * @returns {{vx:number, vy:number}|null} Vector en píxeles por 100 mm.
   */
  function calibrarEje(dim) {
    var motor = NS.motor();
    if (!motor || typeof motor.proyectarPuntoMundo !== 'function') return null;

    var p0 = motor.proyectarPuntoMundo(0, 0, 0);
    var p1 = dim === 'w' ? motor.proyectarPuntoMundo(C.LONGITUD_CALIBRACION_MM, 0, 0)
      : (dim === 'd' ? motor.proyectarPuntoMundo(0, C.LONGITUD_CALIBRACION_MM, 0)
        : motor.proyectarPuntoMundo(0, 0, C.LONGITUD_CALIBRACION_MM));

    if (!p0 || !p1) return null;
    return { vx: p1.px - p0.px, vy: p1.py - p0.py };
  }

  /**
   * Procesa el movimiento del puntero durante un arrastre activo.
   * @param {PointerEvent} e - Evento de puntero.
   */
  function enMovimiento(e) {
    if (!arrastre) return;

    var dx = e.clientX - arrastre.x;
    var dy = e.clientY - arrastre.y;
    var v = arrastre.eje;
    var norma = (v.vx * v.vx) + (v.vy * v.vy);
    if (norma <= 0) return;

    var deltaMm = ((dx * v.vx) + (dy * v.vy)) / norma * C.LONGITUD_CALIBRACION_MM;
    var valor = arrastre.inicio + deltaMm;
    valor = Math.round(valor / C.PASO_COTA_MM) * C.PASO_COTA_MM;

    NS.Acciones.dimension(arrastre.dim, valor);
    programarReposicion();
  }

  /**
   * Finaliza el arrastre activo.
   */
  function finalizarArrastre() {
    if (!arrastre) return;
    Object.keys(manijas).forEach(function (k) { manijas[k].classList.remove('arrastrando'); });
    arrastre = null;
  }

  /* ============================================================================
   * API DEL MÓDULO
   * ========================================================================== */
  NS.Manija = {

    /**
     * Inicializa las manijas de arrastre de cotas.
     */
    init: function () {
      construir();
      reposicionar();
      NS.suscribir(programarReposicion);
    },

    /**
     * Fuerza el reposicionamiento de las manijas.
     */
    reposicionar: programarReposicion
  };
})();
