/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_chips.js
 * Descripción: Resumen de estado en chips compactos y barra flotante de
 *              herramientas de viewport para los modos modernos.
 *              Sustituye la lectura de bloques de texto por indicadores breves
 *              (cotas, material, módulos, resistencia) y botones de icono con
 *              tooltip nativo.
 *
 *              Capa ADITIVA: solo lee AppState y delega en NS.Acciones; no altera
 *              ningún comportamiento existente.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;

  var contenedor = null;
  var herramientas = null;
  var ultimaFirma = '';

  /** Definición declarativa de la barra de herramientas de viewport. */
  var DEFINICION_VP = [
    { accion: 'vista', arg: 'iso', icono: 'icon-cubo', ayuda: 'Vista 3D isométrica' },
    { accion: 'vista', arg: 'front', icono: 'icon-diseno', ayuda: 'Vista frontal 2D' },
    { accion: 'vista', arg: 'top', icono: 'icon-layers', ayuda: 'Vista planta' },
    { accion: 'render', arg: 'alambre', icono: 'icon-regla', ayuda: 'Alambre CAD / Sólido' },
    { accion: 'cotas', arg: '', icono: 'icon-eye', ayuda: 'Mostrar u ocultar cotas' },
    { accion: 'simulacion', arg: '', icono: 'icon-refresh', ayuda: 'Modo simulación: abrir puertas y cajones' },
    { accion: 'ocultar-piezas', arg: '', icono: 'icon-eye-off', ayuda: 'Modo ocultar / ver piezas' }
  ];

  /* ============================================================================
   * CONSTRUCCIÓN
   * ========================================================================== */

  /**
   * Inyecta el contenedor de chips y la barra de herramientas de viewport.
   * Se insertan como hijos directos de <body> para no tocar el marcado existente.
   */
  function construir() {
    if (NS.$('uilChips')) return;

    /* Los chips viven dentro del área del canvas para no invadir las barras
       superiores del viewport (acciones rápidas y toolbar técnico). */
    var host = document.querySelector('.viewport-canvas-container') || document.body;

    contenedor = NS.crear('div', 'uil-chips');
    contenedor.id = 'uilChips';
    host.appendChild(contenedor);

    herramientas = NS.crear('div', 'uil-vp-tools');
    herramientas.id = 'uilVpTools';
    herramientas.innerHTML = DEFINICION_VP.map(function (d) {
      return '<button type="button" class="uil-icon-btn" data-uil-accion="' + d.accion + '" ' +
        'data-uil-arg="' + d.arg + '" title="' + NS.esc(d.ayuda) + '">' + NS.icono(d.icono) + '</button>';
    }).join('');
    document.body.appendChild(herramientas);
  }

  /* ============================================================================
   * RENDERIZADO DE CHIPS
   * ========================================================================== */

  /**
   * Calcula una firma del estado para evitar re-renderizados innecesarios.
   * @returns {string} Firma compacta del estado relevante.
   */
  function firma() {
    var s = NS.estado();
    if (!s) return 'sin-estado';
    return [
      s.estadoVisualizador, s.anchoTotal, s.altoTotal, s.profTotal,
      s.espesorMelamina, s.materialFrentes, s.materialEstructura,
      s.resistencia, (s.modulos || []).length, s.tieneZocalo, s.altoZocalo
    ].join('|');
  }

  /**
   * Abrevia el nombre de un material para mostrarlo en un chip.
   * @param {string} nombre - Nombre completo del material.
   * @returns {string} Nombre abreviado.
   */
  function nombreCorto(nombre) {
    var texto = String(nombre || 'Material');
    return texto.length > 26 ? texto.slice(0, 25) + '…' : texto;
  }

  /**
   * Genera el marcado de un chip de estado.
   * @param {string} icono - Identificador del símbolo SVG.
   * @param {string} texto - Texto del chip.
   * @param {string} [variante] - Variante visual ('ok').
   * @returns {string} Marcado HTML.
   */
  function chip(icono, texto, variante) {
    return '<span class="uil-chip' + (variante ? ' uil-chip-' + variante : '') + '">' +
      NS.icono(icono, 'uil-ic-sm') + '<span>' + NS.esc(texto) + '</span></span>';
  }

  /**
   * Renderiza los chips de estado a partir del estado real de la aplicación.
   */
  function render() {
    if (!contenedor) return;
    var s = NS.estado();
    if (!s) return;

    var f = firma();
    if (f === ultimaFirma) return;
    ultimaFirma = f;

    var chips = [];

    if (s.estadoVisualizador === 'vacio') {
      chips.push(chip('icon-info', 'Sin dimensiones'));
    } else {
      chips.push(chip('icon-regla', s.anchoTotal + ' × ' + s.altoTotal + ' × ' + s.profTotal + ' mm'));
    }

    chips.push(chip('icon-palette', nombreCorto(s.materialFrentes) + ' · ' + s.espesorMelamina + ' mm'));

    if ((s.modulos || []).length > 0) {
      chips.push(chip('icon-cubo', s.modulos.length + (s.modulos.length === 1 ? ' módulo' : ' módulos')));
    }
    if (s.tieneZocalo) {
      chips.push(chip('icon-stack', 'Zócalo ' + s.altoZocalo + ' mm'));
    }
    if (s.resistencia === 'RH') {
      chips.push(chip('icon-info', 'Melamina RH', 'ok'));
    }

    contenedor.innerHTML = chips.join('');
  }

  /* ============================================================================
   * API DEL MÓDULO
   * ========================================================================== */
  NS.Chips = {

    /**
     * Inicializa los chips de estado y la barra de herramientas de viewport.
     */
    init: function () {
      construir();
      render();
      NS.suscribir(render);
    },

    /**
     * Fuerza el re-renderizado de los chips.
     */
    render: render
  };
})();
