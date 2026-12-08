#!/usr/bin/env node
/* =============================================================================
 * Archivo: pruebas/vista_smoke.js
 * Descripcion: Prueba headless de la vista de planchas (Fase 3) con un DOM
 *              simulado. Verifica que el modal abre, el renderizador real
 *              recibe las planchas, el resumen y las alertas son reales y la
 *              navegacion 1/N funciona. No simula respuestas de negocio: usa
 *              el fixture real y el motor JS real.
 *
 *              Uso: node pruebas/vista_smoke.js
 * ============================================================================= */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const RAIZ = path.join(__dirname, '..');
const WEB = path.join(RAIZ, 'jpq_melamina_pro', 'web');

/* ------------------------------------------------------------------------- */
/* DOM minimo                                                                */
/* ------------------------------------------------------------------------- */

const elementos = {};

const contextoCanvas = {
  textos: [],
  arcos: 0,
  limpiezas: 0,
  clearRect: function () { this.limpiezas += 1; },
  fillRect: function () {},
  strokeRect: function () {},
  fillText: function (t) { this.textos.push(String(t)); },
  beginPath: function () {},
  arc: function () { this.arcos += 1; },
  fill: function () {},
  stroke: function () {},
  moveTo: function () {},
  lineTo: function () {},
  save: function () {},
  restore: function () {},
  translate: function () {},
  rotate: function () {},
  setLineDash: function () {}
};

function crearEl(id) {
  const el = {
    id: id,
    style: {},
    className: '',
    innerHTML: '',
    textContent: '',
    disabled: false,
    clientWidth: 900,
    clientHeight: 460,
    getContext: function () { return contextoCanvas; }
  };
  elementos[id] = el;
  return el;
}

['modalPlanchasCorte', 'lblPlanchaActual', 'lblAprovechamientoPlancha',
 'corteResumen', 'corteAlertas', 'corteTablaPiezas',
 'cortePlanchaPrevio', 'cortePlanchaSiguiente',
 'selectVetaCorte', 'selectFormatoCorte', 'inputFormatoLargo', 'inputFormatoAncho',
 'badgeResumenCorte'].forEach(crearEl);

const canvasEl = crearEl('optimizerCanvas');
canvasEl.parentElement = { clientWidth: 900, clientHeight: 460 };

const listenersDocumento = {};

global.window = global;
global.document = {
  getElementById: function (id) { return elementos[id] || null; },
  createElement: function (tag) { return crearEl('creado-' + tag); },
  addEventListener: function (nombre, fn) {
    listenersDocumento[nombre] = listenersDocumento[nombre] || [];
    listenersDocumento[nombre].push(fn);
  },
  body: { appendChild: function () {} }
};
global.addEventListener = function () {};

/* ------------------------------------------------------------------------- */
/* Carga de los modulos reales                                               */
/* ------------------------------------------------------------------------- */

vm.runInThisContext(
  fs.readFileSync(path.join(WEB, 'js', 'optimizer_canvas.js'), 'utf8'),
  { filename: 'optimizer_canvas.js' }
);
(listenersDocumento.DOMContentLoaded || []).forEach(function (fn) { fn(); });
assert.ok(window.optimizerRenderer, 'El renderizador real debe instanciarse en DOMContentLoaded');

['corte_formatos.js', 'corte_core.js', 'corte_guillotine.js', 'corte_optimizador.js', 'corte_vista.js']
  .forEach(function (archivo) {
    require(path.join(WEB, 'js', 'corte', archivo));
  });

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture_guillotine.json'), 'utf8'));
global.AppState = {
  despieceActual: fixture.params.piezas,
  corteOptimizado: null
};

const NS = window.JPQ_CORTE;
const Vista = NS.Vista;
assert.ok(Vista, 'JPQ_CORTE.Vista debe existir');
assert.ok(NS.Optimizador, 'JPQ_CORTE.Optimizador debe existir');

const avisos = [];
window.mostrarNotificacion = function (m, t) { avisos.push((t || 'info') + ': ' + m); };

