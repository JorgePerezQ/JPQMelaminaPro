/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_core.js
 * Descripción: Núcleo compartido de la capa de interfaz moderna de JPQMelaminaPro.
 *              Provee utilidades de DOM, formato, resolución segura de handlers
 *              globales de app.js, lectura del estado central (AppState) y acceso
 *              a los catálogos reales (perfiles JSON y texturas de melamina).
 *
 *              Capa 100% ADITIVA (Regla 3.5 del Manual de Reglas del Proyecto):
 *              no modifica, recorta ni elimina código preexistente; únicamente
 *              consume los handlers, el estado y el motor Preview3D existentes.
 *
 *              No contiene datos ficticios ni mocks: todos los valores provienen
 *              del estado real de la aplicación y de los catálogos reales.
 * ==============================================================================
 */
(function () {
  'use strict';

  /** Namespace global único de la capa de interfaz (evita colisiones con app.js). */
  var NS = (window.JPQ_UI = window.JPQ_UI || {});

  /* ============================================================================
   * CONSTANTES DE DOMINIO (Cero Números Mágicos — Regla 1.2)
   * ========================================================================== */
  NS.CONST = {
    /** Modos de interfaz soportados. */
    MODO_LIENZO: 'lienzo',
    MODO_GUIADO: 'guiado',
    MODO_CLASICO: 'clasico',

    /** Clave de persistencia en localStorage para el modo de interfaz. */
    LS_KEY_MODO: 'jpq_ui_modo',

    /** Modo por defecto al abrir la ventana si el usuario no eligió otro. */
    MODO_POR_DEFECTO: 'lienzo',

    /** Paso de ajuste (snap) al arrastrar cotas sobre el modelo, en milímetros. */
    PASO_COTA_MM: 10,

    /** Intervalo del sincronizador de estado de la interfaz, en milisegundos. */
    INTERVALO_SYNC_MS: 180,

    /** Longitud de referencia (mm) usada para calibrar la escala de arrastre. */
    LONGITUD_CALIBRACION_MM: 100,

    /** Desplazamiento en píxeles de las manijas respecto al borde del modelo. */
    OFFSET_MANIJA_PX: 26,

    /** Máximo de plantillas visibles en el panel de plantillas del dock. */
    MAX_PLANTILLAS_DOCK: 12,

    /** Máximo de muestras de material visibles en el panel de material del dock. */
    MAX_MUESTRAS_MATERIAL: 16,

    /** Identificadores de los paneles del dock (uno por sección del panel clásico). */
    PANEL_DIMS: 'dims',
    PANEL_TPL: 'tpl',
    PANEL_MAT: 'mat',
    PANEL_MOD: 'mod',
    PANEL_INT: 'int',
    PANEL_CUT: 'cut',

    /** Tipos de equipamiento interior válidos (idénticos a #modTipoInterior). */
    TIPOS_INTERIOR: ['carcasa', 'puertas', 'repisas', 'cajonera'],

    /** Vistas de cámara disponibles en el motor Preview3D. */
    VISTAS: ['iso', 'front', 'top', 'side'],

    /** Modos de renderizado disponibles en el motor Preview3D. */
    MODOS_RENDER: ['solido', 'alambre'],

    /** Temas visuales soportados por la suite (Regla 1.3). */
    TEMAS: ['claro', 'oscuro', 'taller']
  };

  /* ============================================================================
   * UTILIDADES DE DOM
   * ========================================================================== */

  /**
   * Obtiene un elemento por su identificador.
   * @param {string} id - Identificador del elemento.
   * @returns {HTMLElement|null} Elemento encontrado o null.
   */
  NS.$ = function (id) {
    return document.getElementById(id);
  };

  /**
   * Crea un elemento HTML con clase y contenido opcionales.
   * @param {string} tag - Nombre de la etiqueta.
   * @param {string} [cls] - Clase CSS a asignar.
   * @param {string} [html] - Contenido HTML interno.
   * @returns {HTMLElement} Elemento creado.
   */
  NS.crear = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined && html !== null) e.innerHTML = html;
    return e;
  };

  /**
   * Escapa texto para inserción segura en HTML.
   * @param {*} valor - Valor a escapar.
   * @returns {string} Texto escapado.
   */
  NS.esc = function (valor) {
    return String(valor === undefined || valor === null ? '' : valor)
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"');
  };

  /**
   * Genera el marcado de un icono del sprite SVG existente en index.html.
   * Reutiliza el sistema de iconos actual: no introduce librerías ni fuentes nuevas.
   * @param {string} id - Identificador del símbolo SVG (ej. 'icon-regla').
   * @param {string} [claseExtra] - Clase CSS adicional.
   * @returns {string} Marcado SVG.
   */
  NS.icono = function (id, claseExtra) {
    return '<svg class="svg-icon' + (claseExtra ? ' ' + claseExtra : '') + '"><use href="#' + id + '"></use></svg>';
  };

  /**
   * Convierte un valor a número con respaldo.
   * @param {*} valor - Valor a convertir.
   * @param {number} [defecto] - Valor a devolver si no es numérico.
   * @returns {number} Número resultante.
   */
  NS.num = function (valor, defecto) {
    var n = parseFloat(valor);
    return isNaN(n) ? (defecto === undefined ? 0 : defecto) : n;
  };

  /**
   * Formatea una cota en milímetros con su unidad.
   * @param {number} valor - Cota en milímetros.
   * @returns {string} Texto formateado (ej. '2400 mm').
   */
  NS.mm = function (valor) {
    return Math.round(NS.num(valor, 0)) + ' mm';
  };

  /* ============================================================================
   * ACCESO AL ESTADO Y A LOS HANDLERS REALES DE app.js
   * ========================================================================== */

  /**
   * Devuelve el estado central de la aplicación (AppState) si está disponible.
   * @returns {object|null} Estado global o null si app.js no se cargó.
   */
  NS.estado = function () {
    if (window.AppState) return window.AppState;
    try {
      return (typeof AppState !== 'undefined') ? AppState : null;
    } catch (e) {
      return null;
    }
  };

  /**
   * Resuelve de forma segura un handler global definido en app.js.
   * @param {string} nombre - Nombre de la función global.
   * @returns {Function|null} Función encontrada o null.
   */
  NS.handler = function (nombre) {
    return (typeof window[nombre] === 'function') ? window[nombre] : null;
  };

  /**
   * Invoca de forma segura un handler global de app.js.
   * @param {string} nombre - Nombre de la función global.
   * @param {Array} [args] - Argumentos.
   * @returns {*} Valor devuelto por el handler o undefined si no existe.
   */
  NS.llamar = function (nombre, args) {
    var fn = NS.handler(nombre);
    if (!fn) return undefined;
    try {
      return fn.apply(null, args || []);
    } catch (err) {
      if (window.console && console.error) {
        console.error('[JPQ_UI] Error al invocar ' + nombre + ':', err);
      }
      return undefined;
    }
  };

  /**
   * Muestra una notificación usando el sistema existente de la app.
   * @param {string} mensaje - Texto del mensaje.
   * @param {string} [tipo] - 'info' | 'success' | 'warning' | 'error'.
   */
  NS.notificar = function (mensaje, tipo) {
    NS.llamar('mostrarNotificacion', [mensaje, tipo || 'info']);
  };

  /**
   * Devuelve el motor de previsualización 3D real (Preview3D).
   * @returns {object|null} API del motor o null.
   */
  NS.motor = function () {
    return window.Preview3D || null;
  };

  /* ============================================================================
   * CATÁLOGOS REALES (SIN DATOS FICTICIOS)
   * ========================================================================== */

  /**
   * Devuelve el catálogo combinado de materiales (texturas maestras + base + bandeja SketchUp).
   * Es exactamente el mismo catálogo que usan los selectores clásicos.
   * @returns {Array<object>} Lista de materiales {nombre, color, marca, categoria, archivo}.
   */
  NS.catalogoMateriales = function () {
    var estado = NS.estado();
    var maestro = window.CATALOGO_TEXTURAS_MAESTRO || [];
    var base = [];
    try {
      base = (typeof CATALOGO_MATERIALES_BASE !== 'undefined') ? CATALOGO_MATERIALES_BASE : [];
    } catch (e) {
      base = [];
    }
    var bandeja = (estado && Array.isArray(estado.materialesBandeja)) ? estado.materialesBandeja : [];

    var vistos = {};
    var salida = [];
    maestro.concat(base, bandeja).forEach(function (m) {
      if (!m || !m.nombre || vistos[m.nombre]) return;
      vistos[m.nombre] = true;
      salida.push(m);
    });
    return salida;
  };

  /**
   * Resuelve el archivo de textura real de un material (ruta relativa dentro de /textures).
   * @param {object} mat - Material del catálogo.
   * @returns {string|null} Ruta relativa del archivo de textura o null.
   */
  NS.archivoTextura = function (mat) {
    if (!mat) return null;
    if (mat.archivo) return mat.archivo;
    var motor = NS.motor();
    if (motor && typeof motor.resolverArchivoTextura === 'function') {
      return motor.resolverArchivoTextura(mat.nombre);
    }
    return null;
  };

  /**
   * Devuelve el catálogo real de muebles prediseñados cargado desde perfiles_config.json.
   * @returns {Array<object>} Lista de perfiles.
   */
  NS.catalogoPerfiles = function () {
    var estado = NS.estado();
    return (estado && Array.isArray(estado.catalogoPerfiles)) ? estado.catalogoPerfiles : [];
  };

  /* ============================================================================
   * LÍMITES Y OPCIONES LEÍDOS DEL DOM (Cero Números Mágicos)
   * ========================================================================== */

  /**
   * Obtiene los límites (min/max) reales del campo de una cota general.
   * @param {string} dim - 'w' (ancho), 'h' (alto) o 'd' (profundidad).
   * @returns {{min:number, max:number, id:string}} Límites del campo clásico asociado.
   */
  NS.limitesDimension = function (dim) {
    var mapa = { w: 'dimAnchoTotal', h: 'dimAltoTotal', d: 'dimProfTotal' };
    var id = mapa[dim] || 'dimAnchoTotal';
    var input = NS.$(id);
    return {
      id: id,
      min: input ? NS.num(input.getAttribute('min'), 0) : 0,
      max: input ? NS.num(input.getAttribute('max'), 0) : 0
    };
  };

  /**
   * Devuelve los espesores de melamina reales offered por el selector clásico.
   * @returns {Array<string>} Valores de espesor en mm.
   */
  NS.espesoresDisponibles = function () {
    var sel = NS.$('dimEspesorMelamina');
    if (!sel) return [];
    return Array.prototype.map.call(sel.options, function (o) { return o.value; });
  };

  /* ============================================================================
   * SUSCRIPCIONES INTERNAS
   * ========================================================================== */
  var subscribers = [];

  /**
   * Registra un callback que se ejecuta en cada ciclo de sincronización de la interfaz.
   * @param {Function} fn - Callback sin argumentos.
   */
  NS.suscribir = function (fn) {
    if (typeof fn === 'function') subscribers.push(fn);
  };

  /**
   * Notifica a todos los suscriptores (usado por el sincronizador y por los modos).
   */
  NS.emitir = function () {
    for (var i = 0; i < subscribers.length; i++) {
      try {
        subscribers[i]();
      } catch (err) {
        if (window.console && console.error) console.error('[JPQ_UI] Error en suscriptor:', err);
      }
    }
  };

  /* ============================================================================
   * SELECTOR DE MODO (persistencia y estado)
   * ========================================================================== */
  var modoActual = null;

  /**
   * Devuelve el modo de interfaz activo.
   * @returns {string} 'lienzo' | 'guiado' | 'clasico'.
   */
  NS.getModo = function () {
    return modoActual || NS.CONST.MODO_POR_DEFECTO;
  };

  /**
   * Fija el modo activo en memoria (la persistencia la gestiona ui_modos.js).
   * @param {string} modo - Modo a activar.
   */
  NS.setModoInterno = function (modo) {
    modoActual = modo;
  };

  /**
   * Indica si la interfaz está en un modo moderno (lienzo o guiado).
   * @returns {boolean} true si el panel clásico está oculto.
   */
  NS.esModoModerno = function () {
    return NS.getModo() !== NS.CONST.MODO_CLASICO;
  };
})();
