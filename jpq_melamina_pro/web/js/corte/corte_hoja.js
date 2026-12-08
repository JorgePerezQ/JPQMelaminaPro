/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/corte/corte_hoja.js
 * Descripción: Hoja de corte imprimible (Fase 4 del plan).
 *
 *              Genera un documento HTML autocontenido con:
 *                - Página de resumen: planchas por material, m2 y merma.
 *                - Una página POR PLANCHA (nunca dos planchas en la misma hoja).
 *                - Plano en SVG a escala con el orden de corte, el refilado y
 *                  TODOS los cortes especiales de los que hay dato real:
 *                  ranura de fondo, cazoletas 35 de puerta, luz LED,
 *                  mecanizados y pieza girada por veta libre.
 *                - Alertas de piezas que no caben en la plancha.
 *
 *              NO inventa geometria: cuando el dato posicional no existe
 *              (p. ej. ranura sin coordenadas) se anota como nota de taller y
 *              se dibuja solo la referencia estandar documentada.
 *
 *              Impresion: si SketchUp expone abrirHojaCorte, el documento se
 *              escribe en disco y se abre con el visor del sistema (UI.openURL);
 *              si no, se usa window.print() sobre un iframe aislado.
 *
 *              Modulo ADITIVO (Regla 3.5).
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = (window.JPQ_CORTE = window.JPQ_CORTE || {});
  var Core = NS.Core;

  var ESTADO_CLAVE = 'corteOptimizado';

  /* ------------------------------------------------------------------------- */
  /* Datos y utilidades                                                        */
  /* ------------------------------------------------------------------------- */

  function datos() {
    var s = Core && Core.estado ? Core.estado() : null;
    if (s && s[ESTADO_CLAVE] && s[ESTADO_CLAVE].tableros) return s[ESTADO_CLAVE];
    if (NS.Optimizador && typeof NS.Optimizador.ultimoResultado === 'function') {
      var r = NS.Optimizador.ultimoResultado();
      if (r && r.tableros) return r;
    }
    return null;
  }

  function esc(valor) {
    return String(valor === undefined || valor === null ? '' : valor)
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"');
  }

  function num(valor, defecto) {
    var n = parseFloat(valor);
    return isNaN(n) ? (defecto === undefined ? 0 : defecto) : n;
  }

  function fmt(valor) {
    var n = num(valor, 0);
    return String(Math.round(n * 100) / 100);
  }

  function fechaLocal() {
    var d = new Date();
    function dos(n) { return (n < 10 ? '0' : '') + n; }
    return dos(d.getDate()) + '/' + dos(d.getMonth() + 1) + '/' + d.getFullYear() +
      ' ' + dos(d.getHours()) + ':' + dos(d.getMinutes());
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

  /** Traduce el codigo de herraje del despiece a texto de taller. */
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

  /** ¿La pieza pertenece a un sistema de puertas corredizas? */
  function esCorrediza(p) {
    var codigo = String(p.tipo_herraje || '').toLowerCase();
    return codigo.indexOf('corrediza') >= 0;
  }

  function etiquetasMecanizado(p) {
    var lista = [];
    if (p.ranura && p.ranura !== 'Ninguna') lista.push('Ranura: ' + p.ranura);
    if (p.mecanizado_led) lista.push('Luz LED');
    parseMecanizados(p.mecanizados).forEach(function (m) {
      if (m && m.tipo) {
        lista.push(m.diametro ? m.tipo + ' ' + m.diametro : m.tipo);
      }
    });
    var herraje = textoHerraje(p);
    if (herraje) lista.push('Herraje: ' + herraje);
    if (p.lado_bisagra) lista.push('Bisagra: ' + p.lado_bisagra);
    if (p.es_puerta) lista.push('Cazoletas 35 (posicion estandar)');
    if (p.rotada) lista.push('Pieza girada (veta libre)');
    return lista;
  }

  function cazoletas(p) {
    if (Array.isArray(p.perforaciones) && p.perforaciones.length) {
      return p.perforaciones.map(function (f) {
        return { x: num(f.x, 0), y: num(f.y, 0), d: num(f.diam, 35) };
      });
    }
    if (!p.es_puerta) return [];
    var dim = Math.max(num(p.w, 0), num(p.h, 0));
    var horizontal = num(p.w, 0) >= num(p.h, 0);
    var n = dim > 2000 ? 5 : (dim > 1500 ? 4 : (dim > 900 ? 3 : 2));
    var distC = 22;
    var distExt = Math.min(100, dim * 0.2);
    var paso = (dim - (2 * distExt)) / Math.max(1, n - 1);
    var salida = [];
    for (var i = 0; i < n; i++) {
      var pos = distExt + (i * paso);
      salida.push(horizontal ? { x: pos, y: distC, d: 35 } : { x: distC, y: pos, d: 35 });
    }
    return salida;
  }

  function ledDe(p) {
    if (!p.mecanizado_led) return null;
    var dato = null;
    if (typeof p.mecanizado_led === 'object') {
      dato = p.mecanizado_led;
    } else {
      try { dato = JSON.parse(p.mecanizado_led); } catch (e) { dato = null; }
    }
    if (!dato) return null;
    var largo = num(dato.largo_mm, 0);
    var pos = num(dato.posicion_mm, 0);
    if (largo <= 0 || pos <= 0) return null;
    return { largo: largo, pos: pos };
  }

  var COLORES_PIEZAS = [
    '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899',
    '#06B6D4', '#84CC16', '#EAB308', '#6366F1', '#14B8A6'
  ];
  var FUENTE_NOMBRE = 78;
  var FUENTE_MEDIDA = 60;

  function svgPlancha(t) {
    var largo = num(t.largo, 0);
    var ancho = num(t.ancho, 0);
    var refilado = num(t.refilado, 0);
    var s = [];

    s.push('<svg class="hoja-plano" viewBox="0 0 ' + largo + ' ' + ancho + '" preserveAspectRatio="xMidYMid meet">');
    s.push('<rect x="0" y="0" width="' + largo + '" height="' + ancho + '" fill="#EDF2F7" stroke="#1E293B" stroke-width="7"/>');

    if (refilado > 0 && largo > 2 * refilado && ancho > 2 * refilado) {
      s.push('<rect x="' + refilado + '" y="' + refilado + '" width="' + (largo - 2 * refilado) + '" height="' + (ancho - 2 * refilado) + '" fill="none" stroke="#DC2626" stroke-width="5" stroke-dasharray="28 20"/>');
    }

    (t.piezas || []).forEach(function (p, idx) {
      var x = num(p.x, 0);
      var y = num(p.y, 0);
      var w = num(p.w, 0);
      var h = num(p.h, 0);
      var color = COLORES_PIEZAS[idx % COLORES_PIEZAS.length];

      s.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + color + '" fill-opacity="0.3" stroke="#0F172A" stroke-width="5"/>');

      if (w > 300 && h > 170) {
        s.push('<text x="' + (x + w / 2) + '" y="' + (y + h / 2 - 18) + '" text-anchor="middle" font-size="' + FUENTE_NOMBRE + '" font-weight="700" fill="#0F172A">#' + esc(p.orden_corte) + ' ' + esc(p.nombre) + '</text>');
        s.push('<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 52) + '" text-anchor="middle" font-size="' + FUENTE_MEDIDA + '" fill="#334155">' + Math.round(w) + ' x ' + Math.round(h) + ' mm</text>');
      } else if (w > 90 && h > 70) {
        s.push('<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 20) + '" text-anchor="middle" font-size="' + FUENTE_MEDIDA + '" fill="#0F172A">#' + esc(p.orden_corte) + '</text>');
      }

      cazoletas(p).forEach(function (c) {
        var radio = Math.max(14, num(c.d, 35) / 2);
        s.push('<circle cx="' + (x + num(c.x, 0)) + '" cy="' + (y + num(c.y, 0)) + '" r="' + radio + '" fill="#0F172A" fill-opacity="0.8" stroke="#38BDF8" stroke-width="5"/>');
      });

      var led = ledDe(p);
      if (led) {
        if (h >= w) {
          var cx = x + (w / 2);
          s.push('<line x1="' + cx + '" y1="' + (y + led.pos) + '" x2="' + cx + '" y2="' + (y + led.pos + led.largo) + '" stroke="#F59E0B" stroke-width="12" stroke-linecap="round"/>');
        } else {
          var cy = y + (h / 2);
          s.push('<line x1="' + (x + led.pos) + '" y1="' + cy + '" x2="' + (x + led.pos + led.largo) + '" y2="' + cy + '" stroke="#F59E0B" stroke-width="12" stroke-linecap="round"/>');
        }
      }

      if (p.ranura && p.ranura !== 'Ninguna') {
        s.push('<text x="' + (x + w / 2) + '" y="' + (y + h - 16) + '" text-anchor="middle" font-size="' + FUENTE_MEDIDA + '" fill="#B45309">RANURA</text>');
      }

      /* Puertas corredizas: se dibujan los dos rieles (superior e inferior)
       * como referencia de montaje, sin inventar cotas que no existan. */
      if (esCorrediza(p)) {
        var sep = Math.max(18, Math.min(w, h) * 0.06);
        if (h >= w) {
          s.push('<line x1="' + (x + sep) + '" y1="' + y + '" x2="' + (x + sep) + '" y2="' + (y + h) + '" stroke="#2563EB" stroke-width="8" stroke-dasharray="40 24"/>');
          s.push('<line x1="' + (x + w - sep) + '" y1="' + y + '" x2="' + (x + w - sep) + '" y2="' + (y + h) + '" stroke="#2563EB" stroke-width="8" stroke-dasharray="40 24"/>');
        } else {
          s.push('<line x1="' + x + '" y1="' + (y + sep) + '" x2="' + (x + w) + '" y2="' + (y + sep) + '" stroke="#2563EB" stroke-width="8" stroke-dasharray="40 24"/>');
          s.push('<line x1="' + x + '" y1="' + (y + h - sep) + '" x2="' + (x + w) + '" y2="' + (y + h - sep) + '" stroke="#2563EB" stroke-width="8" stroke-dasharray="40 24"/>');
        }
      }
    });

    s.push('<text x="' + (largo / 2) + '" y="' + (ancho - 14) + '" text-anchor="middle" font-size="' + FUENTE_MEDIDA + '" fill="#475569">' + largo + ' mm</text>');
    s.push('</svg>');
    return s.join('');
  }

  function tablaPiezas(t) {
    var filas = (t.piezas || []).map(function (p) {
      var mecan = etiquetasMecanizado(p);
      return '<tr>' +
        '<td>' + esc(p.orden_corte) + '</td>' +
        '<td>' + esc(p.nombre) + '</td>' +
        '<td>' + Math.round(num(p.w, 0)) + ' x ' + Math.round(num(p.h, 0)) + '</td>' +
        '<td>' + esc(p.material) + '</td>' +
        '<td>' + fmt(p.espesor) + '</td>' +
        '<td>' + (mecan.join(' - ') || 'sin mecanizar') + '</td>' +
        '</tr>';
    });
    return '<table class="hoja-tabla">' +
      '<thead><tr><th>#</th><th>Pieza</th><th>Medida (mm)</th><th>Material</th><th>Esp.</th><th>Cortes especiales</th></tr></thead>' +
      '<tbody>' + filas.join('') + '</tbody></table>';
  }

  function seccionPlancha(t, total) {
    var numero = (typeof t.numero_global === 'number') ? t.numero_global : t.numero;
    return '<section class="hoja">' +
      '<header class="hoja-cab">' +
      '<strong>JPQMelaminaPro - Hoja de corte</strong>' +
      '<span>Plancha ' + esc(numero) + ' de ' + esc(total) + ' - ' + esc(t.material) + ' ' + fmt(t.espesor) + ' mm - ' + esc(t.largo) + ' x ' + esc(t.ancho) + ' mm</span>' +
      '<span>Refilado ' + fmt(t.refilado) + ' mm - Kerf ' + fmt(t.kerf) + ' mm - Aprovechamiento ' + fmt(t.aprovechamiento) + ' %</span>' +
      '</header>' +
      svgPlancha(t) +
      tablaPiezas(t) +
      '<footer class="hoja-pie">Generado ' + fechaLocal() + ' - ' + (t.piezas || []).length + ' pieza(s) - Merma ' + fmt(t.desperdicio_pct) + ' %</footer>' +
      '</section>';
  }

  function seccionResumen(d) {
    var tableros = d.tableros || [];
    var porMaterial = {};
    var orden = [];
    tableros.forEach(function (t) {
      var clave = t.material + ' ' + fmt(t.espesor) + ' mm';
      if (!porMaterial[clave]) { porMaterial[clave] = 0; orden.push(clave); }
      porMaterial[clave] += 1;
    });
    var filas = orden.map(function (k) {
      return '<tr><td>' + esc(k) + '</td><td>' + porMaterial[k] + '</td></tr>';
    }).join('');
    var alertas = (d.piezas_no_cupieron || []).map(function (p) {
      return '<li><strong>' + esc(p.nombre || p.id) + '</strong> - ' + Math.round(num(p.w, 0)) + ' x ' + Math.round(num(p.h, 0)) + ' mm - ' + esc(p.material || '') + ': ' + esc(p.motivo || 'No cabe en la plancha') + '</li>';
    }).join('');
    var errores = (d.errores || []).map(function (e) {
      return '<li>' + esc(e.mensaje || 'Error de optimizacion') + '</li>';
    }).join('');
    return '<section class="hoja">' +
      '<header class="hoja-cab"><strong>JPQMelaminaPro - Resumen de material</strong><span>' + fechaLocal() + '</span><span>Motor: ' + esc(d.motor || 'n/d') + '</span></header>' +
      '<table class="hoja-tabla" style="max-width:640px"><thead><tr><th>Material</th><th>Planchas</th></tr></thead><tbody>' + filas + '</tbody></table>' +
      '<p class="hoja-kpi">Total planchas: <strong>' + tableros.length + '</strong> - Superficie util: <strong>' + fmt(d.m2_util) + ' m2</strong> - Superficie bruta: <strong>' + fmt(d.m2_bruta) + ' m2</strong> - Merma: <strong>' + fmt(d.merma_pct) + ' %</strong></p>' +
      (alertas ? '<h3>Piezas que no caben</h3><ul>' + alertas + '</ul>' : '') +
      (errores ? '<h3>Errores de calculo</h3><ul>' + errores + '</ul>' : '') +
      '<footer class="hoja-pie">Cada plancha se imprime en su propia pagina.</footer>' +
      '</section>';
  }

  var CSS_DOCUMENTO = [
    '@page { size: A4 landscape; margin: 8mm; }',
    '* { box-sizing: border-box; }',
    'body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; margin: 0; padding: 0; background: #FFFFFF; }',
    '.hoja { page-break-after: always; break-after: page; padding-bottom: 3mm; }',
    '.hoja:last-child { page-break-after: auto; break-after: auto; }',
    '.hoja-cab { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #0F172A; padding-bottom: 2mm; margin-bottom: 3mm; font-size: 9pt; }',
    '.hoja-cab strong { font-size: 11pt; }',
    '.hoja-plano { display: block; width: 100%; height: 138mm; }',
    '.hoja-tabla { width: 100%; border-collapse: collapse; font-size: 7.5pt; margin-top: 3mm; }',
    '.hoja-tabla th, .hoja-tabla td { border: 1px solid #94A3B8; padding: 1.2mm 1.6mm; text-align: left; }',
    '.hoja-tabla thead th { background: #E2E8F0; }',
    '.hoja-kpi { font-size: 10pt; margin: 3mm 0; }',
    '.hoja-pie { font-size: 7pt; color: #475569; border-top: 1px solid #CBD5E1; padding-top: 1.5mm; margin-top: 3mm; }',
    'h3 { font-size: 10pt; margin: 4mm 0 1mm 0; }',
    'ul { font-size: 8.5pt; margin: 0 0 2mm 0; padding-left: 5mm; }'
  ].join('\n');

  function construirHTML(d) {
    var total = (d.tableros || []).length;
    var secciones = (d.tableros || []).map(function (t) {
      return seccionPlancha(t, total);
    });
    return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">' +
      '<title>JPQMelaminaPro - Hoja de corte</title>' +
      '<style>' + CSS_DOCUMENTO + '</style></head><body>' +
      seccionResumen(d) + secciones.join('') +
      '</body></html>';
  }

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

  function abrirConSketchup(html) {
    if (Core && typeof Core.haySketchup === 'function' && Core.haySketchup('abrirHojaCorte')) {
      Core.invocarSketchup('abrirHojaCorte', [html]);
      return true;
    }
    return false;
  }

  function imprimirNavegador(html) {
    var previo = document.getElementById('hojaCorteMarco');
    if (previo && previo.parentNode) previo.parentNode.removeChild(previo);

    var marco = document.createElement('iframe');
    marco.id = 'hojaCorteMarco';
    marco.style.position = 'fixed';
    marco.style.right = '0';
    marco.style.bottom = '0';
    marco.style.width = '0';
    marco.style.height = '0';
    marco.style.border = '0';
    document.body.appendChild(marco);

    var doc = marco.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(function () {
      try {
        marco.contentWindow.focus();
        marco.contentWindow.print();
      } catch (e) {
        if (window.console && console.error) console.error('[JPQ_CORTE] No se pudo imprimir:', e);
        notificar('No se pudo abrir el dialogo de impresion.', 'error');
      }
    }, 400);

    return true;
  }

  function abrir() {
    var d = datos();
    if (!d || !d.tableros || !d.tableros.length) {
      notificar('Calcula primero la optimizacion de corte.', 'warning');
      return false;
    }
    var html = construirHTML(d);
    if (abrirConSketchup(html)) return true;
    if (typeof window.print === 'function' && document && document.body) {
      return imprimirNavegador(html);
    }
    notificar('No hay metodo de impresion disponible.', 'error');
    return false;
  }

  NS.Hoja = {
    abrir: abrir,
    construirHTML: construirHTML,
    seccionPlancha: seccionPlancha,
    etiquetasMecanizado: etiquetasMecanizado,
    textoHerraje: textoHerraje
  };
})();