function esperar(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

(async function () {
  Vista.abrir();
  assert.strictEqual(elementos.modalPlanchasCorte.style.display, 'flex', 'El modal debe abrirse');
  assert.ok(/Sin optimizacion/.test(elementos.corteTablaPiezas.innerHTML), 'Sin datos debe avisar en la tabla');

  Vista.optimizarYVer();
  const limite = Date.now() + 8000;
  while (!global.AppState.corteOptimizado && Date.now() < limite) {
    await esperar(20);
  }
  await esperar(30);

  const res = global.AppState.corteOptimizado;
  assert.ok(res && res.tableros, 'Debe guardar el resultado en AppState.corteOptimizado');
  assert.strictEqual(res.tableros.length, 3, 'El fixture debe producir 3 planchas');
  assert.strictEqual(res.tableros[0].numero_global, 1, 'Numeracion global 1..N');
  assert.ok(/plancha/.test(elementos.corteResumen.innerHTML), 'El resumen muestra el numero de planchas');
  assert.ok(/m2/.test(elementos.corteResumen.innerHTML), 'El resumen muestra metros cuadrados');
  assert.ok(/Merma/.test(elementos.corteResumen.innerHTML), 'El resumen muestra la merma');
  assert.ok(/fuera de plancha/.test(elementos.corteResumen.innerHTML), 'El resumen avisa de piezas fuera de plancha');
  assert.ok(/No cabe/.test(elementos.corteAlertas.innerHTML), 'La alerta describe la pieza que no cabe');

  assert.strictEqual(window.optimizerRenderer.tableros.length, 3, 'El renderizador recibe las 3 planchas');
  assert.ok(/Plancha 1 de 3/.test(elementos.lblPlanchaActual.textContent), 'La etiqueta de plancha se actualiza');
  assert.ok(/Aprovechamiento/.test(elementos.lblAprovechamientoPlancha.textContent), 'La etiqueta de aprovechamiento se actualiza');
  const tablas = [elementos.corteTablaPiezas.innerHTML];

  assert.strictEqual(elementos.cortePlanchaPrevio.disabled, true, 'En la primera plancha, Anterior se deshabilita');

  Vista.plancha(1);
  assert.strictEqual(window.optimizerRenderer.tableroActualIndex, 1, 'Siguiente avanza el indice');
  assert.strictEqual(elementos.cortePlanchaPrevio.disabled, false, 'En la segunda plancha, Anterior se habilita');
  assert.ok(/Plancha 2 de 3/.test(elementos.lblPlanchaActual.textContent), 'La etiqueta refleja la plancha 2');
  tablas.push(elementos.corteTablaPiezas.innerHTML);

  Vista.plancha(1);
  assert.strictEqual(window.optimizerRenderer.tableroActualIndex, 2, 'Llega a la tercera plancha');
  assert.ok(/Plancha 3 de 3/.test(elementos.lblPlanchaActual.textContent), 'La etiqueta refleja la plancha 3');
  tablas.push(elementos.corteTablaPiezas.innerHTML);

  Vista.plancha(1);
  assert.strictEqual(window.optimizerRenderer.tableroActualIndex, 2, 'No debe pasar de la ultima plancha');
  assert.strictEqual(elementos.cortePlanchaSiguiente.disabled, true, 'En la ultima plancha, Siguiente se deshabilita');

  const todasLasTablas = tablas.join(' ');
  assert.ok(/Luz LED/.test(todasLasTablas), 'Las tablas muestran el mecanizado LED');
  assert.ok(/cazoletas/.test(todasLasTablas), 'Las tablas muestran las cazoletas de puerta');

  /* ------------------- Veta y formato configurables (A2) ------------------ */
  assert.ok(/plancha/.test(elementos.badgeResumenCorte.textContent), 'El badge de resumen se actualiza tras optimizar');

  Vista.veta('libre');
  assert.strictEqual(Vista.opciones().veta, 'libre', 'La veta libre se guarda en las opciones');
  assert.strictEqual(elementos.selectVetaCorte.value, 'libre', 'El selector de veta refleja el modo libre');
  Vista.veta('estricta');
  assert.strictEqual(Vista.opciones().veta, 'estricta', 'La veta estricta se guarda en las opciones');

  Vista.formato('mdf');
  assert.deepStrictEqual(Vista.opciones().formatoPorTipo.mdf, { largo: 2440, ancho: 1220 }, 'Formato MDF 2440x1220');
  assert.strictEqual(elementos.selectFormatoCorte.value, 'mdf', 'El selector refleja el formato MDF');

  Vista.formato('melamina');
  assert.deepStrictEqual(Vista.opciones().formatoPorTipo.melamina, { largo: 2750, ancho: 1830 }, 'Formato melamina 2750x1830');

  elementos.inputFormatoLargo.value = '3000';
  elementos.inputFormatoAncho.value = '1500';
  Vista.formato('personalizado');
  assert.deepStrictEqual(Vista.opciones().formatoPorTipo.melamina, { largo: 3000, ancho: 1500 }, 'Formato personalizado aplica a melamina');
  assert.deepStrictEqual(Vista.opciones().formatoPorTipo.mdf, { largo: 3000, ancho: 1500 }, 'Formato personalizado aplica a MDF');
  assert.strictEqual(elementos.inputFormatoLargo.style.display, '', 'Los inputs de formato se muestran en personalizado');

  Vista.formato('auto');
  assert.strictEqual(Vista.opciones().formatoPorTipo, null, 'Auto vuelve a resolver el formato por marca');

  Vista.cerrar();
  assert.strictEqual(elementos.modalPlanchasCorte.style.display, 'none', 'El modal debe cerrarse');

  console.log('VISTA OK: ' + res.tableros.length + ' planchas, navegacion 1/N, resumen y alertas correctos.');
  console.log('Avisos: ' + (avisos.length ? avisos.join(' | ') : 'ninguno'));
  console.log('Canvas: ' + contextoCanvas.textos.length + ' textos, ' + contextoCanvas.arcos + ' circulos (cazoletas).');
  process.exit(0);
})().catch(function (err) {
  console.error('VISTA FALLO:', err && err.message ? err.message : err);
  process.exit(1);
});