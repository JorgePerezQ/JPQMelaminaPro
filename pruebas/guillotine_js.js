#!/usr/bin/env node
/* =============================================================================
 * Archivo: pruebas/guillotine_js.js
 * Descripción: Ejecuta el port a JS del packer (web/js/corte/corte_guillotine.js)
 *              sobre el mismo fixture que el test de Ruby e imprime el JSON.
 *              Verifica que ambos motores den resultados idénticos (Fase 6).
 *
 *              Uso: node pruebas/guillotine_js.js
 * ============================================================================= */
'use strict';

const fs = require('fs');
const path = require('path');

/* El port se cargó pensado para el navegador: usa `window` como namespace. */
global.window = global;

require(path.join(__dirname, '..', 'jpq_melamina_pro', 'web', 'js', 'corte', 'corte_guillotine.js'));

const NS = global.window.JPQ_CORTE;
if (!NS || !NS.Guillotine) {
  console.error('No se pudo cargar JPQ_CORTE.Guillotine');
  process.exit(2);
}

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture_guillotine.json'), 'utf8'));
const resultado = NS.Guillotine.pack(fixture.params || {});

process.stdout.write(JSON.stringify(resultado, null, 2) + '\n');
