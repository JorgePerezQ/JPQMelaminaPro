/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_comandos.js
 * Descripción: Paleta de comandos (Ctrl/⌘ + K) de la capa de interfaz moderna.
 *              Permite ejecutar cualquier acción escribiendo, sin navegar menús:
 *              modos de interfaz, temas, vistas, plantillas reales, materiales
 *              reales y acciones de despiece/construcción.
 *
 *              Capa ADITIVA: todas las entradas delegan en NS.Acciones y en los
 *              handlers originales de app.js.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  var overlay = null;
  var input = null;
  var lista = null;
  var acciones = [];
  var indiceActivo = 0;

  /* ============================================================================
   * CONSTRUCCIÓN
   * ========================================================================== */

  /**
   * Inyecta la paleta de comandos como hijo de <body>.
   */
  function construir() {
    if (NS.$('uilCmdk')) return;

    overlay = NS.crear('div', 'uil-cmdk');
    overlay.id = 'uilCmdk';
    overlay.innerHTML =
      '<div class="uil-cmdk-box">' +
      '<div class="uil-cmdk-input">' + NS.icono('icon-info', 'uil-ic-sm') +
      '<input type="text" id="uilCmdkInput" placeholder="¿Qué quieres hacer?" autocomplete="off">' +
      '<span class="uil-kbd">ESC</span>' +
      '</div>' +
      '<div class="uil-cmdk-list" id="uilCmdkList"></div>' +
      '</div>';
    document.body.appendChild(overlay);

    input = NS.$('uilCmdkInput');
    lista = NS.$('uilCmdkList');

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) cerrar();
    });

    input.addEventListener('input', function () { renderLista(input.value); });

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (overlay.classList.contains('open')) cerrar(); else abrir();
        return;
      }
      if (!overlay.classList.contains('open')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        cerrar();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        mover(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        mover(-1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        ejecutar(indicesVisibles()[indiceActivo]);
      }
    });

    NS.registrar('cmd-run', {
      click: function (c) { ejecutar(NS.num(c.arg, -1)); }
    });
  }

  /* ============================================================================
   * CATÁLOGO DE COMANDOS (datos reales)
   * ========================================================================== */

  /**
   * Construye la lista de comandos disponibles a partir del estado y catálogos reales.
   * @returns {Array<object>} Lista de {t, icono, fn}.
   */
  function construirAcciones() {
    var A = NS.Acciones;
    var lista = [];

    lista.push({ t: 'Modo Lienzo', icono: 'icon-cubo', fn: function () { NS.Modos.set(C.MODO_LIENZO, true); } });
    lista.push({ t: 'Modo Guiado', icono: 'icon-stack', fn: function () { NS.Modos.set(C.MODO_GUIADO, true); } });
    lista.push({ t: 'Modo Clásico', icono: 'icon-diseno', fn: function () { NS.Modos.set(C.MODO_CLASICO, true); } });

    C.TEMAS.forEach(function (t) {
      lista.push({ t: 'Tema ' + t, icono: 'icon-palette', fn: function () { A.tema(t); } });
    });

    C.VISTAS.forEach(function (v) {
      lista.push({ t: 'Vista ' + v, icono: 'icon-cubo', fn: function () { A.vista(v); } });
    });

    C.MODOS_RENDER.forEach(function (m) {
      lista.push({ t: 'Render ' + m, icono: 'icon-regla', fn: function () { A.render(m); } });
    });

    lista.push({ t: 'Mostrar u ocultar cotas', icono: 'icon-eye', fn: function () { A.alternarCotas(); } });
    lista.push({ t: 'Modo simulación', icono: 'icon-refresh', fn: function () { A.alternarSimulacion(); } });
    lista.push({ t: 'Modo ocultar piezas', icono: 'icon-eye-off', fn: function () { A.alternarOcultarPiezas(); } });

    NS.catalogoPerfiles().slice(0, 25).forEach(function (p) {
      lista.push({ t: 'Plantilla: ' + p.nombre, icono: 'icon-stack', fn: function () { A.preset(p.id); } });
    });

    NS.catalogoMateriales().slice(0, 25).forEach(function (m) {
      lista.push({ t: 'Material: ' + m.nombre, icono: 'icon-palette', fn: function () { A.material(m.nombre, false); } });
    });

    lista.push({ t: 'Agregar módulo', icono: 'icon-cubo', fn: function () { A.cantidadModulos(1); } });
    lista.push({ t: 'Quitar módulo', icono: 'icon-cubo', fn: function () { A.cantidadModulos(-1); } });
    lista.push({ t: 'Distribuir módulos equitativamente', icono: 'icon-regla', fn: function () { A.igualarModulos(); } });
    lista.push({ t: 'Ver despiece', icono: 'icon-table', fn: function () { A.verDespiece(); } });
    lista.push({ t: 'Actualizar despiece', icono: 'icon-refresh', fn: function () { A.actualizarDespiece(); } });
    lista.push({ t: 'Construir en SketchUp 3D', icono: 'icon-build', fn: function () { A.construirSketchup(); } });
    lista.push({ t: 'Cargar diseño desde SketchUp', icono: 'icon-cubo', fn: function () { A.cargarSketchup(); } });
    lista.push({ t: 'Reiniciar a estado vacío', icono: 'icon-trash', fn: function () { A.reiniciar(); } });

    return lista;
  }

  /**
   * Devuelve los índices de las acciones que coinciden con el filtro actual.
   * @returns {Array<number>} Índices visibles.
   */
  function indicesVisibles() {
    var q = String(input.value || '').trim().toLowerCase();
    var salida = [];
    for (var i = 0; i < acciones.length; i++) {
      if (!q || acciones[i].t.toLowerCase().indexOf(q) >= 0) salida.push(i);
    }
    return salida;
  }

  /**
   * Renderiza la lista filtrada de comandos.
   * @param {string} [filtro] - Texto del filtro.
   */
  function renderLista(filtro) {
    if (!lista) return;
    acciones = construirAcciones();
    var visibles = indicesVisibles();
    indiceActivo = 0;

    lista.innerHTML = visibles.map(function (idx, pos) {
      var a = acciones[idx];
      return '<div class="uil-cmdk-item' + (pos === 0 ? ' on' : '') + '" data-uil-accion="cmd-run" data-uil-arg="' + idx + '">' +
        NS.icono(a.icono, 'uil-ic-sm') + '<span>' + NS.esc(a.t) + '</span></div>';
    }).join('') || '<div class="uil-cmdk-item uil-empty">Sin resultados</div>';
  }

  /**
   * Mueve la selección dentro de la lista.
   * @param {number} delta - +1 / -1.
   */
  function mover(delta) {
    var items = lista.querySelectorAll('.uil-cmdk-item');
    if (!items.length) return;
    indiceActivo = (indiceActivo + delta + items.length) % items.length;
    Array.prototype.forEach.call(items, function (el, i) { el.classList.toggle('on', i === indiceActivo); });
    if (items[indiceActivo] && items[indiceActivo].scrollIntoView) {
      items[indiceActivo].scrollIntoView({ block: 'nearest' });
    }
  }

  /**
   * Ejecuta un comando por índice.
   * @param {number} idx - Índice en el catálogo de comandos.
   */
  function ejecutar(idx) {
    var a = acciones[idx];
    cerrar();
    if (a && typeof a.fn === 'function') {
      try {
        a.fn();
      } catch (err) {
        if (window.console && console.error) console.error('[JPQ_UI] Error al ejecutar comando:', err);
      }
      NS.emitir();
    }
  }

  /**
   * Abre la paleta de comandos.
   */
  function abrir() {
    if (!overlay) return;
    overlay.classList.add('open');
    input.value = '';
    renderLista('');
    window.setTimeout(function () { input.focus(); }, 20);
  }

  /**
   * Cierra la paleta de comandos.
   */
  function cerrar() {
    if (!overlay) return;
    overlay.classList.remove('open');
  }

  /* ============================================================================
   * API DEL MÓDULO
   * ========================================================================== */
  NS.Comandos = {

    /**
     * Inicializa la paleta de comandos.
     */
    init: function () {
      construir();
    },

    /**
     * Abre la paleta de comandos.
     */
    abrir: abrir,

    /**
     * Cierra la paleta de comandos.
     */
    cerrar: cerrar
  };
})();
