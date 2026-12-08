/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_acciones.js
 * Descripción: Catálogo único de acciones de la capa de interfaz moderna.
 *              Centraliza la escritura en los campos del panel clásico y la
 *              invocación de los handlers reales de app.js, de modo que el dock,
 *              el inspector contextual, el modo guiado y la paleta de comandos
 *              compartan exactamente la misma lógica (sin duplicación).
 *
 *              Capa ADITIVA: cada acción escribe el valor en el control clásico
 *              correspondiente y luego llama al handler oficial, manteniendo el
 *              Modo Clásico siempre sincronizado.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;
  var C = NS.CONST;

  /**
   * Escribe un valor en un control clásico si existe.
   * @param {string} id - Identificador del control.
   * @param {*} valor - Valor a escribir.
   */
  function escribir(id, valor) {
    var el = NS.$(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!valor;
    else el.value = valor;
  }

  var Acciones = {

    /**
     * Aplica una cota general del mueble (ancho, alto o profundidad).
     * @param {string} dim - 'w' | 'h' | 'd'.
     * @param {number} valor - Valor en milímetros.
     */
    dimension: function (dim, valor) {
      var lim = NS.limitesDimension(dim);
      var input = NS.$(lim.id);
      if (!input) return;

      var v = Math.round(NS.num(valor, 0));
      if (lim.min > 0) v = Math.max(lim.min, v);
      if (lim.max > 0) v = Math.min(lim.max, v);

      input.value = v;
      NS.llamar('onDimensionesGeneralesChange');
    },

    /**
     * Aplica el espesor de melamina.
     * @param {string|number} valor - Espesor en mm.
     */
    espesor: function (valor) {
      escribir('dimEspesorMelamina', valor);
      NS.llamar('onEspesorMelaminaChange', [valor]);
    },

    /**
     * Aplica el tipo de resistencia del tablero (Normal / RH).
     * @param {string} valor - 'Normal' | 'RH'.
     */
    resistencia: function (valor) {
      escribir('selectResistenciaMelamina', valor);
      NS.llamar('onResistenciaMelaminaChange', [valor]);
    },

    /**
     * Activa o desactiva el zócalo perimétrico inferior.
     * @param {boolean} activo - Estado deseado.
     */
    zocalo: function (activo) {
      escribir('muebleTieneZocalo', !!activo);
      NS.llamar('onToggleZocaloGeneral', [!!activo]);
    },

    /**
     * Aplica la altura del zócalo perimétrico.
     * @param {number} valor - Altura en mm.
     */
    altoZocalo: function (valor) {
      escribir('muebleAltoZocalo', valor);
      NS.llamar('onEditarAltoZocaloGeneral', [valor]);
    },

    /**
     * Aplica el retranqueo frontal del zócalo.
     * @param {number} valor - Retranqueo en mm.
     */
    retransZocalo: function (valor) {
      escribir('muebleRetransZocalo', valor);
      NS.llamar('onEditarRetransZocaloGeneral', [valor]);
    },

    /**
     * Aplica la luz (holgura) entre frentes de puertas y cajones.
     * @param {number} valor - Luz en mm.
     */
    luz: function (valor) {
      escribir('dimLuzFrentes', valor);
      NS.llamar('onLuzFrentesChange', [valor]);
    },

    /**
     * Aplica un mueble prediseñado del catálogo real de perfiles.
     * @param {string} id - Identificador del perfil.
     */
    preset: function (id) {
      escribir('selMueblePreset', id);
      NS.llamar('onMueblePresetChange', [id, true]);
    },

    /**
     * Aplica un material del catálogo real como frontis/exterior o como interior.
     * @param {string} nombre - Nombre exacto del material.
     * @param {boolean} [interior] - true para aplicarlo al interior.
     */
    material: function (nombre, interior) {
      NS.llamar(interior ? 'onMaterialInteriorChange' : 'onMaterialTexturaChange', [nombre]);
    },

    /**
     * Cambia el esquema de color del mueble.
     * @param {string} esquema - 'unicolor' | 'bicolor'.
     */
    esquema: function (esquema) {
      NS.llamar('cambiarEsquemaColor', [esquema]);
    },

    /**
     * Cambia la cantidad de módulos del mueble.
     * @param {number} delta - Variación (+1 / -1).
     */
    cantidadModulos: function (delta) {
      NS.llamar('modificarCantidadModulos', [NS.num(delta, 0)]);
    },

    /**
     * Distribuye el ancho total en partes iguales entre los módulos.
     */
    igualarModulos: function () {
      NS.llamar('equilibrarAnchosModulos');
    },

    /**
     * Selecciona un módulo del mueble.
     * @param {number} indice - Índice del módulo.
     */
    seleccionarModulo: function (indice) {
      NS.llamar('seleccionarModulo', [NS.num(indice, 0)]);
    },

    /**
     * Vuelve a la selección de todo el mueble.
     */
    seleccionarDiseno: function () {
      NS.llamar('seleccionarModoDiseno');
    },

    /**
     * Aplica el tipo de equipamiento interior al módulo activo.
     * @param {string} tipo - 'carcasa' | 'puertas' | 'repisas' | 'cajonera'.
     */
    tipoInterior: function (tipo) {
      NS.llamar('onCambiarTipoInterior', [tipo]);
    },

    /**
     * Cicla al siguiente tipo de equipamiento interior de un módulo.
     * @param {number} indice - Índice del módulo.
     */
    ciclarTipoModulo: function (indice) {
      var s = NS.estado();
      if (!s || !s.modulos || !s.modulos[indice]) return;

      Acciones.seleccionarModulo(indice);

      var actual = s.modulos[indice].tipo_interior || C.TIPOS_INTERIOR[0];
      var pos = C.TIPOS_INTERIOR.indexOf(actual);
      Acciones.tipoInterior(C.TIPOS_INTERIOR[(pos + 1) % C.TIPOS_INTERIOR.length]);
    },

    /**
     * Aplica la cantidad de repisas del módulo activo.
     * @param {number} delta - Variación (+1 / -1).
     */
    repisas: function (delta) {
      var s = NS.estado();
      var m = s && s.modulos ? s.modulos[s.moduloActivoIndex] : null;
      if (!m) return;
      NS.llamar('onEditarCantRepisas', [Math.max(0, (m.cant_repisas || 0) + NS.num(delta, 0))]);
    },

    /**
     * Aplica la cantidad de cajones del módulo activo.
     * @param {number} delta - Variación (+1 / -1).
     */
    cajones: function (delta) {
      var s = NS.estado();
      var m = s && s.modulos ? s.modulos[s.moduloActivoIndex] : null;
      if (!m) return;
      NS.llamar('onEditarCantCajones', [Math.max(1, (m.cant_cajones || 1) + NS.num(delta, 0))]);
    },

    /**
     * Activa o desactiva las puertas del módulo activo.
     * @param {boolean} activo - Estado deseado.
     */
    puertas: function (activo) {
      NS.llamar('onTogglePuertasModulo', [!!activo]);
    },

    /**
     * Aplica el modo de tapacantos del despiece.
     * @param {string} modo - 'estandar' | 'economico' | 'premium'.
     */
    tapacantos: function (modo) {
      escribir('selectModoTapacantosPaso3', modo);
      NS.llamar('onCambiarModoTapacantos', [modo]);
    },

    /**
     * Abre la lista oficial de despiece.
     */
    verDespiece: function () {
      NS.llamar('abrirModalDespiece');
    },

    /**
     * Solicita el recálculo del despiece.
     */
    actualizarDespiece: function () {
      NS.llamar('solicitarDespiece');
    },

    /**
     * Abre la vista de planchas y hoja de corte (Fase 3).
     * Delega en JPQ_CORTE.Vista, que reutiliza el renderizador 2D existente.
     */
    verPlanchas: function () {
      var V = window.JPQ_CORTE && window.JPQ_CORTE.Vista;
      if (!V || typeof V.abrir !== 'function') {
        NS.notificar('La vista de planchas no esta disponible.', 'error');
        return;
      }
      V.abrir();
    },

    /**
     * Calcula las planchas necesarias y abre la vista con el resultado real.
     */
    optimizarCortes: function () {
      var V = window.JPQ_CORTE && window.JPQ_CORTE.Vista;
      if (!V || typeof V.optimizarYVer !== 'function') {
        NS.notificar('El optimizador de cortes no esta disponible.', 'error');
        return;
      }
      V.optimizarYVer();
    },

    /**
     * Exporta la lista de despiece (CSV o Excel) de forma independiente a las
     * planchas. Usa el exportador Ruby si hay puente; si no, CSV en el navegador.
     * @param {string} tipo - 'csv' | 'excel'.
     */
    exportarDespiece: function (tipo) {
      var E = window.JPQ_CORTE && window.JPQ_CORTE.Export;
      if (!E || typeof E.exportarDespiece !== 'function') {
        NS.notificar('La exportacion del despiece no esta disponible.', 'error');
        return;
      }
      E.exportarDespiece(tipo);
    },

    /**
     * Construye el mueble en SketchUp 3D.
     */
    construirSketchup: function () {
      NS.llamar('construirEnSketchup');
    },

    /**
     * Carga en la interfaz el diseño seleccionado en SketchUp.
     */
    cargarSketchup: function () {
      NS.llamar('leerDisenoDesdeSketchupClick');
    },

    /**
     * Reinicia la interfaz al estado vacío.
     */
    reiniciar: function () {
      NS.llamar('reiniciarAEstadoVacio');
    },

    /**
     * Cambia el tema visual de la suite.
     * @param {string} tema - 'claro' | 'oscuro' | 'taller'.
     */
    tema: function (tema) {
      NS.llamar('cambiarTema', [tema]);
    },

    /**
     * Cambia la vista de cámara del motor 3D.
     * @param {string} vista - 'iso' | 'front' | 'top' | 'side'.
     */
    vista: function (vista) {
      var motor = NS.motor();
      if (motor && typeof motor.setView === 'function') motor.setView(vista);
    },

    /**
     * Cambia el modo de renderizado del motor 3D.
     * @param {string} modo - 'solido' | 'alambre'.
     */
    render: function (modo) {
      var motor = NS.motor();
      if (motor && typeof motor.setRenderMode === 'function') motor.setRenderMode(modo);
    },

    /**
     * Muestra u oculta las cotas del motor 3D.
     */
    alternarCotas: function () {
      var motor = NS.motor();
      if (motor && typeof motor.toggleCotas === 'function') motor.toggleCotas();
    },

    /**
     * Activa o desactiva el modo simulación (apertura de puertas y cajones por clic).
     */
    alternarSimulacion: function () {
      NS.llamar('toggleModoSimulacion');
    },

    /**
     * Activa o desactiva el modo ocultar/ver piezas por clic.
     */
    alternarOcultarPiezas: function () {
      NS.llamar('toggleModoOcultarPiezas');
    }
  };

  NS.Acciones = Acciones;
})();
