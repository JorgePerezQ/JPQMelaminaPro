/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_export.js
 * Descripción: Exportación SEPARADA del resultado de optimización (Fase 5).
 *
 *              No exporta el despiece: exporta las planchas ya calculadas.
 *              Formatos:
 *                - CSV de planchas (una fila por pieza colocada, con posición,
 *                  orden de corte y todos los cortes especiales).
 *                - CSV de resumen (planchas, piezas, m² y merma por material).
 *                - Excel XML Spreadsheet 2003 con dos hojas ("Planchas" y
 *                  "Resumen").
 *
 *              El contrato de columnas y el redondeo son IDÉNTICOS a
 *              optimizer/optimizacion_exporter.rb, de modo que la exportación
 *              desde la UI y desde SketchUp produce los mismos datos.
 *
 *              Módulo ADITIVO (Regla 3.5).
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});
  var Core = NS.Core;

  var ESTADO_CLAVE = 'corteOptimizado';

  var CABECERAS_PLANCHAS = [
    'Plancha', 'Material', 'Espesor (mm)', 'Largo plancha (mm)', 'Ancho plancha (mm)',
    'Orden corte', 'Pieza', 'ID', 'X (mm)', 'Y (mm)', 'Largo pieza (mm)', 'Ancho pieza (mm)',
    'Girada', 'Ranura', 'Herraje', 'Mecanizados', 'Luz LED', 'Puerta',
    'Aprovechamiento (%)', 'Merma (%)'
  ];

  var CABECERAS_RESUMEN = [
    'Material', 'Espesor (mm)', 'Planchas', 'Piezas', 'm2 util', 'm2 bruta', 'Merma (%)'
  ];

  /** Cabeceras del CSV del despiece (exportación independiente de las planchas). */
  var CABECERAS_DESPIECE = [
    'Item', 'Pieza', 'Modulo', 'Material', 'Espesor (mm)', 'Cantidad',
    'Largo bruto (mm)', 'Ancho bruto (mm)', 'Largo neto (mm)', 'Ancho neto (mm)',
    'Veta', 'Canto L1', 'Canto L2', 'Canto A1', 'Canto A2',
    'Ranura', 'Herraje', 'Mecanizados', 'Luz LED', 'Puerta'
  ];

  /* -------------------------------------------------------------------------- */
  /* Utilidades                                                                 */
  /* -------------------------------------------------------------------------- */

  function datos() {
    var s = Core && Core.estado ? Core.estado() : null;
    if (s && s[ESTADO_CLAVE] && s[ESTADO_CLAVE].tableros) return s[ESTADO_CLAVE];
    if (NS.Optimizador && typeof NS.Optimizador.ultimoResultado === 'function') {
      var r = NS.Optimizador.ultimoResultado();
      if (r && r.tableros) return r;
    }
    return null;
  }

  function num(valor, defecto) {
    var n = parseFloat(valor);
    return isNaN(n) ? (defecto === undefined ? 0 : defecto) : n;
  }

  function r2(valor) { return Math.round(valor * 100) / 100; }
  function r1(valor) { return Math.round(valor * 10) / 10; }

  /** Número con hasta dos decimales, sin ceros sobrantes (igual que Ruby). */
  function fmt(valor) {
    var n = num(valor, 0);
    var redondeado = Math.round(n * 100) / 100;
    if (redondeado === Math.trunc(redondeado)) return String(Math.trunc(redondeado));
    return redondeado.toFixed(2);
  }

  function texto(valor) {
    return (valor === undefined || valor === null) ? '' : String(valor);
  }

  function verdadero(valor) {
    return valor === true || String(valor).toLowerCase() === 'true' || String(valor) === '1';
  }

  function tableros(d) {
    return (d && Array.isArray(d.tableros)) ? d.tableros : [];
  }

  function piezas(t) {
    return (t && Array.isArray(t.piezas)) ? t.piezas : [];
  }

  function numeroPlancha(t, indice) {
    if (typeof t.numero_global === 'number') return t.numero_global;
    if (typeof t.numero === 'number') return t.numero;
    return indice + 1;
  }

  /**
   * Espesor del tablero. El packer Ruby no lo propaga en el tablero, asi que
   * se toma de la primera pieza (mismo criterio que el exportador Ruby).
   */
  function espesorTablero(t) {
    if (t && t.espesor !== undefined && t.espesor !== null) return num(t.espesor, 0);
    var lista = piezas(t);
    return lista.length ? num(lista[0].espesor, 0) : 0;
  }

  function fechaLocal() {
    var d = new Date();
    function dos(n) { return (n < 10 ? '0' : '') + n; }
    return dos(d.getDate()) + '/' + dos(d.getMonth() + 1) + '/' + d.getFullYear() +
      ' ' + dos(d.getHours()) + ':' + dos(d.getMinutes());
  }

  function marcaTiempo() {
    var d = new Date();
    function dos(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + dos(d.getMonth() + 1) + dos(d.getDate()) + '_' +
      dos(d.getHours()) + dos(d.getMinutes()) + dos(d.getSeconds());
  }

  function parseMecanizados(bruto) {
    if (!bruto) return [];
    if (Array.isArray(bruto)) return bruto;
    try {
      var v = JSON.parse(bruto);
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  /** Traduce el codigo de herraje a texto de taller (igual que la hoja). */
  function textoHerraje(p) {
    var codigo = String(p.tipo_herraje || '').toLowerCase();
    if (!codigo) return '';
    var mapa = {
      'puerta_corrediza': 'Puerta corrediza (riel doble)',
      'riel_corrediza_superior': 'Riel corrediza superior',
      'riel_corrediza_inferior': 'Riel corrediza inferior',
      'bisagra_batiente': 'Bisagra batiente',
      'piston_gas_superior': 'Piston a gas superior',
      'piston_gas_inverso': 'Piston a gas inverso',
      'corredera_telescopica': 'Corredera telescopica',
      'cajon_interno': 'Cajon interno'
    };
    return mapa[codigo] || p.tipo_herraje;
  }

  /** Etiqueta legible de mecanizados (idéntica a la del exportador Ruby). */
  function etiquetaMecanizados(p) {
    var lista = [];
    var ranura = texto(p.ranura);
    if (ranura && ranura !== 'Ninguna') lista.push('Ranura: ' + ranura);

    parseMecanizados(p.mecanizados).forEach(function (m) {
      if (!m || !m.tipo) return;
      lista.push(m.diametro ? (m.tipo + ' ' + m.diametro) : m.tipo);
    });

    if (verdadero(p.mecanizado_led)) lista.push('Luz LED');
    if (verdadero(p.es_puerta)) lista.push('Cazoletas 35');
    if (verdadero(p.rotada)) lista.push('Girada (veta libre)');
    return lista.join(' | ');
  }

  /* -------------------------------------------------------------------------- */
  /* CSV                                                                        */
  /* -------------------------------------------------------------------------- */

  function celdaCSV(valor, separador) {
    var s = texto(valor);
    // Ruby CSV escribe "" para los campos vacios; se replica para que la
    // exportacion desde la UI y desde SketchUp sea byte a byte identica.
    if (s === '') return '""';
    if (s.indexOf(separador) >= 0 || s.indexOf('"') >= 0 ||
        s.indexOf('\n') >= 0 || s.indexOf('\r') >= 0) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function lineaCSV(celdas, separador) {
    return celdas.map(function (c) { return celdaCSV(c, separador); }).join(separador) + '\r\n';
  }

  function construirCSVPlanchas(d, separador) {
    var sep = separador || ';';
    var salida = lineaCSV(CABECERAS_PLANCHAS, sep);

    tableros(d).forEach(function (t, i) {
      var numero = numeroPlancha(t, i);
      var material = texto(t.material);
      var espesor = espesorTablero(t);
      var largo = num(t.largo, 0);
      var ancho = num(t.ancho, 0);
      var aprov = num(t.aprovechamiento, 0);
      var merma = num(t.desperdicio_pct, 0);

      piezas(t).forEach(function (p) {
        salida += lineaCSV([
          fmt(numero),
          material,
          fmt(espesor),
          fmt(largo),
          fmt(ancho),
          fmt(num(p.orden_corte, 0)),
          texto(p.nombre),
          texto(p.id),
          fmt(num(p.x, 0)),
          fmt(num(p.y, 0)),
          fmt(num(p.w, 0)),
          fmt(num(p.h, 0)),
          verdadero(p.rotada) ? 'SI' : 'NO',
          texto(p.ranura),
          textoHerraje(p),
          etiquetaMecanizados(p),
          verdadero(p.mecanizado_led) ? 'SI' : 'NO',
          verdadero(p.es_puerta) ? 'SI' : 'NO',
          fmt(aprov),
          fmt(merma)
        ], sep);
      });
    });

    return salida;
  }

  function resumenPorMaterial(d) {
    var mapa = {};
    var orden = [];

    tableros(d).forEach(function (t) {
      var material = texto(t.material);
      var espesor = espesorTablero(t);
      var clave = material + '|' + espesor;
      if (!mapa[clave]) {
        mapa[clave] = {
          material: material, espesor: espesor, planchas: 0, piezas: 0,
          m2_util: 0, m2_bruta: 0
        };
        orden.push(clave);
      }
      var fila = mapa[clave];
      fila.planchas += 1;
      fila.piezas += piezas(t).length;
      fila.m2_util += num(t.area_piezas_m2, 0);
      fila.m2_bruta += (num(t.largo, 0) * num(t.ancho, 0)) / 1000000.0;
    });

    var detalle = orden.map(function (k) {
      var f = mapa[k];
      f.m2_util = r2(f.m2_util);
      f.m2_bruta = r2(f.m2_bruta);
      f.merma_pct = f.m2_bruta > 0 ? r1(((f.m2_bruta - f.m2_util) / f.m2_bruta) * 100.0) : 0;
      return f;
    });

    var total = { planchas: 0, piezas: 0, m2_util: 0, m2_bruta: 0 };
    detalle.forEach(function (f) {
      total.planchas += f.planchas;
      total.piezas += f.piezas;
      total.m2_util += f.m2_util;
      total.m2_bruta += f.m2_bruta;
    });
    total.m2_util = r2(total.m2_util);
    total.m2_bruta = r2(total.m2_bruta);
    total.merma_pct = total.m2_bruta > 0
      ? r1(((total.m2_bruta - total.m2_util) / total.m2_bruta) * 100.0) : 0;

    return { detalle: detalle, total: total };
  }

  /** Piezas del despiece actual (AppState.despieceActual). */
  function piezasDespiece() {
    var s = Core && Core.estado ? Core.estado() : null;
    return (s && Array.isArray(s.despieceActual)) ? s.despieceActual : [];
  }

  /**
   * CSV del despiece (independiente de la optimización de planchas).
   * @param {Array} piezas - Piezas de AppState.despieceActual.
   * @param {string} [separador] - Separador (por defecto ';').
   * @returns {string} CSV.
   */
  function construirCSVDespiece(piezas, separador) {
    var sep = separador || ';';
    var lista = Array.isArray(piezas) ? piezas : piezasDespiece();
    var salida = lineaCSV(CABECERAS_DESPIECE, sep);

    lista.forEach(function (p, i) {
      salida += lineaCSV([
        p.item || (i + 1),
        texto(p.pieza || p.nombre),
        texto(p.modulo),
        texto(p.material),
        fmt(num(p.espesor, 0)),
        fmt(num(p.cant || p.cantidad, 1)),
        fmt(num(p.largo_bruto, 0)),
        fmt(num(p.ancho_bruto, 0)),
        fmt(num(p.largo_neto, 0)),
        fmt(num(p.ancho_neto, 0)),
        texto(p.veta),
        texto(p.canto_L1),
        texto(p.canto_L2),
        texto(p.canto_A1),
        texto(p.canto_A2),
        texto(p.ranura),
        textoHerraje(p),
        etiquetaMecanizados(p),
        verdadero(p.mecanizado_led) ? 'SI' : 'NO',
        verdadero(p.es_puerta) ? 'SI' : 'NO'
      ], sep);
    });

    return salida;
  }

  function construirCSVResumen(d, separador) {
    var sep = separador || ';';
    var resumen = resumenPorMaterial(d);
    var salida = lineaCSV(CABECERAS_RESUMEN, sep);

    resumen.detalle.forEach(function (f) {
      salida += lineaCSV([
        f.material, fmt(f.espesor), fmt(f.planchas), fmt(f.piezas),
        fmt(f.m2_util), fmt(f.m2_bruta), fmt(f.merma_pct)
      ], sep);
    });

    var t = resumen.total;
    salida += lineaCSV([
      'TOTAL', '', fmt(t.planchas), fmt(t.piezas),
      fmt(t.m2_util), fmt(t.m2_bruta), fmt(t.merma_pct)
    ], sep);

    return salida;
  }

  /* -------------------------------------------------------------------------- */
  /* Excel XML Spreadsheet 2003                                                 */
  /* -------------------------------------------------------------------------- */

  function xmlEsc(valor) {
    // Se construyen las entidades con String.fromCharCode(38) para no depender
    // de entidades literales en el codigo fuente.
    var AMP = String.fromCharCode(38);
    return texto(valor)
      .replace(/&/g, AMP + 'amp;')
      .replace(/</g, AMP + 'lt;')
      .replace(/>/g, AMP + 'gt;')
      .replace(/"/g, AMP + 'quot;')
      .replace(/'/g, AMP + 'apos;');
  }

  function celdaTexto(valor) {
    return '<Cell ss:StyleID="DatoCentro"><Data ss:Type="String">' + xmlEsc(valor) + '</Data></Cell>';
  }

  function celdaNumero(valor, estilo) {
    return '<Cell ss:StyleID="' + (estilo || 'DatoNumero') + '"><Data ss:Type="Number">' +
      fmt(valor) + '</Data></Cell>';
  }

  function filasExcelPlanchas(d) {
    var filas = [];
    tableros(d).forEach(function (t, i) {
      var numero = numeroPlancha(t, i);
      var material = texto(t.material);
      var espesor = espesorTablero(t);
      var largo = num(t.largo, 0);
      var ancho = num(t.ancho, 0);
      var aprov = num(t.aprovechamiento, 0);
      var merma = num(t.desperdicio_pct, 0);

      piezas(t).forEach(function (p) {
        filas.push('<Row ss:Height="18">' +
          celdaNumero(numero) +
          celdaTexto(material) +
          celdaNumero(espesor) +
          celdaNumero(largo) +
          celdaNumero(ancho) +
          celdaNumero(num(p.orden_corte, 0)) +
          celdaTexto(p.nombre) +
          celdaTexto(p.id) +
          celdaNumero(num(p.x, 0)) +
          celdaNumero(num(p.y, 0)) +
          celdaNumero(num(p.w, 0)) +
          celdaNumero(num(p.h, 0)) +
          celdaTexto(verdadero(p.rotada) ? 'SI' : 'NO') +
          celdaTexto(p.ranura) +
          celdaTexto(textoHerraje(p)) +
          celdaTexto(etiquetaMecanizados(p)) +
          celdaTexto(verdadero(p.mecanizado_led) ? 'SI' : 'NO') +
          celdaTexto(verdadero(p.es_puerta) ? 'SI' : 'NO') +
          celdaNumero(aprov) +
          celdaNumero(merma) +
          '</Row>');
      });
    });
    return filas.join('\n      ');
  }

  function filasExcelResumen(resumen) {
    var filas = resumen.detalle.map(function (f) {
      return '<Row ss:Height="18">' +
        celdaTexto(f.material) +
        celdaNumero(f.espesor) +
        celdaNumero(f.planchas) +
        celdaNumero(f.piezas) +
        celdaNumero(f.m2_util) +
        celdaNumero(f.m2_bruta) +
        celdaNumero(f.merma_pct) +
        '</Row>';
    });

    var t = resumen.total;
    filas.push('<Row ss:Height="20">' +
      '<Cell ss:StyleID="TotalFila"><Data ss:Type="String">TOTAL</Data></Cell>' +
      '<Cell ss:StyleID="TotalFila"/>' +
      celdaNumero(t.planchas, 'TotalFila') +
      celdaNumero(t.piezas, 'TotalFila') +
      celdaNumero(t.m2_util, 'TotalFila') +
      celdaNumero(t.m2_bruta, 'TotalFila') +
      celdaNumero(t.merma_pct, 'TotalFila') +
      '</Row>');
    return filas.join('\n      ');
  }

  function construirExcel(d) {
    var resumen = resumenPorMaterial(d);
    var cabPlanchas = CABECERAS_PLANCHAS.map(function (c) {
      return '<Cell ss:StyleID="HeaderTabla"><Data ss:Type="String">' + xmlEsc(c) + '</Data></Cell>';
    }).join('\n      ');
    var cabResumen = CABECERAS_RESUMEN.map(function (c) {
      return '<Cell ss:StyleID="HeaderTabla"><Data ss:Type="String">' + xmlEsc(c) + '</Data></Cell>';
    }).join('\n      ');

    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n' +
      ' xmlns:o="urn:schemas-microsoft-com:office:office"\n' +
      ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n' +
      ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"\n' +
      ' xmlns:html="http://www.w3.org/TR/REC-html40">\n' +
      ' <Styles>\n' +
      '  <Style ss:ID="Default" ss:Name="Normal">\n' +
      '   <Alignment ss:Vertical="Center"/>\n' +
      '   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#000000"/>\n' +
      '  </Style>\n' +
      '  <Style ss:ID="Titulo">\n' +
      '   <Font ss:FontName="Calibri" ss:Size="15" ss:Bold="1" ss:Color="#1E3A8A"/>\n' +
      '  </Style>\n' +
      '  <Style ss:ID="Subtitulo">\n' +
      '   <Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#475569"/>\n' +
      '  </Style>\n' +
      '  <Style ss:ID="HeaderTabla">\n' +
      '   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>\n' +
      '   <Interior ss:Color="#2563EB" ss:Pattern="Solid"/>\n' +
      '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>\n' +
      '   <Borders>\n' +
      '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>\n' +
      '   </Borders>\n' +
      '  </Style>\n' +
      '  <Style ss:ID="DatoCentro">\n' +
      '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>\n' +
      '   <Borders>\n' +
      '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>\n' +
      '   </Borders>\n' +
      '  </Style>\n' +
      '  <Style ss:ID="DatoNumero">\n' +
      '   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>\n' +
      '   <NumberFormat ss:Format="#,##0.00"/>\n' +
      '   <Borders>\n' +
      '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>\n' +
      '   </Borders>\n' +
      '  </Style>\n' +
      '  <Style ss:ID="TotalFila">\n' +
      '   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#1E293B"/>\n' +
      '   <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>\n' +
      '  </Style>\n' +
      ' </Styles>\n' +
      ' <Worksheet ss:Name="Planchas">\n' +
      '  <Table>\n' +
      '   <Column ss:Width="55"/>\n' +
      '   <Column ss:Width="170"/>\n' +
      '   <Column ss:Width="60"/>\n' +
      '   <Column ss:Width="80"/>\n' +
      '   <Column ss:Width="80"/>\n' +
      '   <Column ss:Width="55"/>\n' +
      '   <Column ss:Width="150"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Column ss:Width="55"/>\n' +
      '   <Column ss:Width="55"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Column ss:Width="50"/>\n' +
      '   <Column ss:Width="90"/>\n' +
      '   <Column ss:Width="120"/>\n' +
      '   <Column ss:Width="150"/>\n' +
      '   <Column ss:Width="55"/>\n' +
      '   <Column ss:Width="55"/>\n' +
      '   <Column ss:Width="80"/>\n' +
      '   <Column ss:Width="60"/>\n' +
      '   <Row ss:Height="24">\n' +
      '    <Cell ss:MergeAcross="19" ss:StyleID="Titulo"><Data ss:Type="String">JPQMelaminaPro - Optimizacion de corte por plancha</Data></Cell>\n' +
      '   </Row>\n' +
      '   <Row ss:Height="16">\n' +
      '    <Cell ss:MergeAcross="19" ss:StyleID="Subtitulo"><Data ss:Type="String">' +
      xmlEsc(fechaLocal()) + ' | Planchas: ' + tableros(d).length +
      ' | m2 utiles: ' + fmt(resumen.total.m2_util) +
      ' | Merma: ' + fmt(resumen.total.merma_pct) + ' %</Data></Cell>\n' +
      '   </Row>\n' +
      '   <Row ss:Height="8"/>\n' +
      '   <Row ss:Height="20">\n      ' + cabPlanchas + '\n   </Row>\n' +
      '   ' + filasExcelPlanchas(d) + '\n' +
      '  </Table>\n' +
      ' </Worksheet>\n' +
      ' <Worksheet ss:Name="Resumen">\n' +
      '  <Table>\n' +
      '   <Column ss:Width="190"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Column ss:Width="80"/>\n' +
      '   <Column ss:Width="80"/>\n' +
      '   <Column ss:Width="70"/>\n' +
      '   <Row ss:Height="24">\n' +
      '    <Cell ss:MergeAcross="6" ss:StyleID="Titulo"><Data ss:Type="String">JPQMelaminaPro - Resumen de material</Data></Cell>\n' +
      '   </Row>\n' +
      '   <Row ss:Height="16">\n' +
      '    <Cell ss:MergeAcross="6" ss:StyleID="Subtitulo"><Data ss:Type="String">' +
      xmlEsc(fechaLocal()) + '</Data></Cell>\n' +
      '   </Row>\n' +
      '   <Row ss:Height="8"/>\n' +
      '   <Row ss:Height="20">\n      ' + cabResumen + '\n   </Row>\n' +
      '   ' + filasExcelResumen(resumen) + '\n' +
      '  </Table>\n' +
      ' </Worksheet>\n' +
      '</Workbook>\n';
  }

  /* -------------------------------------------------------------------------- */
  /* Entrega al usuario                                                         */
  /* -------------------------------------------------------------------------- */

  function notificar(mensaje, tipo) {
    var UI = window.JPQ_UI;
    if (UI && typeof UI.notificar === 'function') {
      UI.notificar(mensaje, tipo || 'info');
      return;
    }
    if (typeof window.mostrarNotificacion === 'function') {
      window.mostrarNotificacion(mensaje, tipo || 'info');
    }
  }

  function abrirConSketchup(tipo, contenido) {
    if (Core && typeof Core.haySketchup === 'function' && Core.haySketchup('exportarOptimizacion')) {
      Core.invocarSketchup('exportarOptimizacion', [tipo, contenido]);
      return true;
    }
    return false;
  }

  function descargar(nombre, contenido, mime) {
    try {
      var blob = new Blob([contenido], { type: mime + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombre;
      enlace.style.display = 'none';
      document.body.appendChild(enlace);
      enlace.click();
      setTimeout(function () {
        if (enlace.parentNode) enlace.parentNode.removeChild(enlace);
        URL.revokeObjectURL(url);
      }, 1500);
      return true;
    } catch (e) {
      if (window.console && console.error) console.error('[JPQ_CORTE] Descarga fallida:', e);
      return false;
    }
  }

  /**
   * Exporta el resultado de optimización actual.
   * @param {string} tipo - 'csv_planchas' | 'csv_resumen' | 'excel'.
   * @param {string} [separador] - Separador CSV (por defecto ';').
   * @returns {boolean} true si se entregó el archivo.
   */
  function exportar(tipo, separador) {
    var d = datos();
    if (!d || !tableros(d).length) {
      notificar('Calcula primero la optimizacion de corte.', 'warning');
      return false;
    }

    var contenido;
    var nombre;
    var mime;

    if (tipo === 'csv_resumen') {
      contenido = construirCSVResumen(d, separador);
      nombre = 'Optimizacion_Resumen_' + marcaTiempo() + '.csv';
      mime = 'text/csv';
    } else if (tipo === 'excel') {
      contenido = construirExcel(d);
      nombre = 'Optimizacion_Corte_' + marcaTiempo() + '.xls';
      mime = 'application/vnd.ms-excel';
    } else {
      contenido = construirCSVPlanchas(d, separador);
      nombre = 'Optimizacion_Planchas_' + marcaTiempo() + '.csv';
      mime = 'text/csv';
    }

    if (abrirConSketchup(tipo, contenido)) return true;

    // BOM para que Excel abra el CSV en UTF-8 sin romper acentos.
    var cuerpo = (tipo === 'excel') ? contenido : ('\uFEFF' + contenido);
    if (descargar(nombre, cuerpo, mime)) {
      notificar('Exportado: ' + nombre, 'success');
      return true;
    }

    notificar('No se pudo generar el archivo de exportacion.', 'error');
    return false;
  }

  /**
   * Exporta el despiece (no las planchas). Usa el exportador Ruby de SketchUp
   * cuando el puente existe; si no, genera el CSV en el navegador.
   * @param {string} tipo - 'csv' | 'excel'.
   * @returns {boolean} true si se entregó el archivo.
   */
  function exportarDespiece(tipo) {
    var piezas = piezasDespiece();
    if (!piezas.length) {
      notificar('No hay despiece extraido para exportar.', 'warning');
      return false;
    }

    if (Core && typeof Core.haySketchup === 'function' && Core.haySketchup('exportarArchivo')) {
      Core.invocarSketchup('exportarArchivo', [JSON.stringify({
        formato: (tipo === 'excel') ? 'excel' : 'csv',
        separador: ';'
      })]);
      return true;
    }

    if (tipo === 'excel') {
      notificar('El Excel del despiece requiere SketchUp. Se exporta el CSV equivalente.', 'info');
    }
    var csv = construirCSVDespiece(piezas, ';');
    var nombre = 'Despiece_' + marcaTiempo() + '.csv';
    if (descargar(nombre, '\uFEFF' + csv, 'text/csv')) {
      notificar('Exportado: ' + nombre, 'success');
      return true;
    }
    notificar('No se pudo generar el archivo de despiece.', 'error');
    return false;
  }

  NS.Export = {
    exportar: exportar,
    exportarDespiece: exportarDespiece,
    construirCSVPlanchas: construirCSVPlanchas,
    construirCSVResumen: construirCSVResumen,
    construirCSVDespiece: construirCSVDespiece,
    construirExcel: construirExcel,
    resumenPorMaterial: resumenPorMaterial,
    etiquetaMecanizados: etiquetaMecanizados,
    textoHerraje: textoHerraje,
    cabeceras: {
      planchas: CABECERAS_PLANCHAS,
      resumen: CABECERAS_RESUMEN,
      despiece: CABECERAS_DESPIECE
    }
  };

  // Receptor de SketchUp para la exportación del despiece (controller.rb).
  window.onArchivoExportado = function (data) {
    var ruta = (data && data.ruta) ? data.ruta : '';
    notificar(ruta ? ('Archivo exportado: ' + ruta) : 'Archivo exportado.', 'success');
  };
})();
