#!/usr/bin/env node
/*
 * Genera los CSV/Excel de optimizacion a partir de un resultado JSON ya
 * calculado (por ejemplo, el que produce el packer Ruby). Se usa para
 * comprobar la paridad byte a byte de los exportadores Ruby y JS.
 *
 * Uso: node pruebas/export_desde_json.js <resultado.json> [directorio_salida]
 */
'use strict';

const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, '..', 'jpq_melamina_pro', 'web');

global.window = global;
global.document = {
  getElementById: function () { return null; },
  createElement: function () { return { style: {}, appendChild: function () {} }; },
  addEventListener: function () {},
  body: { appendChild: function () {} }
};
global.addEventListener = function () {};

['corte_formatos.js', 'corte_core.js', 'corte_export.js'].forEach(function (archivo) {
  require(path.join(WEB, 'js', 'corte', archivo));
});

const entrada = process.argv[2];
if (!entrada) {
  console.error('Uso: node pruebas/export_desde_json.js <resultado.json> [directorio_salida]');
  process.exit(2);
}

const salida = process.argv[3] || __dirname;
const resultado = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const Export = window.JPQ_CORTE.Export;

if (!Export) {
  console.error('JPQ_CORTE.Export no esta disponible.');
  process.exit(1);
}

const csvPlanchas = Export.construirCSVPlanchas(resultado, ';');
const csvResumen = Export.construirCSVResumen(resultado, ';');
const excel = Export.construirExcel(resultado);

fs.writeFileSync(path.join(salida, 'planchas_js.csv'), '\uFEFF' + csvPlanchas, 'utf8');
fs.writeFileSync(path.join(salida, 'resumen_js.csv'), '\uFEFF' + csvResumen, 'utf8');
fs.writeFileSync(path.join(salida, 'optimizacion_js.xls'), excel, 'utf8');

console.log('JS desde JSON OK: ' + (resultado.tableros || []).length + ' planchas.');
