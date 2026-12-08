#!/usr/bin/env node
/* Prueba headless de la exportacion CSV/Excel de optimizacion (Fase 5). */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const WEB = path.join(__dirname, '..', 'jpq_melamina_pro', 'web');

global.window = global;
global.document = {
  getElementById: function () { return null; },
  createElement: function () { return { style: {}, appendChild: function () {} }; },
  addEventListener: function () {},
  body: { appendChild: function () {} }
};
global.addEventListener = function () {};

['corte_formatos.js', 'corte_core.js', 'corte_guillotine.js', 'corte_optimizador.js', 'corte_export.js']
  .forEach(function (archivo) {
    require(path.join(WEB, 'js', 'corte', archivo));
  });

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture_guillotine.json'), 'utf8'));
global.AppState = { despieceActual: fixture.params.piezas, corteOptimizado: null };

const NS = window.JPQ_CORTE;
const Export = NS.Export;
assert.ok(Export, 'JPQ_CORTE.Export debe existir');

function lineas(csv) {
  return csv.split(/\r\n/).filter(function (l) { return l.length > 0; });
}

(async function () {
  await NS.Optimizador.ejecutar({ veta: 'estricta' });
  const res = global.AppState.corteOptimizado;
  assert.ok(res && res.tableros, 'Debe existir resultado de optimizacion');

  const totalPiezas = res.tableros.reduce(function (n, t) {
    return n + (t.piezas || []).length;
  }, 0);

  /* ---------------------------- CSV de planchas --------------------------- */
  const csvPlanchas = Export.construirCSVPlanchas(res, ';');
  const filasPlanchas = lineas(csvPlanchas);
  assert.strictEqual(filasPlanchas.length, totalPiezas + 1, 'Cabecera + una fila por pieza colocada');
  assert.ok(/^Plancha;Material;Espesor \(mm\)/.test(filasPlanchas[0]), 'Cabecera de planchas correcta');
  assert.strictEqual(filasPlanchas[0].split(';').length, 20, '20 columnas en planchas');
  assert.ok(/;Herraje;/.test(filasPlanchas[0]), 'Columna Herraje presente');
  assert.ok(/SI/.test(csvPlanchas), 'Debe marcar piezas giradas o puertas');
  assert.ok(/Cazoletas 35/.test(csvPlanchas), 'Debe incluir el mecanizado de puerta');
  assert.ok(/Luz LED/.test(csvPlanchas), 'Debe incluir el mecanizado LED');
  assert.ok(/Ranura:/.test(csvPlanchas), 'Debe incluir la ranura de fondo');

  /* ---------------------------- CSV de resumen ---------------------------- */
  const csvResumen = Export.construirCSVResumen(res, ';');
  const filasResumen = lineas(csvResumen);
  assert.ok(/^Material;Espesor \(mm\);Planchas;Piezas;m2 util;m2 bruta;Merma \(%\)$/.test(filasResumen[0]), 'Cabecera de resumen correcta');
  assert.strictEqual(filasResumen[filasResumen.length - 1].split(';')[0], 'TOTAL', 'Ultima fila TOTAL');
  const totalFila = filasResumen[filasResumen.length - 1].split(';');
  assert.strictEqual(parseInt(totalFila[2], 10), res.tableros.length, 'Total de planchas coincide');
  assert.strictEqual(parseInt(totalFila[3], 10), totalPiezas, 'Total de piezas coincide');

  /* ------------------------------- Excel XML ------------------------------ */
  const excel = Export.construirExcel(res);
  assert.ok(/^<\?xml version="1.0" encoding="UTF-8"\?>/.test(excel), 'Declaracion XML');
  assert.ok(/<Workbook /.test(excel) && /<\/Workbook>/.test(excel), 'Libro XML completo');
  assert.strictEqual((excel.match(/<Worksheet /g) || []).length, 2, 'Dos hojas');
  assert.ok(/ss:Name="Planchas"/.test(excel), 'Hoja Planchas');
  assert.ok(/ss:Name="Resumen"/.test(excel), 'Hoja Resumen');
  // Hoja Planchas: 2 titulos + 1 espaciador + 1 cabecera + una fila por pieza.
  // Hoja Resumen: 2 titulos + 1 espaciador + 1 cabecera + un grupo por material + TOTAL.
  const gruposMaterial = Export.resumenPorMaterial(res).detalle.length;
  const filasEsperadas = (4 + totalPiezas) + (5 + gruposMaterial);
  assert.strictEqual((excel.match(/<Row /g) || []).length, filasEsperadas, 'Filas de planchas + cabeceras + resumen');
  assert.ok(/TOTAL/.test(excel), 'Fila TOTAL en resumen');
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(excel), 'Sin ampersands sin escapar');

  /* --------------------- Escapado CSV de campos especiales ---------------- */
  const sintetico = {
    tableros: [{
      numero_global: 1, material: 'Melamina; "Especial"', espesor: 18,
      largo: 2750, ancho: 1830, aprovechamiento: 80, desperdicio_pct: 20,
      area_piezas_m2: 4.02,
      piezas: [{
        id: 'PZ-X', nombre: 'Puerta; "Especial"', x: 10, y: 10, w: 500, h: 700,
        orden_corte: 1, rotada: false, ranura: 'Ninguna', mecanizados: '[]',
        mecanizado_led: '', es_puerta: true, tipo_herraje: 'puerta_corrediza'
      }]
    }]
  };
  const csvEspecial = Export.construirCSVPlanchas(sintetico, ';');
  assert.ok(/"Melamina; ""Especial"""/.test(csvEspecial), 'Material entrecomillado y comillas duplicadas');
  assert.ok(/"Puerta; ""Especial"""/.test(csvEspecial), 'Nombre entrecomillado y comillas duplicadas');
  assert.ok(/Puerta corrediza \(riel doble\)/.test(csvEspecial), 'Herraje de puerta corrediza traducido');
  assert.strictEqual(Export.textoHerraje({ tipo_herraje: 'riel_corrediza_superior' }), 'Riel corrediza superior', 'Traduccion de riel superior');

  /* --------------------- CSV del despiece (independiente) ----------------- */
  const csvDespiece = Export.construirCSVDespiece(fixture.params.piezas, ';');
  const filasDespiece = lineas(csvDespiece);
  assert.strictEqual(filasDespiece.length, fixture.params.piezas.length + 1, 'Cabecera + una fila por pieza del despiece');
  assert.strictEqual(filasDespiece[0].split(';').length, 20, '20 columnas en el despiece');
  assert.ok(/^Item;Pieza;Modulo;Material/.test(filasDespiece[0]), 'Cabecera del despiece correcta');
  assert.ok(/Herraje/.test(filasDespiece[0]), 'El despiece incluye la columna Herraje');

  /* ------------------------------ Persistencia ---------------------------- */
  const salida = path.join(__dirname, 'salida_export');
  if (!fs.existsSync(salida)) fs.mkdirSync(salida);
  fs.writeFileSync(path.join(salida, 'planchas.csv'), '\uFEFF' + csvPlanchas, 'utf8');
  fs.writeFileSync(path.join(salida, 'resumen.csv'), '\uFEFF' + csvResumen, 'utf8');
  fs.writeFileSync(path.join(salida, 'optimizacion.xls'), excel, 'utf8');

  console.log('EXPORT OK: ' + res.tableros.length + ' planchas, ' + totalPiezas + ' piezas colocadas.');
  console.log('CSV planchas: ' + filasPlanchas.length + ' lineas | CSV resumen: ' + filasResumen.length + ' lineas | Excel: ' + excel.length + ' bytes.');
  console.log('Archivos en pruebas/salida_export/.');
  process.exit(0);
})().catch(function (err) {
  console.error('EXPORT FALLO:', err && err.message ? err.message : err);
  process.exit(1);
});
