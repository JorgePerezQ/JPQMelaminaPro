/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_optimizador.js
 * Descripción: Cliente de optimización de corte (despiece → planchas).
 *
 *              Orquesta el flujo completo:
 *                1. Lee las piezas del despiece actual (AppState.despieceActual).
 *                2. Normaliza y agrupa por material + espesor + tipo de tablero.
 *                3. Para cada grupo resuelve el formato de plancha (por marca)
 *                   y construye el payload de optimización.
 *                4. Ejecuta la optimización por grupo usando el mejor motor
 *                   disponible: el motor de Ruby de SketchUp (optimizarCorte)
 *                   cuando el puente existe; si no, el port a JS Guillotine.
 *                5. Fusiona todos los grupos en un único resultado y lo guarda
 *                   en AppState.corteOptimizado para la vista, la hoja de corte
 *                   y la exportación.
 *
 *              Contrato con Ruby (controller.rb):
 *                window.callSketchup('optimizarCorte', JSON.stringify(payload))
 *                  → Ruby responde vía  window.onCorteOptimizado(jsonString)
 *
 *              Contrato con el port JS (corte_guillotine.js):
 *                JPQ_CORTE.Guillotine.pack(payload)
 *                  → objeto idéntico al de Ruby (mismo esquema de respuesta).
 *
 *              Este módulo ES ADITIVO: no modifica ni elimina nada existente.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});
  var Core = NS.Core;

  /** Clave de estado central para el resultado. */
  var ESTADO_CLAVE = 'corteOptimizado';

  /**
   * Tiempo máximo de espera de las respuestas del motor Ruby, en milisegundos.
   * F2-2 (corregido): sin este límite, una respuesta perdida dejaba la promesa
   * pendiente para siempre y la interfaz mostraba "Optimizando…" indefinidamente.
   */
  var TIMEOUT_MS = 25000;

  /** Mapa de peticiones en vuelo: grupo_id → { payload, grupo, formato }. */
  var enVuelo = {};

  /** Último resultado fusionado de la ejecución completa. */
  var ultimoFusionado = null;

  /**
   * ¿Existe el puente de SketchUp (motor Ruby disponible)?
   * @returns {boolean}
   */
  function puenteSketchup() {
    return !!(Core && typeof Core.haySketchup === 'function' && Core.haySketchup('optimizarCorte'));
  }

  /**
   * ¿Existe el port de JS de Guillotine?
   * @returns {boolean}
   */
  function motorJs() {
    return !!(NS.Guillotine && typeof NS.Guillotine.pack === 'function');
  }

  /**
   * Guarda el resultado fusionado en AppState.corteOptimizado (aditivo).
   * @param {object} fusionado - Resultado de Core.fusionar.
   * @param {object} opciones  - Opciones usadas (trazabilidad).
   */
  function guardarEnEstado(fusionado, opciones) {
    var s = Core.estado ? Core.estado() : null;
    if (!s) return;
    s[ESTADO_CLAVE] = {
      ok: fusionado.ok,
      total_planchas: fusionado.total_planchas,
      m2_util: fusionado.m2_util,
      m2_bruta: fusionado.m2_bruta,
      merma_pct: fusionado.merma_pct,
      tableros: fusionado.tableros,
      piezas_no_cupieron: fusionado.piezas_no_cupieron,
      errores: fusionado.errores,
      grupos: fusionado.grupos,
      opciones: opciones,
      motor: puenteSketchup() ? 'ruby' : 'js',
      timestamp: (new Date()).toISOString()
    };
  }

  /**
   * Finaliza la ejecución una única vez: fusiona lo recibido, guarda el estado,
   * notifica a la interfaz y resuelve la promesa.
   * @param {object} ctx - Contexto de ejecución.
   */
  function finalizarEjecucion(ctx) {
    if (ctx.finalizado) return;
    ctx.finalizado = true;

    if (ctx.temporizador) {
      clearTimeout(ctx.temporizador);
      ctx.temporizador = null;
    }

    // Los grupos sin respuesta quedan registrados como error en Core.fusionar.
    var fusionado = Core.fusionar(ctx.grupos, ctx.resultados);
    ultimoFusionado = fusionado;
    guardarEnEstado(fusionado, ctx.opciones);

    // Limpieza de estado compartido (F2-2 y F2-6).
    enVuelo = {};
    NS.Optimizador._ctxActual = null;
    NS.Optimizador._ocupado = false;

    if (typeof NS.Optimizador._onCambio === 'function') {
      NS.Optimizador._onCambio(fusionado);
    }
    ctx.resolve(fusionado);
  }

  /**
   * Cierra la ejecución cuando ya no queda ninguna petición en vuelo.
   * F2-2 (corregido): se cierra por conteo Y por "sin pendientes", de modo que
   * una respuesta huérfana no deje la ejecución colgada para siempre.
   * @param {object} ctx - Contexto de ejecución.
   */
  function cerrarEjecucion(ctx) {
    ctx.completados += 1;
    // Solamente se cierra por "sin pendientes" cuando YA se lanzaron todas las
    // peticiones. Si no, en el camino JS (sincrono, grupo a grupo) se cerraria
    // la ejecucion tras el primer grupo dejando el resto sin calcular.
    var todosLanzados = ctx.lanzados >= ctx.esperados;
    var sinPendientes = todosLanzados && Object.keys(enVuelo).length === 0;
    if (ctx.completados < ctx.esperados && !sinPendientes) return;
    finalizarEjecucion(ctx);
  }

  /**
   * Dispara la optimización completa del despiece actual.
   * @param {object} [opciones]
   *   - {string}  veta        'estricta' (defecto, respeta cada pieza) | 'libre'.
   *   - {object}  formatoPorTipo  override manual {melamina:{largo,ancho}, mdf:{...}}.
   *   - {number}  refilado    mm (defecto 10).
   *   - {number}  kerf        mm (defecto 4).
   *   - {string}  estrategia  'longitudinal' (defecto) | 'transversal'.
   * @returns {Promise<object>} Resultado fusionado cuando TODAS las llamadas
   *                             terminen. Útil para UI asincrónicas.
   */
  function ejecutar(opciones) {
    opciones = opciones || {};

    if (!Core) {
      return Promise.reject(new Error('corte_optimizador: Core no disponible'));
    }
    // F2-6 (corregido): una sola ejecución a la vez. Sin este bloqueo, dos
    // clics seguidos se pisaban enVuelo, _ctxActual y ultimoFusionado.
    if (NS.Optimizador._ocupado) {
      return Promise.reject(new Error('Ya hay una optimización de corte en curso.'));
    }
    if (!puenteSketchup() && !motorJs()) {
      return Promise.reject(new Error(
        'corte_optimizador: no hay motor de optimización disponible ' +
        '(ni Ruby optimizarCorte ni port Guillotine JS)'
      ));
    }

    var piezas = Core.piezasActuales();
    if (!piezas.length) {
      return Promise.reject(new Error('No hay piezas de despiece para optimizar.'));
    }

    // 1) Aplica el modo de veta global.
    piezas = Core.aplicarVeta(piezas, opciones.veta || 'estricta');

    // 2) Agrupa por material + espesor + tipo.
    var grupos = Core.agrupar(piezas);

    // 3) Contexto de la ejecución.
    var ctx = {
      grupos: grupos,
      opciones: opciones,
      resultados: {},
      esperados: grupos.length,
      completados: 0,
      lanzados: 0,
      finalizado: false,
      temporizador: null,
      resolve: null,
      reject: null
    };

    var promesa = new Promise(function (resolve, reject) {
      ctx.resolve = resolve;
      ctx.reject = reject;
    });

    // F2-6: se marca la ejecución como en curso.
    NS.Optimizador._ocupado = true;

    // El contexto se expone ANTES de lanzar las peticiones para que
    // onCorteOptimizado lo encuentre siempre (F2-2).
    NS.Optimizador._ctxActual = ctx;

    // F2-2: límite de espera. Si el motor Ruby no responde, se cierra la
    // ejecución con los grupos que sí llegaron y los faltantes como error.
    ctx.temporizador = setTimeout(function () {
      finalizarEjecucion(ctx);
    }, TIMEOUT_MS);

    // 4) Lanza una llamada por grupo.
    grupos.forEach(function (grupo) {
      var formato = Core.formatoPara(
        grupo.material,
        grupo.espesor,
        (opciones.formatoPorTipo && opciones.formatoPorTipo[grupo.tipo]) || null
      );
      var payload = Core.payloadGrupo(grupo, formato, opciones);

      enVuelo[grupo.key] = { payload: payload, grupo: grupo, formato: formato };
      ctx.lanzados += 1;

      if (puenteSketchup()) {
        // Motor Ruby: delega y espera onCorteOptimizado(grupo.key).
        Core.invocarSketchup('optimizarCorte', [JSON.stringify(payload)]);
      } else {
        // Port JS: resolución síncrona.
        var res = NS.Guillotine.pack(payload);
        if (!res || res.ok !== true) {
          res = res || { ok: false, error: 'El port Guillotine no devolvió respuesta.' };
        }
        ctx.resultados[grupo.key] = res;
        delete enVuelo[grupo.key];
        cerrarEjecucion(ctx);
      }
    });

    // 5) Si no hay grupos (defensivo), cierra.
    if (grupos.length === 0) {
      cerrarEjecucion(ctx);
    }

    return promesa;
  }

  /**
   * Devuelve el último resultado fusionado (si existe).
   * @returns {object|null}
   */
  function ultimoResultado() {
    if (ultimoFusionado) return ultimoFusionado;
    var s = Core.estado ? Core.estado() : null;
    return (s && s[ESTADO_CLAVE]) ? s[ESTADO_CLAVE] : null;
  }

  /**
   * Punto de entrada del motor Ruby de SketchUp.
   * Ruby ejecuta: window.onCorteOptimizado(jsonString) donde jsonString es
   * la respuesta de GuillotinePacker.pack().
   *
   * El response de Ruby NO incluye grupo_id (ver plan §3.2), así que
   * identificamos el grupo por el payload guardado en enVuelo: la primera
   * pieza del tablero 0 coincide con la primera pieza del payload.
   *
   * @param {string|object} data - JSON (o objeto) de respuesta de Ruby.
   */
  function onCorteOptimizado(data) {
    var res = (typeof data === 'string') ? JSON.parse(data) : data;
    if (!res) return;

    var ctx = NS.Optimizador._ctxActual;
    if (!ctx) return; // No hay ejecución en vuelo.

    // Identifica el grupo por coincidencia de la primera pieza del payload.
    var primeraRes = (res.tableros && res.tableros[0] && res.tableros[0].piezas && res.tableros[0].piezas[0]) || null;
    var nombreRef = primeraRes ? primeraRes.nombre : null;
    var idRef = primeraRes ? primeraRes.id : null;

    var grupoId = null;
    Object.keys(enVuelo).forEach(function (k) {
      if (grupoId) return;
      var pend = enVuelo[k];
      if (!pend || !pend.payload || !pend.payload.piezas || !pend.payload.piezas.length) return;
      var p0 = pend.payload.piezas[0];
      if (nombreRef && p0.nombre === nombreRef) {
        grupoId = k;
      } else if (idRef && p0.id && String(p0.id) === String(idRef)) {
        grupoId = k;
      }
    });

    // Si no se pudo identificar por pieza, usa el único grupo pendiente.
    if (!grupoId) {
      var claves = Object.keys(enVuelo);
      if (claves.length === 1) {
        grupoId = claves[0];
      }
    }

    if (grupoId && enVuelo[grupoId]) {
      ctx.resultados[grupoId] = res;
      delete enVuelo[grupoId];
      cerrarEjecucion(ctx);
    } else {
      // Respuesta huérfana: se registra igualmente para trazabilidad.
      ctx.resultados['__huera_' + (Object.keys(ctx.resultados).length + 1)] = res;
    }
  }

  /**
   * Expositivo del módulo.
   */
  NS.Optimizador = {
    ejecutar: ejecutar,
    ultimoResultado: ultimoResultado,
    // Callback opcional para la UI (Fase 3).
    _onCambio: null,
    // Estado interno expuesto (F2-2/F2-6): ejecución en curso y contexto activo.
    _ocupado: false,
    _ctxActual: null,
    TIEMPO_MAX_MS: TIMEOUT_MS
  };

  // Handler global para Ruby (responder_js ejecuta window.onCorteOptimizado).
  window.onCorteOptimizado = onCorteOptimizado;
})();
