/* ==========================================================================
   MAQUETAS DE REDISEÑO UI — JPQ Melamina Pro
   mock-cabinet.js : sprite de iconos + renderizador de mueble isométrico
   interactivo (arrastre de cotas + selección de piezas).
   Es un prototipo: NO conecta con la lógica real de la app.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- iconos */
  const ICONS = {
    arrowsH: '<polyline points="5 9 2 12 5 15"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/>',
    arrowsV: '<polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><line x1="12" y1="2" x2="12" y2="22"/>',
    cube: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.24-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.97-4.48-9-10-9z"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    undo: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    redo: '<polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    left: '<polyline points="15 18 9 12 15 6"/>',
    right: '<polyline points="9 18 15 12 9 6"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    door: '<path d="M5 3h14v18H5z"/><circle cx="8.5" cy="12" r="1"/>',
    drawer: '<rect x="3" y="4" width="18" height="16" rx="1"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="10" y1="16" x2="14" y2="16"/>',
    shelf: '<rect x="3" y="3" width="18" height="18" rx="1"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    rotate: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    maximize: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0z"/><line x1="12" y1="18" x2="12" y2="22"/>',
    move: '<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>',
    cursor: '<path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6"/>',
    sparkles: '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0z"/><line x1="14.5" y1="12.5" x2="16.5" y2="10.5"/><line x1="11.5" y1="9.5" x2="13.5" y2="7.5"/><line x1="8.5" y1="6.5" x2="10.5" y2="4.5"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    shirt: '<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
  };

  function injectIcons() {
    if (document.getElementById('mock-icons')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'mock-icons';
    svg.setAttribute('style', 'display:none');
    svg.innerHTML = '<defs>' + Object.keys(ICONS).map(function (k) {
      return '<symbol id="i-' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[k] + '</symbol>';
    }).join('') + '</defs>';
    document.body.prepend(svg);
  }

  /* ---------------------------------------------------------------- color */
  function hexToRgb(hex) {
    const h = String(hex).replace('#', '');
    const n = h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h;
    return { r: parseInt(n.slice(0, 2), 16), g: parseInt(n.slice(2, 4), 16), b: parseInt(n.slice(4, 6), 16) };
  }
  function shade(hex, amt) {
    const c = hexToRgb(hex);
    const target = amt < 0 ? 0 : 255;
    const p = Math.abs(amt);
    const mix = function (v) { return Math.round(v + (target - v) * p); };
    return 'rgb(' + mix(c.r) + ',' + mix(c.g) + ',' + mix(c.b) + ')';
  }

  /* ------------------------------------------------------------ proyección */
  const AX = [0.94, 0.34];   // eje X (ancho)  → derecha y levemente abajo
  const AZ = [-0.57, 0.40];  // eje Z (prof.)  → izquierda y abajo
  const LIMITS = { w: [300, 6000], h: [300, 3000], d: [250, 1200] };

  function proj(x, y, z, S, ox, oy) {
    return [ox + S * (x * AX[0] + z * AZ[0]), oy + S * (x * AX[1] + z * AZ[1] - y)];
  }
  function poly(pts) {
    return pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
  }

  /* ------------------------------------------------------------- gabinete */
  function createCabinet(container, initial) {
    const state = Object.assign({
      w: 2400, h: 2100, d: 600, t: 18,
      zocalo: 100, retranqueo: 35, luz: 3,
      material: '#C9A27A', interior: '#F1EFEA',
      modules: [{ type: 'puertas' }, { type: 'cajones', drawers: 3 }, { type: 'abierto', shelves: 3 }],
      selected: null, showDims: true
    }, initial || {});

    const listeners = { change: [], select: [] };
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 800 600');
    container.appendChild(svg);

    function emit(evt, payload) { listeners[evt].forEach(function (fn) { fn(payload); }); }

    function moduleWidths() {
      const n = state.modules.length || 1;
      if (state.widths && state.widths.length === n) {
        const sum = state.widths.reduce(function (a, b) { return a + b; }, 0) || 1;
        return state.widths.map(function (v) { return state.w * v / sum; });
      }
      const arr = [];
      for (let i = 0; i < n; i++) arr.push(state.w / n);
      return arr;
    }

    function render() {
      const rect = container.getBoundingClientRect();
      const cw = Math.max(rect.width || 800, 240);
      const ch = Math.max(rect.height || 520, 240);
      svg.setAttribute('viewBox', '0 0 ' + cw + ' ' + ch);

      const hz = state.zocalo > 0 ? state.zocalo : 0;
      const corners = [
        [0, -hz, 0], [state.w, -hz, 0], [0, -hz, state.d], [state.w, -hz, state.d],
        [0, state.h, 0], [state.w, state.h, 0], [0, state.h, state.d], [state.w, state.h, state.d]
      ];
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      corners.forEach(function (c) {
        const p = proj(c[0], c[1], c[2], 1, 0, 0);
        minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
        minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
      });
      const S = Math.min(cw / (maxX - minX), ch / (maxY - minY)) * 0.72;
      const ox = cw / 2 - (minX + maxX) / 2 * S;
      const oy = ch / 2 - (minY + maxY) / 2 * S;
      const P = function (x, y, z) { return proj(x, y, z, S, ox, oy); };

      const W = state.w, H = state.h, D = state.d, T = state.t, L = state.luz;
      const front = state.material;
      const parts = [];
      const add = function (id, label, pts, fill, extra) {
        parts.push(Object.assign({ id: id, label: label, pts: pts, fill: fill }, extra || {}));
      };

      /* sombra */
      const sh = 40;
      add('sombra', '', [P(-sh, -hz, -sh), P(W + sh, -hz, -sh), P(W + sh, -hz, D + sh), P(-sh, -hz, D + sh)], 'rgba(15,23,42,.08)', { noSelect: true });

      /* zócalo */
      if (hz > 0) {
        const r = state.retranqueo;
        add('zocalo', 'Zócalo', [P(0, -hz, D - r), P(W - r, -hz, D - r), P(W - r, 0, D - r), P(0, 0, D - r)], shade(front, -0.32));
        add('zocalo', 'Zócalo', [P(W - r, -hz, D - r), P(W - r, -hz, 0), P(W - r, 0, 0), P(W - r, 0, D - r)], shade(front, -0.45));
      }

      /* caras externas */
      add('techo', 'Techo', [P(0, H, 0), P(W, H, 0), P(W, H, D), P(0, H, D)], shade(front, 0.22));
      add('lat_der', 'Lateral derecho', [P(W, 0, 0), P(W, 0, D), P(W, H, D), P(W, H, 0)], shade(front, -0.26));

      /* marco frontal (cantos de los tableros) */
      add('piso', 'Piso', [P(0, 0, D), P(W, 0, D), P(W, T, D), P(0, T, D)], shade(front, -0.06));
      add('techo', 'Techo', [P(0, H - T, D), P(W, H - T, D), P(W, H, D), P(0, H, D)], shade(front, -0.06));
      add('lat_izq', 'Lateral izquierdo', [P(0, 0, D), P(T, 0, D), P(T, H, D), P(0, H, D)], shade(front, -0.06));
      add('lat_der', 'Lateral derecho', [P(W - T, 0, D), P(W, 0, D), P(W, H, D), P(W - T, H, D)], shade(front, -0.06));

      /* módulos */
      const widths = moduleWidths();
      let x0 = 0;
      state.modules.forEach(function (m, i) {
        const mw = widths[i];
        const xa = x0 + T, xb = x0 + mw - T, ya = T, yb = H - T;
        add('mod' + i, 'Módulo ' + (i + 1), [P(xa, ya, D), P(xb, ya, D), P(xb, yb, D), P(xa, yb, D)], shade(state.interior, -0.16));

        const shelves = m.type === 'abierto' ? (m.shelves || 2) : 0;
        for (let j = 1; j <= shelves; j++) {
          const y = ya + (yb - ya) * (j / (shelves + 1));
          add('repisa' + i, 'Repisa', [P(xa, y - T / 2, D), P(xb, y - T / 2, D), P(xb, y + T / 2, D), P(xa, y + T / 2, D)], shade(front, -0.12));
        }

        if (m.type === 'puertas') {
          const leaves = mw > 520 ? 2 : 1;
          const lw = (mw - L * (leaves + 1)) / leaves;
          for (let k = 0; k < leaves; k++) {
            const lx0 = x0 + L + k * (lw + L);
            add('puerta' + i + '_' + k, 'Puerta', [P(lx0, L, D), P(lx0 + lw, L, D), P(lx0 + lw, H - L, D), P(lx0, H - L, D)], shade(front, 0.04));
          }
        } else if (m.type === 'cajones') {
          const n = m.drawers || 3;
          const dh = (H - L * (n + 1)) / n;
          for (let k = 0; k < n; k++) {
            const dy = L + k * (dh + L);
            add('cajon' + i + '_' + k, 'Cajón', [P(x0 + L, dy, D), P(x0 + mw - L, dy, D), P(x0 + mw - L, dy + dh, D), P(x0 + L, dy + dh, D)], shade(front, 0.04));
            const hx = x0 + mw / 2 - 60, hy = dy + dh / 2;
            add('tirador' + i + '_' + k, '', [P(hx, hy - 6, D), P(hx + 120, hy - 6, D), P(hx + 120, hy + 6, D), P(hx, hy + 6, D)], shade(front, -0.4), { noSelect: true });
          }
        }
        x0 += mw;
      });

      /* cotas + manijas de arrastre */
      let dims = '';
      if (state.showDims) {
        const mk = function (dim, a, b, off, label) {
          const A = [a[0] + off[0], a[1] + off[1]];
          const B = [b[0] + off[0], b[1] + off[1]];
          const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
          const lx = mid[0] + (dim === 'w' ? 0 : 22), ly = mid[1] + (dim === 'w' ? 22 : 4);
          return '<line class="dim-line" x1="' + A[0].toFixed(1) + '" y1="' + A[1].toFixed(1) + '" x2="' + B[0].toFixed(1) + '" y2="' + B[1].toFixed(1) + '"/>' +
            '<g class="handle" data-dim="' + dim + '" tabindex="0">' +
            '<circle cx="' + mid[0].toFixed(1) + '" cy="' + mid[1].toFixed(1) + '" r="9"/>' +
            '<text class="dim-text" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (dim === 'w' ? 'middle' : 'start') + '">' + label + '</text>' +
            '</g>';
        };
        dims += mk('w', P(0, 0, D), P(W, 0, D), [0, 34], W);
        dims += mk('h', P(W, 0, 0), P(W, H, 0), [34, 0], H);
        dims += mk('d', P(W, H, 0), P(W, H, D), [16, -26], D);
      }

      svg.innerHTML =
        parts.map(function (p) {
          const cls = 'iso-part' + (state.selected === p.id ? ' sel' : '');
          return '<polygon class="' + cls + '" data-part="' + p.id + '" data-label="' + p.label + '" points="' + poly(p.pts) + '" fill="' + p.fill + '" stroke="rgba(15,23,42,.18)" stroke-width="1"/>';
        }).join('') + dims;
    }

    /* ------------------------------------------------------- interacción */
    let drag = null;

    svg.addEventListener('pointerdown', function (e) {
      const handle = e.target.closest('.handle');
      if (handle) {
        const dim = handle.getAttribute('data-dim');
        drag = { dim: dim, x: e.clientX, y: e.clientY, start: state[dim] };
        svg.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
      const part = e.target.closest('.iso-part');
      const id = part && part.getAttribute('data-part');
      if (id && id !== 'sombra') {
        state.selected = (state.selected === id) ? null : id;
        render();
        emit('select', { id: state.selected, label: part.getAttribute('data-label') });
      } else {
        state.selected = null;
        render();
        emit('select', { id: null, label: '' });
      }
    });

    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const rect = container.getBoundingClientRect();
      const S = Math.min(rect.width / 4200, rect.height / 3200) * 0.72;
      let delta = 0;
      if (drag.dim === 'w') delta = (dx * AX[0] + dy * AX[1]) / (S * (AX[0] * AX[0] + AX[1] * AX[1]));
      else if (drag.dim === 'h') delta = -dy / S;
      else delta = (dx * AZ[0] + dy * AZ[1]) / (S * (AZ[0] * AZ[0] + AZ[1] * AZ[1]));
      const lim = LIMITS[drag.dim];
      let val = Math.round((drag.start + delta) / 10) * 10;
      val = Math.max(lim[0], Math.min(lim[1], val));
      if (val !== state[drag.dim]) {
        state[drag.dim] = val;
        render();
        emit('change', { dim: drag.dim, value: val, state: state });
      }
    });

    function endDrag() {
      if (drag) { drag = null; emit('change', { dim: null, value: null, state: state }); }
    }
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);

    svg.addEventListener('keydown', function (e) {
      const handle = e.target.closest && e.target.closest('.handle');
      if (!handle) return;
      const dim = handle.getAttribute('data-dim');
      const step = e.shiftKey ? 100 : 10;
      let val = state[dim];
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') val += step;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') val -= step;
      else return;
      e.preventDefault();
      const lim = LIMITS[dim];
      state[dim] = Math.max(lim[0], Math.min(lim[1], val));
      render();
      emit('change', { dim: dim, value: state[dim], state: state });
    });

    window.addEventListener('resize', render);

    return {
      state: state,
      svg: svg,
      render: render,
      on: function (evt, fn) { listeners[evt].push(fn); },
      set: function (patch) {
        Object.assign(state, patch);
        render();
        emit('change', { dim: null, value: null, state: state });
      },
      select: function (id) {
        state.selected = id;
        render();
        emit('select', { id: id, label: '' });
      }
    };
  }

  /* ------------------------------------------- datos compartidos de maqueta */
  const PRESETS = {
    cocina:     { n: 'Cocina',     w: 2400, h: 2100, d: 600, zocalo: 100, modules: [{ type: 'puertas' }, { type: 'cajones', drawers: 3 }, { type: 'puertas' }] },
    torre:      { n: 'Torre',      w: 600,  h: 2100, d: 600, zocalo: 100, modules: [{ type: 'puertas' }, { type: 'cajones', drawers: 3 }] },
    closet:     { n: 'Clóset',     w: 1800, h: 2400, d: 600, zocalo: 0,   modules: [{ type: 'puertas' }, { type: 'abierto', shelves: 4 }, { type: 'puertas' }] },
    escritorio: { n: 'Escritorio', w: 1400, h: 750,  d: 600, zocalo: 0,   modules: [{ type: 'cajones', drawers: 3 }, { type: 'abierto', shelves: 1 }] },
    vanity:     { n: 'Vanity',     w: 900,  h: 850,  d: 500, zocalo: 100, modules: [{ type: 'cajones', drawers: 2 }, { type: 'puertas' }] },
    biblioteca: { n: 'Biblioteca', w: 1200, h: 2000, d: 350, zocalo: 0,   modules: [{ type: 'abierto', shelves: 5 }, { type: 'abierto', shelves: 5 }] }
  };

  const MATS = [
    { n: 'Roble Cendra', c: '#C9A27A' }, { n: 'Blanco Nieve', c: '#F4F4F0' },
    { n: 'Nogal Terracota', c: '#8A5A3C' }, { n: 'Grafito', c: '#4A4F57' },
    { n: 'Lino Chiaro', c: '#DCCDB8' }, { n: 'Teca Lira', c: '#B07C4F' },
    { n: 'Azul Lago', c: '#5B7C99' }, { n: 'Negro Profundo', c: '#2B2B2E' }
  ];

  const TYPE_ICON = { puertas: 'i-door', cajones: 'i-drawer', abierto: 'i-shelf' };
  const TYPE_NEXT = { puertas: 'cajones', cajones: 'abierto', abierto: 'puertas' };

  function thumb(key) {
    const p = PRESETS[key];
    const n = p.modules.length, W = 74, H = 58, pad = 4;
    const mw = (W - pad * 2) / n;
    const hz = p.zocalo ? 6 : 0;
    let inner = '';
    p.modules.forEach(function (m, i) {
      const x = pad + i * mw;
      const hh = H - pad * 2 - hz;
      inner += '<rect x="' + x.toFixed(1) + '" y="' + pad + '" width="' + (mw - 2).toFixed(1) + '" height="' + hh + '" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>';
      if (m.type === 'puertas') inner += '<line x1="' + (x + mw / 2 - 1).toFixed(1) + '" y1="' + pad + '" x2="' + (x + mw / 2 - 1).toFixed(1) + '" y2="' + (pad + hh) + '" stroke="currentColor" stroke-width="1.2"/>';
      if (m.type === 'cajones') {
        const d = m.drawers || 3;
        for (let k = 1; k < d; k++) inner += '<line x1="' + x.toFixed(1) + '" y1="' + (pad + hh * k / d).toFixed(1) + '" x2="' + (x + mw - 2).toFixed(1) + '" y2="' + (pad + hh * k / d).toFixed(1) + '" stroke="currentColor" stroke-width="1.2"/>';
      }
      if (m.type === 'abierto') {
        const s = m.shelves || 2;
        for (let k = 1; k <= s; k++) inner += '<line x1="' + x.toFixed(1) + '" y1="' + (pad + hh * k / (s + 1)).toFixed(1) + '" x2="' + (x + mw - 2).toFixed(1) + '" y2="' + (pad + hh * k / (s + 1)).toFixed(1) + '" stroke="currentColor" stroke-width="1.2"/>';
      }
    });
    if (hz) inner += '<rect x="' + (pad + 3) + '" y="' + (H - pad - 5) + '" width="' + (W - pad * 2 - 6) + '" height="5" fill="currentColor" opacity=".35"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" fill="none">' + inner + '</svg>';
  }

  /* ------------------------------------------------------------- exports */
  window.MockUI = {
    createCabinet: createCabinet,
    injectIcons: injectIcons,
    icons: ICONS,
    shade: shade,
    presets: PRESETS,
    materials: MATS,
    typeIcon: TYPE_ICON,
    typeNext: TYPE_NEXT,
    thumb: thumb
  };

  document.addEventListener('DOMContentLoaded', function () {
    injectIcons();
    document.querySelectorAll('[data-cabinet]').forEach(function (el) {
      const opts = el.getAttribute('data-cabinet');
      let parsed = {};
      if (opts) { try { parsed = JSON.parse(opts); } catch (err) { parsed = {}; } }
      el.__cab = createCabinet(el, parsed);
      el.dispatchEvent(new CustomEvent('cabinet-ready', { detail: el.__cab, bubbles: true }));
    });
  });
})();
