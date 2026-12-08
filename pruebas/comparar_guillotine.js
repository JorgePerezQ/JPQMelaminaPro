#!/usr/bin/env node
/* =============================================================================
 * Archivo: pruebas/comparar_guillotine.js
 * Descripción: Verifica que el packer Ruby real y su port a JS producen el
 *              MISMO resultado sobre el fixture compartido, y comprueba las
 *              invariantes corregidas en la auditoría (D1, F1-1, F1-3, F1-4).
 *
 *              Uso: node pruebas/comparar_guillotine.js
 *              Salida: código 0 si todo coincide, 1 si hay diferencias.
 * ============================================================================= */
'use strict';

const path = require('path');
const { execFileSync } = require('child_process');

const dir = __dirname;

function ejecutar(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', cwd: dir });
}

let a;
let b;

try {
  a = JSON.parse(ejecutar('ruby', [path.join(dir, 'guillotine_ruby.rb')]));
} catch (err) {
  console.error('FALLÓ el packer Ruby:', err.message);
  process.exit(2);
}

try {
  b = JSON.parse(ejecutar(process.execPath, [path.join(dir, 'guillotine_js.js')]));
} catch (err) {
  console.error('FALLÓ el port a JS:', err.message);
  process.exit(2);
}

const diferencias = [];

function tipo(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function comparar(va, vb, ruta) {
  const ta = tipo(va);
  const tb = tipo(vb);
  if (ta !== tb) {
    diferencias.push(ruta + ': tipo ' + ta + ' vs ' + tb);
    return;
  }
  if (ta === 'array') {
    if (va.length !== vb.length) {
      diferencias.push(ruta + ': longitud ' + va.length + ' vs ' + vb.length);
    }
    const n = Math.max(va.length, vb.length);
    for (let i = 0; i < n; i += 1) comparar(va[i], vb[i], ruta + '[' + i + ']');
    return;
  }
  if (ta === 'object') {
    const ka = Object.keys(va).sort();
    const kb = Object.keys(vb).sort();
    if (ka.join('|') !== kb.join('|')) {
      diferencias.push(ruta + ': claves [' + ka.join(',') + '] vs [' + kb.join(',') + ']');
    }
    ka.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(vb, k)) comparar(va[k], vb[k], ruta + '.' + k);
    });
    return;
  }
  if (ta === 'number') {
    if (Math.abs(va - vb) > 1e-9) diferencias.push(ruta + ': ' + va + ' vs ' + vb);
    return;
  }
  if (va !== vb) diferencias.push(ruta + ': "' + va + '" vs "' + vb + '"');
}

function invariantes(r, etiqueta) {
  const fallos = [];
  if (r.ok !== true) fallos.push(etiqueta + ': ok != true');

  const tableros = r.tableros || [];
  if (r.total_tableros !== tableros.length) {
    fallos.push(etiqueta + ': total_tableros(' + r.total_tableros + ') != tableros.length(' + tableros.length + ')');
  }

  tableros.forEach(function (t, i) {
    if (!t.piezas || t.piezas.length === 0) {
      fallos.push(etiqueta + ': D1 plancha vacía en índice ' + i);
    }
  });

  tableros.forEach(function (t, i) {
    if (t.numero !== i + 1) {
      fallos.push(etiqueta + ': F1-1 numero=' + t.numero + ' en índice ' + i);
    }
  });

  const ids = [];
  tableros.forEach(function (t) {
    (t.piezas || []).forEach(function (p) { ids.push(p.id); });
  });
  function cuenta(pref) {
    const patron = new RegExp('^' + pref + '-\\d+$');
    return ids.filter(function (id) { return patron.test(String(id)); }).length;
  }

  if (cuenta('PZ-1') !== 2) fallos.push(etiqueta + ': cantidad 2 -> ' + cuenta('PZ-1') + ' pieza(s), esperado 2');
  if (cuenta('PZ-7') !== 1) fallos.push(etiqueta + ': F1-3 cantidad 0 -> ' + cuenta('PZ-7') + ' pieza(s), esperado 1');
  if (cuenta('PZ-8') !== 1) fallos.push(etiqueta + ': F1-3 cantidad texto -> ' + cuenta('PZ-8') + ' pieza(s), esperado 1');

  const noCupieron = (r.piezas_no_cupieron || []).map(function (p) { return String(p.id); });
  if (noCupieron.indexOf('PZ-6-1') < 0) {
    fallos.push(etiqueta + ': D1 no reporta PZ-6 como fuera de plancha');
  }

  ['PZ-2-1', 'PZ-4-1', 'PZ-5-1'].forEach(function (id) {
    if (ids.indexOf(id) < 0) fallos.push(etiqueta + ': falta ' + id + ' (desempate F1-4)');
  });

  return fallos;
}

comparar(a, b, '$');

const fallosRuby = invariantes(a, 'ruby');
const fallosJs = invariantes(b, 'js');

function resumen(r) {
  return {
    planchas: r.total_tableros,
    m2_util: r.superficie_util_m2,
    m2_bruta: r.superficie_total_m2,
    merma_pct: r.desperdicio_total_pct,
    numeros: (r.tableros || []).map(function (t) { return t.numero; }),
    piezas_por_plancha: (r.tableros || []).map(function (t) { return (t.piezas || []).length; }),
    fuera_de_plancha: (r.piezas_no_cupieron || []).map(function (p) { return p.id; })
  };
}

console.log('=== Ruby ===');
console.log(JSON.stringify(resumen(a), null, 2));
console.log('=== JS ===');
console.log(JSON.stringify(resumen(b), null, 2));

if (diferencias.length === 0) {
  console.log('\nRESULTADO: Ruby y JS producen el MISMO resultado (' + a.total_tableros + ' plancha(s)).');
} else {
  console.log('\nRESULTADO: ' + diferencias.length + ' diferencia(s) entre Ruby y JS:');
  diferencias.slice(0, 40).forEach(function (d) { console.log('  - ' + d); });
}

const fallos = fallosRuby.concat(fallosJs);
if (fallos.length === 0) {
  console.log('INVARIANTES: todas correctas (D1, F1-1, F1-3, F1-4).');
} else {
  console.log('INVARIANTES con fallo:');
  fallos.forEach(function (f) { console.log('  - ' + f); });
}

process.exit((diferencias.length === 0 && fallos.length === 0) ? 0 : 1);
