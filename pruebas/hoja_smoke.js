#!/usr/bin/env node
/* Prueba headless de la hoja de corte imprimible (Fase 4). */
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

['corte_formatos.js', 'corte_core.js', 'corte_guillotine.js', 'corte_optimizador.js', 'corte_hoja.js']
  .forEach(function (archivo) {
    require(path.join(WEB, 'js', 'corte', archivo));
  });

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture_guillotine.json'), 'utf8'));
global.AppState = { despieceActual: fixture.params.piezas, corteOptimizado: null };

const NS = window.JPQ_CORTE;
const Hoja = NS.Hoja;
assert.ok(Hoja, 'JPQ_CORTE.Hoja debe existir');

(async function () {
  await NS.Optimizador.ejecutar({ veta: 'estricta' });
  const res = global.AppState.corteOptimizado;
  assert.ok(res && res.tableros, 'Debe existir resultado de optimizacion');

  const html = Hoja.construirHTML(res);
  const secciones = (html.match(/<section class="hoja">/g) || []).length;
  const planos = (html.match(/<svg class="hoja-plano"/g) || []).length;

  assert.ok(/@page/.test(html), 'Debe declarar reglas @page');
  assert.ok(/size: A4 landscape/.test(html), 'Hoja horizontal A4');
  assert.ok(/page-break-after: always/.test(html), 'Una plancha por pagina');
  assert.strictEqual(secciones, res.tableros.length + 1, 'Una seccion de resumen + una por plancha');
  assert.strictEqual(planos, res.tableros.length, 'Un plano SVG por plancha');
  assert.ok(/Ranura:/.test(html), 'Debe listar la ranura de fondo');
  assert.ok(/Luz LED/.test(html), 'Debe listar el mecanizado LED');
  assert.ok(/Cazoletas 35/.test(html), 'Debe listar las cazoletas de puerta');
  assert.ok(/No cabe/.test(html), 'Debe alertar de las piezas que no caben');
  assert.ok(/circle /.test(html), 'Debe dibujar las cazoletas en el plano');
  assert.ok(/stroke-dasharray/.test(html), 'Debe dibujar el refilado perimetral');
  assert.ok(/Superficie util/.test(html), 'El resumen debe mostrar los m2 utiles');
  assert.strictEqual(Hoja.textoHerraje({ tipo_herraje: 'puerta_corrediza' }), 'Puerta corrediza (riel doble)', 'Traduccion de puerta corrediza');
  assert.strictEqual(Hoja.textoHerraje({ tipo_herraje: 'riel_corrediza_inferior' }), 'Riel corrediza inferior', 'Traduccion de riel inferior');
  assert.strictEqual(Hoja.textoHerraje({}), '', 'Sin herraje no devuelve texto');

  fs.writeFileSync(path.join(__dirname, 'hoja_salida.html'), html, 'utf8');
  console.log('HOJA OK: ' + res.tableros.length + ' planchas, ' + secciones + ' secciones, ' + planos + ' planos.');
  console.log('HTML generado en pruebas/hoja_salida.html (' + html.length + ' bytes).');
  process.exit(0);
})().catch(function (err) {
  console.error('HOJA FALLO:', err && err.message ? err.message : err);
  process.exit(1);
});
