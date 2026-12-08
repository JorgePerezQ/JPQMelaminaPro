/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_core.js
 * Descripción: Núcleo de la capa de despiece y optimización.
 *              Normaliza las piezas reales del despiece (AppState.despieceActual),
 *              detecta tipo de material y marca, agrupa por material + espesor,
 *              construye los payloads por plancha y fusiona las respuestas de
 *              optimización en un único resultado para la interfaz.
 *
 *              No contiene datos ficticios: todo sale del despiece real extraído
 *              por Ruby o generado por el estimador paramétrico existente.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});

  /** Constantes de cálculo (idénticas a las reglas de taller). */
  var C = {
    REFILADO_MM: 10,
    KERF_MM: 4,
    ESTRATEGIA: 'longitudinal',
    ESPESOR_MDF_MAX: 5.5,
    // Formatos de respaldo (idénticos a WorkshopConstants de Ruby).
    TABLERO_MELAMINA_LARGO_MM: 2750,
    TABLERO_MELAMINA_ANCHO_MM: 1830,
    TABLERO_MDF_LARGO_MM: 2440,
    TABLERO_MDF_ANCHO_MM: 1220,
    // F2-4 (corregido): la lista incluye TODAS las marcas con formato propio en
    // corte_formatos.js (antes faltaban MADERAM, MASISA y SODIMAC y esas
    // planchas se reportaban como 'Genérica').
    MARCAS_CONOCIDAS: ['PELIKANO', 'VESTO', 'FAPLAC', 'FIBRAPLAC', 'DURAPLAC',
                       'MADERAM', 'MASISA', 'SODIMAC', 'TABLEROS HISPANOS']
  };

  /**
   * Devuelve el estado central de la aplicación.
   * @returns {object|null} AppState o null si app.js no está cargado.
   */
  function estado() {
    if (window.AppState) return window.AppState;
    try {
      return (typeof AppState !== 'undefined') ? AppState : null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Convierte un valor a número con respaldo.
   * @param {*} v - Valor.
   * @param {number} d - Respaldo.
   * @returns {number} Número.
   */
  function num(v, d) {
    var n = parseFloat(v);
    return isNaN(n) ? d : n;
  }

  /**
   * Redondea a un decimal.
   * @param {number} v - Valor.
   * @returns {number} Valor redondeado.
   */
  function r1(v) { return Math.round(v * 10) / 10; }

  /**
   * Redondea a dos decimales.
   * @param {number} v - Valor.
   * @returns {number} Valor redondeado.
   */
  function r2(v) { return Math.round(v * 100) / 100; }

  /**
   * Determina el tipo de tablero de una pieza.
   * @param {string} material - Nombre del material.
   * @param {number} espesor - Espesor en mm.
   * @returns {string} 'mdf' | 'melamina'.
   */
  function tipoMaterial(material, espesor) {
    var n = String(material || '').toLowerCase();
    if (n.indexOf('mdf') >= 0 || n.indexOf('fibra') >= 0) return 'mdf';
    if (num(espesor, 18) <= C.ESPESOR_MDF_MAX) return 'mdf';
    return 'melamina';
  }

  /**
   * Detecta la marca/proveedor a partir del nombre real del material.
   * @param {string} material - Nombre del material.
   * @returns {string} Marca detectada o 'Genérica'.
   */
  function marcaMaterial(material) {
    var n = String(material || '').toUpperCase();
    for (var i = 0; i < C.MARCAS_CONOCIDAS.length; i++) {
      if (n.indexOf(C.MARCAS_CONOCIDAS[i]) >= 0) return C.MARCAS_CONOCIDAS[i];
    }
    return 'Genérica';
  }

  /**
   * Resuelve el formato de plancha para una pieza.
   * @param {string} material - Material real de la pieza.
   * @param {number} espesor - Espesor en mm.
   * @param {object} [override] - Formato manual {largo, ancho} elegido en la UI.
   * @returns {object} {largo, ancho, etiqueta, tipo, marca}.
   */
  function formatoPara(material, espesor, override) {
    if (override && num(override.largo, 0) > 0 && num(override.ancho, 0) > 0) {
      return {
        largo: num(override.largo, 0),
        ancho: num(override.ancho, 0),
        etiqueta: 'Personalizado ' + Math.round(override.largo) + ' × ' + Math.round(override.ancho),
        tipo: tipoMaterial(material, espesor),
        marca: 'Personalizado'
      };
    }
    // F2-5 (corregido): guardia defensiva. Si corte_formatos.js no estuviera
    // cargado, antes se lanzaba TypeError y se perdía toda la optimización.
    if (NS.Formatos && typeof NS.Formatos.paraMaterial === 'function') {
      return NS.Formatos.paraMaterial(material, espesor);
    }
    var esMdf = tipoMaterial(material, espesor) === 'mdf';
    var largoBase = esMdf ? C.TABLERO_MDF_LARGO_MM : C.TABLERO_MELAMINA_LARGO_MM;
    var anchoBase = esMdf ? C.TABLERO_MDF_ANCHO_MM : C.TABLERO_MELAMINA_ANCHO_MM;
    return {
      largo: largoBase,
      ancho: anchoBase,
      etiqueta: (esMdf ? 'MDF ' : 'Melamina ') + largoBase + ' × ' + anchoBase + ' mm',
      tipo: esMdf ? 'mdf' : 'melamina',
      marca: marcaMaterial(material)
    };
  }

  /**
   * Normaliza una pieza del despiece al contrato de optimización.
   * @param {object} p - Pieza de AppState.despieceActual.
   * @param {number} idx - Índice de la pieza.
   * @returns {object} Pieza normalizada.
   */
  function normalizarPieza(p, idx) {
    return {
      id: p.id || ('PZ-' + (p.item || (idx + 1))),
      nombre: p.pieza || p.nombre || ('Pieza ' + (idx + 1)),
      modulo: p.modulo || '',
      material: p.material || 'Melamina 18mm',
      espesor: num(p.espesor, 18),
      largo_bruto: num(p.largo_bruto, num(p.largo_neto, 0)),
      ancho_bruto: num(p.ancho_bruto, num(p.ancho_neto, 0)),
      largo_neto: num(p.largo_neto, num(p.largo_bruto, 0)),
      ancho_neto: num(p.ancho_neto, num(p.ancho_bruto, 0)),
      cantidad: Math.max(1, parseInt(p.cant || p.cantidad || 1, 10)),
      veta: p.veta || 'longitudinal',
      es_puerta: (p.es_puerta === true || /puerta/i.test(p.pieza || p.nombre || '')),
      ranura: p.ranura || 'Ninguna',
      mecanizados: p.mecanizados || '[]',
      mecanizado_led: p.mecanizado_led || '',
      tipo_herraje: p.tipo_herraje || p.Tipo_Herraje || '',
      lado_bisagra: p.lado_bisagra || p.Lado_Bisagra || '',
      canto_L1: p.canto_L1 || '0.0',
      canto_L2: p.canto_L2 || '0.0',
      canto_A1: p.canto_A1 || '0.0',
      canto_A2: p.canto_A2 || '0.0',
      color_tapacanto: p.color_tapacanto || ''
    };
  }

  /**
   * Aplica el modo de veta global a todas las piezas.
   * @param {Array} piezas - Piezas normalizadas.
   * @param {string} modo - 'estricta' (respeta la pieza) | 'libre' (permite girar).
   * @returns {Array} Nuevas piezas con la veta aplicada.
   */
  function aplicarVeta(piezas, modo) {
    return piezas.map(function (p) {
      var copia = Object.assign({}, p);
      copia.veta = (modo === 'libre') ? 'libre' : (p.veta || 'longitudinal');
      return copia;
    });
  }

  /**
   * Agrupa las piezas por material + espesor + tipo de tablero.
   * @param {Array} piezas - Piezas normalizadas.
   * @returns {Array} Grupos {key, material, espesor, tipo, piezas}.
   */
  function agrupar(piezas) {
    var mapa = {};
    var orden = [];

    piezas.forEach(function (p) {
      var tipo = tipoMaterial(p.material, p.espesor);
      var key = p.material + '|' + p.espesor + '|' + tipo;
      if (!mapa[key]) {
        mapa[key] = { key: key, material: p.material, espesor: p.espesor, tipo: tipo, piezas: [] };
        orden.push(key);
      }
      mapa[key].piezas.push(p);
    });

    return orden.map(function (k) { return mapa[k]; });
  }

  /**
   * Construye el payload de una llamada de optimización.
   * @param {object} grupo - Grupo de piezas.
   * @param {object} formato - Formato de plancha resuelto.
   * @param {object} opciones - {refilado, kerf, estrategia}.
   * @returns {object} Payload listo para Ruby o para el port JS.
   */
  function payloadGrupo(grupo, formato, opciones) {
    return {
      grupo_id: grupo.key,
      tablero_largo: num(formato.largo, 0),
      tablero_ancho: num(formato.ancho, 0),
      refilado: num(opciones.refilado, C.REFILADO_MM),
      kerf: num(opciones.kerf, C.KERF_MM),
      estrategia_corte: opciones.estrategia || C.ESTRATEGIA,
      piezas: grupo.piezas.map(function (p) {
        return {
          id: p.id,
          nombre: p.nombre,
          material: p.material,
          espesor: p.espesor,
          largo_neto: p.largo_neto || p.largo_bruto,
          ancho_neto: p.ancho_neto || p.ancho_bruto,
          cantidad: p.cantidad,
          veta: p.veta,
          ranura: p.ranura,
          es_puerta: p.es_puerta,
          mecanizados: p.mecanizados,
          mecanizado_led: p.mecanizado_led,
          tipo_herraje: p.tipo_herraje,
          lado_bisagra: p.lado_bisagra
        };
      })
    };
  }

  /**
   * Fusiona los resultados por grupo en un resultado único.
   * @param {Array} grupos - Grupos calculados.
   * @param {object} resultados - Mapa key → respuesta de optimización.
   * @returns {object} Resultado fusionado.
   */
  function fusionar(grupos, resultados) {
    var tableros = [];
    var noCupieron = [];
    var errores = [];

    grupos.forEach(function (g) {
      var res = resultados[g.key];
      if (!res || !res.ok) {
        errores.push({ grupo: g.key, mensaje: (res && res.error) ? res.error : 'Sin respuesta de optimización' });
        return;
      }

      (res.tableros || []).forEach(function (t) {
        var copia = Object.assign({}, t);
        copia.grupo_id = g.key;
        copia.tipo = g.tipo;
        copia.espesor = g.espesor;
        copia.formato = { largo: t.largo, ancho: t.ancho };
        tableros.push(copia);
      });

      (res.piezas_no_cupieron || []).forEach(function (p) {
        noCupieron.push(p);
      });
    });

    tableros.forEach(function (t, i) { t.numero_global = i + 1; });

    var util = 0;
    var bruta = 0;
    tableros.forEach(function (t) {
      util += num(t.area_piezas_m2, 0);
      bruta += (num(t.largo, 0) * num(t.ancho, 0)) / 1000000.0;
    });

    var merma = bruta > 0 ? r1(((bruta - util) / bruta) * 100.0) : 0;

    return {
      ok: errores.length === 0,
      total_planchas: tableros.length,
      m2_util: r2(util),
      m2_bruta: r2(bruta),
      merma_pct: merma,
      tableros: tableros,
      piezas_no_cupieron: noCupieron,
      errores: errores,
      grupos: grupos
    };
  }

  /**
   * Devuelve las piezas actuales del despiece normalizadas.
   * @returns {Array} Piezas normalizadas.
   */
  /**
   * ¿Está disponible un callback de SketchUp?
   * SketchUp inyecta `window.sketchup.<callback>` en el HtmlDialog; algunas
   * versiones/envoltorios exponen además `window.callSketchup` o la función
   * global directa. Se aceptan las tres formas.
   * @param {string} nombre - Nombre del callback (p. ej. 'optimizarCorte').
   * @returns {boolean}
   */
  function haySketchup(nombre) {
    if (window.sketchup && typeof window.sketchup[nombre] === 'function') return true;
    if (typeof window.callSketchup === 'function') return true;
    return typeof window[nombre] === 'function';
  }

  /**
   * Invoca un callback de SketchUp con la forma disponible.
   * @param {string} nombre - Nombre del callback.
   * @param {Array} [args] - Argumentos.
   * @returns {*} Resultado del callback o undefined.
   */
  function invocarSketchup(nombre, args) {
    var lista = args || [];
    if (window.sketchup && typeof window.sketchup[nombre] === 'function') {
      return window.sketchup[nombre].apply(window.sketchup, lista);
    }
    if (typeof window.callSketchup === 'function') {
      return window.callSketchup.apply(null, [nombre].concat(lista));
    }
    if (typeof window[nombre] === 'function') {
      return window[nombre].apply(null, lista);
    }
    return undefined;
  }

  function piezasActuales() {
    var s = estado();
    var lista = (s && Array.isArray(s.despieceActual)) ? s.despieceActual : [];
    return lista.map(normalizarPieza).filter(function (p) {
      return p.largo_neto > 0 && p.ancho_neto > 0;
    });
  }

  NS.Core = {
    constantes: C,
    estado: estado,
    haySketchup: haySketchup,
    invocarSketchup: invocarSketchup,
    num: num,
    tipoMaterial: tipoMaterial,
    marcaMaterial: marcaMaterial,
    formatoPara: formatoPara,
    normalizarPieza: normalizarPieza,
    aplicarVeta: aplicarVeta,
    agrupar: agrupar,
    payloadGrupo: payloadGrupo,
    fusionar: fusionar,
    piezasActuales: piezasActuales
  };
})();
