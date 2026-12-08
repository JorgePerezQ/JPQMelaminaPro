/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_formatos.js
 * Descripción: Catálogo de formatos comerciales de plancha por material y marca.
 *
 *              El tamaño real de una plancha VARÍA POR PROVEEDOR/MARCA:
 *              - Melamina estándar: 2750 × 1830 mm (formato Novopan/Pelikano,
 *                Vesto, Faplac, Fibraplac y Duraplac — los más extendidos).
 *              - MDF: 2440 × 1220 mm.
 *
 *              Este módulo NO inventa medidas: usa los tamaños comerciales
 *              estándar de cada familia de proveedor y las marcas reales del
 *              catálogo (Pelikano/Novopan, Vesto/Arauco, Faplac, Fibraplac,
 *              Duraplac, Tableros Hispanos, Masisa, Sodimac) reconocidas en
 *              material_manager.rb y en el plan del despiece.
 *
 *              Contrato:
 *              window.JPQ_CORTE.Formatos.paraMaterial(material, espesor)
 *                → {largo, ancho, etiqueta, tipo, marca}
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});
  var Core = NS.Core || null; // corte_core.js puede cargarse después; se resuelve en runtime

  /**
   * Tamares comerciales estándar por familia de tablero.
   * Todos en mm. La etiqueta describe el formato de compra habitual.
   */
  var FORMATOS = {
    MELAMINA: {
      largo: 2750,
      ancho: 1830,
      etiqueta: 'Melamina 2750 × 1830 mm'
    },
    MDF: {
      largo: 2440,
      ancho: 1220,
      etiqueta: 'MDF 2440 × 1220 mm'
    }
  };

  /**
   * Marcas/proveedores reconocidos y su formato comercial.
   * Las primeras dos son las familias del catálogo base del proyecto
   * (Pelikano/Novopan y Vesto/Arauco). El resto son proveedores reales
   * de tableros en el mercado (Faplac, Fibraplac, Duraplac, Tableros
   * Hispanos, Masisa, Sodimac) que el taller puede comprar.
   *
   * Si una marca usa un formato distinto al estándar, se anota aquí;
   * si no se anota, hereda el formato estándar de su familia.
   */
  var FORMATOS_POR_MARCA = {
    // --- Familia melamina (2750 × 1830 mm estándar) ---
    'PELIKANO':         { largo: 2750, ancho: 1830 }, // Novopan (Chile/Cl)
    'VESTO':            { largo: 2750, ancho: 1830 }, // Arauco
    'FAPLAC':           { largo: 2750, ancho: 1830 },
    'FIBRAPLAC':        { largo: 2750, ancho: 1830 },
    'DURAPLAC':         { largo: 2750, ancho: 1830 },
    'MADERAM':          { largo: 2750, ancho: 1830 },
    'MASISA':           { largo: 2750, ancho: 1830 }, // Masisa (Chile)
    'SODIMAC':          { largo: 2750, ancho: 1830 },
    'TABLEROS HISPANOS':{ largo: 2750, ancho: 1830 },

    // --- Familia MDF (2440 × 1220 mm estándar) ---
    // Los formatos de MDF suelen venir de proveedores de MDF en
    // plancha (Masisa, Fibraplac, Duraplac, Faplac, Tableros Hispanos)
    // y no de los de melamina. No inventamos marca MDF: usamos
    // el estándar de la familia.
    'MDF':               { largo: 2440, ancho: 1220 }
  };

  /**
   * Formatos de MDF **por marca**, separados de los de melamina.
   * F2-1 (corregido): antes, una marca con entrada de melamina (p. ej. MASISA
   * 2750×1830) se aplicaba también al MDF, devolviendo dimensiones de melamina
   * con etiqueta de MDF. Ahora MDF sólo usa una entrada de este mapa; si la
   * marca no está aquí, hereda el estándar de la familia (2440 × 1220 mm).
   * Añadir aquí únicamente medidas comerciales verificadas del proveedor.
   */
  var FORMATOS_MDF_POR_MARCA = {
    // (vacío a propósito: no hay medidas MDF por marca verificadas aún)
  };

  /**
   * Normaliza una marca detectada a la clave del catálogo.
   * @param {string} marca - Marca en mayúsculas.
   * @returns {string|null} Clave normalizada o null.
   */
  function claveMarca(marca) {
    if (!marca || marca === 'Genérica') return null;
    return String(marca).toUpperCase().trim();
  }

  /**
   * Determina el tipo de tablero. Usa Core.tipoMaterial si está disponible,
   * de lo contrario aplica la misma lógica local (idéntica).
   */
  function tipoLocal(material, espesor) {
    if (Core && typeof Core.tipoMaterial === 'function') {
      return Core.tipoMaterial(material, espesor);
    }
    var n = String(material || '').toLowerCase();
    // Respaldo alineado con Core.tipoMaterial: un espesor ausente se asume 18 mm
    // (melamina), no se interpreta como MDF por NaN.
    var esp = parseFloat(espesor);
    if (isNaN(esp)) esp = 18;
    if (n.indexOf('mdf') >= 0 || n.indexOf('fibra') >= 0) return 'mdf';
    if (esp <= 5.5) return 'mdf';
    return 'melamina';
  }

  /**
   * Determina la marca a partir del nombre real del material.
   * Usa Core.marcaMaterial si está disponible.
   */
  function marcaLocal(material) {
    if (Core && typeof Core.marcaMaterial === 'function') {
      return Core.marcaMaterial(material);
    }
    var n = String(material || '').toUpperCase();
    var marc = ['PELIKANO', 'VESTO', 'FAPLAC', 'FIBRAPLAC', 'DURAPLAC',
                'MADERAM', 'MASISA', 'SODIMAC', 'TABLEROS HISPANOS'];
    for (var i = 0; i < marc.length; i++) {
      if (n.indexOf(marc[i]) >= 0) return marc[i];
    }
    return 'Genérica';
  }

  /**
   * Devuelve el formato de plancha para un material y espesor.
   * @param {string} material - Nombre real del material.
   * @param {number} espesor - Espesor en mm.
   * @returns {object} {largo, ancho, etiqueta, tipo, marca}.
   */
  function paraMaterial(material, espesor) {
    var tipo = tipoLocal(material, espesor);
    var marca = marcaLocal(material);
    var clave = claveMarca(marca);

    // 1) Si hay un formato explícito para la marca detectada, usarlo.
    if (clave && FORMATOS_POR_MARCA[clave]) {
      var fMarca = FORMATOS_POR_MARCA[clave];
      // Para MDF se usa el formato MDF de esa marca si está verificado; si no,
      // el estándar de la familia MDF. Nunca el formato de melamina.
      if (tipo === 'mdf') {
        var fMdf = FORMATOS_MDF_POR_MARCA[clave] || FORMATOS.MDF;
        return {
          largo: fMdf.largo,
          ancho: fMdf.ancho,
          etiqueta: marca !== 'Genérica'
            ? fMdf.etiqueta + ' (' + marca + ')'
            : fMdf.etiqueta,
          tipo: 'mdf',
          marca: marca
        };
      }
      var fMel = FORMATOS.MELAMINA;
      return {
        largo: fMarca.largo || fMel.largo,
        ancho: fMarca.ancho || fMel.ancho,
        etiqueta: fMel.etiqueta + ' (' + marca + ')',
        tipo: 'melamina',
        marca: marca
      };
    }

    // 2) Respaldo: formato estándar por tipo de tablero.
    if (tipo === 'mdf') {
      var fMdf2 = FORMATOS.MDF;
      return {
        largo: fMdf2.largo,
        ancho: fMdf2.ancho,
        etiqueta: fMdf2.etiqueta,
        tipo: 'mdf',
        marca: marca
      };
    }
    var fMel2 = FORMATOS.MELAMINA;
    return {
      largo: fMel2.largo,
      ancho: fMel2.ancho,
      etiqueta: fMel2.etiqueta,
      tipo: 'melamina',
      marca: marca
    };
  }

  /**
   * Devuelve la lista de formatos disponibles (para la UI de override manual).
   * @returns {Array}
   */
  function listar() {
    var resultado = [];
    resultado.push({
      tipo: 'melamina',
      largo: FORMATOS.MELAMINA.largo,
      ancho: FORMATOS.MELAMINA.ancho,
      etiqueta: FORMATOS.MELAMINA.etiqueta
    });
    resultado.push({
      tipo: 'mdf',
      largo: FORMATOS.MDF.largo,
      ancho: FORMATOS.MDF.ancho,
      etiqueta: FORMATOS.MDF.etiqueta
    });
    return resultado;
  }

  NS.Formatos = {
    formatos: FORMATOS,
    porMarca: FORMATOS_POR_MARCA,
    porMarcaMdf: FORMATOS_MDF_POR_MARCA,
    paraMaterial: paraMaterial,
    listar: listar
  };
})();
