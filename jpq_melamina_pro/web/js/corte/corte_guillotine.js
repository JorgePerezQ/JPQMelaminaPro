/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_guillotine.js
 * Descripción: Port fiel a JavaScript del algoritmo real de optimización 2D
 *              Guillotine Bin Packing implementado en Ruby
 *              (optimizer/guillotine_packer.rb).
 *
 *              Permite calcular planchas y diagramas de corte también fuera de
 *              SketchUp, sin datos ficticios: es el mismo algoritmo, la misma
 *              heurística (First Fit Decreasing por área + Best Short Side Fit)
 *              y las mismas constantes de taller (kerf y refilado).
 *
 *              Contrato de entrada y salida idéntico al de Ruby, para que la
 *              interfaz no distinga entre el motor nativo y el port.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});

  /** Constantes de respaldo (idénticas a WorkshopConstants). */
  var C = {
    TABLERO_LARGO_POR_DEFECTO: 2750.0,
    TABLERO_ANCHO_POR_DEFECTO: 1830.0,
    KERF_SIERRA: 4.0,
    REFILADO_PERIMETRAL: 10.0,
    DIM_MINIMA_RECTANGULO: 50.0
  };

  /**
   * Convierte un valor a número con respaldo.
   * @param {*} valor - Valor de entrada.
   * @param {number} defecto - Respaldo si no es numérico.
   * @returns {number} Número resultante.
   */
  function num(valor, defecto) {
    var n = parseFloat(valor);
    return isNaN(n) ? defecto : n;
  }

  /**
   * Redondea a un decimal (equivalente a Float#round(1) de Ruby).
   * @param {number} v - Valor.
   * @returns {number} Valor redondeado.
   */
  function r1(v) {
    return Math.round(v * 10) / 10;
  }

  /**
   * Redondea a dos decimales (equivalente a Float#round(2) de Ruby).
   * @param {number} v - Valor.
   * @returns {number} Valor redondeado.
   */
  function r2(v) {
    return Math.round(v * 100) / 100;
  }

  /**
   * Divide el rectángulo libre restante con un corte de guillotina de lado a lado,
   * descontando el kerf de la sierra. Réplica exacta de
   * GuillotinePacker#dividir_rectangulo_guillotina.
   * @param {object} rect - Rectángulo libre {x, y, w, h}.
   * @param {number} w - Ancho ocupado por la pieza.
   * @param {number} h - Alto ocupado por la pieza.
   * @param {number} kerf - Espesor del disco de sierra.
   * @param {string} estrategia - 'longitudinal' | 'transversal'.
   * @param {Array} libres - Lista de rectángulos libres (se modifica).
   */
  function dividirRectanguloGuillotina(rect, w, h, kerf, estrategia, libres) {
    var sobranteX = rect.w - w - kerf;
    var sobranteY = rect.h - h - kerf;

    if (estrategia === 'longitudinal') {
      if (sobranteY > 0) {
        libres.push({ x: rect.x, y: rect.y + h + kerf, w: rect.w, h: sobranteY });
      }
      if (sobranteX > 0) {
        libres.push({ x: rect.x + w + kerf, y: rect.y, w: sobranteX, h: h });
      }
    } else {
      if (sobranteX > 0) {
        libres.push({ x: rect.x + w + kerf, y: rect.y, w: sobranteX, h: rect.h });
      }
      if (sobranteY > 0) {
        libres.push({ x: rect.x, y: rect.y + h + kerf, w: w, h: sobranteY });
      }
    }

    for (var i = libres.length - 1; i >= 0; i--) {
      if (libres[i].w < C.DIM_MINIMA_RECTANGULO || libres[i].h < C.DIM_MINIMA_RECTANGULO) {
        libres.splice(i, 1);
      }
    }
  }

  /**
   * Empaqueta las piezas de un material en planchas (réplica de optimizar_material).
   * @param {Array} piezas - Piezas expandidas (una entrada por unidad).
   * @param {number} tabLargo - Largo de la plancha.
   * @param {number} tabAncho - Ancho de la plancha.
   * @param {number} refilado - Refilado por borde.
   * @param {number} kerf - Kerf de sierra.
   * @param {string} estrategia - 'longitudinal' | 'transversal'.
   * @param {string} material - Material del grupo.
   * @returns {Array} Lista de tableros con piezas ubicadas.
   */
  function optimizarMaterial(piezas, tabLargo, tabAncho, refilado, kerf, estrategia, material) {
    var tableros = [];
    var pendientes = piezas.slice();
    var anchoUtil = tabLargo - (2 * refilado);
    var altoUtil = tabAncho - (2 * refilado);

    while (pendientes.length > 0) {
      var numero = tableros.length + 1;
      var libres = [{ x: refilado, y: refilado, w: anchoUtil, h: altoUtil }];
      var ubicadas = [];
      var quedan = [];
      var orden = 0;

      pendientes.forEach(function (pieza) {
        var mejorIdx = -1;
        var mejorSobrante = Infinity;
        var mejorRotacion = false;

        for (var idx = 0; idx < libres.length; idx++) {
          var rect = libres[idx];

          /* 1. Orientación normal. */
          if (pieza.w <= rect.w && pieza.h <= rect.h) {
            var sobrante = Math.min(rect.w - pieza.w, rect.h - pieza.h);
            if (sobrante < mejorSobrante) {
              mejorSobrante = sobrante;
              mejorIdx = idx;
              mejorRotacion = false;
            }
          }

          /* 2. Orientación rotada (solo si la veta es libre). */
          if (pieza.veta === 'libre' && pieza.h <= rect.w && pieza.w <= rect.h) {
            var sobranteRot = Math.min(rect.w - pieza.h, rect.h - pieza.w);
            if (sobranteRot < mejorSobrante) {
              mejorSobrante = sobranteRot;
              mejorIdx = idx;
              mejorRotacion = true;
            }
          }
        }

        if (mejorIdx >= 0) {
          var rectElegido = libres.splice(mejorIdx, 1)[0];
          var anchoP = mejorRotacion ? pieza.h : pieza.w;
          var altoP = mejorRotacion ? pieza.w : pieza.h;

          orden += 1;
          ubicadas.push({
            id: pieza.id,
            nombre: pieza.nombre,
            x: r1(rectElegido.x),
            y: r1(rectElegido.y),
            w: r1(anchoP),
            h: r1(altoP),
            rotada: mejorRotacion,
            orden_corte: orden,
            material: pieza.material,
            espesor: pieza.espesor,
            ranura: pieza.ranura,
            es_puerta: pieza.es_puerta,
            mecanizados: pieza.mecanizados,
            mecanizado_led: pieza.mecanizado_led,
            tipo_herraje: pieza.tipo_herraje,
            lado_bisagra: pieza.lado_bisagra
          });

          dividirRectanguloGuillotina(rectElegido, anchoP, altoP, kerf, estrategia, libres);
        } else {
          quedan.push(pieza);
        }
      });

      var areaPiezas = 0;
      ubicadas.forEach(function (p) { areaPiezas += (p.w * p.h) / 1000000.0; });
      var areaTablero = (tabLargo * tabAncho) / 1000000.0;
      var aprovechamiento = r1((areaPiezas / areaTablero) * 100.0);

      /* D1 (corregido): si ninguna pieza pudo entrar en una plancha nueva
       * vacía, se detiene el bucle ANTES de registrar el tablero. Antes se
       * añadía el tablero vacío y luego se rompía, lo que inflaba el conteo de
       * planchas y la merma reportada (mismo defecto heredado del packer Ruby). */
      if (ubicadas.length === 0) {
        if (window.console && console.warn) {
          console.warn('[JPQ_CORTE] La pieza "' + (pendientes[0] && pendientes[0].nombre) + '" excede la plancha útil.');
        }
        break;
      }

      tableros.push({
        numero: numero,
        material: material,
        largo: tabLargo,
        ancho: tabAncho,
        refilado: refilado,
        kerf: kerf,
        piezas: ubicadas,
        area_piezas_m2: r2(areaPiezas),
        aprovechamiento: aprovechamiento,
        desperdicio_pct: r1(100.0 - aprovechamiento)
      });

      pendientes = quedan;
    }

    return tableros;
  }

  var Guillotine = {

    /**
     * Distribuye una lista de piezas en planchas comerciales.
     * Contrato idéntico a GuillotinePacker.pack de Ruby.
     * @param {object} params - {piezas, tablero_largo, tablero_ancho, refilado, kerf, estrategia_corte}.
     * @returns {object} {ok, total_tableros, superficie_total_m2, superficie_util_m2, desperdicio_total_pct, tableros, piezas_no_cupieron}.
     */
    pack: function (params) {
      params = params || {};
      var entrada = params.piezas || [];
      if (!entrada.length) {
        return { ok: false, error: 'No hay piezas de carpintería para optimizar.' };
      }

      var tabLargo = num(params.tablero_largo, C.TABLERO_LARGO_POR_DEFECTO);
      var tabAncho = num(params.tablero_ancho, C.TABLERO_ANCHO_POR_DEFECTO);
      var refilado = num(params.refilado, C.REFILADO_PERIMETRAL);
      var kerf = num(params.kerf, C.KERF_SIERRA);
      var estrategia = params.estrategia_corte || 'longitudinal';

      /* Expandir piezas según su cantidad (una entrada por unidad física). */
      var expandidas = [];
      entrada.forEach(function (p) {
        /* F1-3 (corregido): cantidad inválida o menor a 1 se satura a 1, igual
         * que el packer Ruby ([(cantidad||1).to_i, 1].max). Antes, una cantidad
         * no numérica producía NaN y la pieza desaparecía en el port a JS. */
        var cantCruda = parseInt(p.cantidad, 10);
        var cant = (isNaN(cantCruda) || cantCruda < 1) ? 1 : cantCruda;
        for (var i = 0; i < cant; i++) {
          expandidas.push({
            id: (p.id || 'PZ') + '-' + (i + 1),
            nombre: p.nombre || ('Pieza ' + (p.item_numero || '')),
            w: num(p.largo_neto || p.largo_bruto, 0),
            h: num(p.ancho_neto || p.ancho_bruto, 0),
            material: p.material || 'Melamina 18mm',
            veta: p.veta || 'longitudinal',
            espesor: num(p.espesor, 0),
            ranura: p.ranura || 'Ninguna',
            es_puerta: (p.es_puerta === true || p.es_puerta === 'true'),
            mecanizados: p.mecanizados || '[]',
            mecanizado_led: p.mecanizado_led || '',
            tipo_herraje: p.tipo_herraje || '',
            lado_bisagra: p.lado_bisagra || ''
          });
        }
      });

      /* First Fit Decreasing por área (igual que Ruby).
       * F1-4 (corregido): desempate determinista por id. Sin él, dos piezas de
       * área idéntica podían ordenarse distinto en Ruby y en JS, produciendo
       * layouts (y a veces conteos de planchas) distintos entre motores. */
      expandidas.sort(function (a, b) {
        var dif = (b.w * b.h) - (a.w * a.h);
        if (dif !== 0) return dif;
        var ia = String(a.id);
        var ib = String(b.id);
        return ia < ib ? -1 : (ia > ib ? 1 : 0);
      });

      /* Agrupar por material conservando el orden de aparición. */
      var porMaterial = {};
      var ordenMateriales = [];
      expandidas.forEach(function (p) {
        if (!porMaterial[p.material]) {
          porMaterial[p.material] = [];
          ordenMateriales.push(p.material);
        }
        porMaterial[p.material].push(p);
      });

      var tablerosTotales = [];
      ordenMateriales.forEach(function (material) {
        tablerosTotales = tablerosTotales.concat(
          optimizarMaterial(porMaterial[material], tabLargo, tabAncho, refilado, kerf, estrategia, material)
        );
      });

      /* Renumerar planchas de forma global (1..N) tras unir materiales. */
      tablerosTotales.forEach(function (t, i) { t.numero = i + 1; });

      var superficieUtil = 0;
      tablerosTotales.forEach(function (t) { superficieUtil += t.area_piezas_m2; });
      var superficieBruta = tablerosTotales.length * ((tabLargo * tabAncho) / 1000000.0);
      var desperdicio = superficieBruta > 0
        ? r1(((superficieBruta - superficieUtil) / superficieBruta) * 100.0)
        : 0.0;

      /* Piezas que no cupieron (comparación por id, igual que Ruby). */
      var idsUbicados = {};
      tablerosTotales.forEach(function (t) {
        (t.piezas || []).forEach(function (pz) { idsUbicados[pz.id] = true; });
      });
      var noCupieron = expandidas.filter(function (pz) { return !idsUbicados[pz.id]; }).map(function (pz) {
        return {
          id: pz.id,
          nombre: pz.nombre,
          w: pz.w,
          h: pz.h,
          material: pz.material,
          espesor: pz.espesor,
          ranura: pz.ranura,
          motivo: 'No cabe en la plancha útil con la veta indicada'
        };
      });

      return {
        ok: true,
        total_tableros: tablerosTotales.length,
        superficie_total_m2: r2(superficieBruta),
        superficie_util_m2: r2(superficieUtil),
        desperdicio_total_pct: desperdicio,
        tableros: tablerosTotales,
        piezas_no_cupieron: noCupieron
      };
    },

    /** Constantes expuestas para pruebas y para la UI. */
    constantes: C
  };

  NS.Guillotine = Guillotine;
})();
