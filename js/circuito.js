/* LabCel Electronics — motor de la protoboard (nuevo en v3).
   Resuelve el circuito completo por nodos, con diodos y LED reales.
   La idea y la distribución de la protoboard vienen de «Pequeños Genios», de Arez. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./calculos.js'));
  else raiz.Circuito = fabrica(raiz.Calc);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const COLS = 28;
  const LED = { rojo: [2.0, '#ff3b3b', '#b8323a'], amarillo: [2.1, '#ffd21f', '#b08d1c'], verde: [2.2, '#3ee06f', '#2f8a4c'], azul: [3.2, '#4aa8ff', '#2f62a3'], blanco: [3.2, '#ffffff', '#c9ced3'] };
  const PILAS = { 1.5: 0.3, 3: 0.6, 4.5: 0.9, 5: 0.5, 6: 1.2, 9: 1.7, 12: 0.3 }; // voltaje: resistencia interna
  const LUZ = { sol: 300, cuarto: 5000, oscuro: 200000 };
  const TIPOS = {
    bateria: { n: 'Pila', s: 'PILA', polar: 1, ini: { v: 9 } }, resistencia: { n: 'Resistencia', s: 'R', ini: { ohm: 470 } }, led: { n: 'LED', s: 'LED', polar: 1, ini: { color: 'rojo' } },
    interruptor: { n: 'Interruptor', s: 'SW', ini: { on: false } }, pulsador: { n: 'Pulsador', s: 'PB', ini: { on: false } }, potenciometro: { n: 'Potenciómetro', s: 'POT', ini: { ohm: 10000, pos: 50 } },
    ldr: { n: 'LDR', s: 'LDR', ini: { luz: 'cuarto' } }, diodo: { n: 'Diodo', s: 'D', polar: 1, ini: {} }, capacitor: { n: 'Capacitor', s: 'C', polar: 1, ini: { uf: 100 } },
    motor: { n: 'Motor DC', s: 'M', ini: {} }, buzzer: { n: 'Buzzer', s: 'BZ', polar: 1, ini: {} }, fusible: { n: 'Fusible', s: 'F', ini: { ma: 500, fundido: false } },
    // CAMBIO v5: piezas de 3 y 5 patas. `pn` es el nombre de cada pata.
    transistor: { n: 'Transistor', s: 'Q', patas: ['a', 'b', 'c'], pn: ['C', 'B', 'E'], ini: { canal: 'NPN' } },
    rele: { n: 'Relé 5 V', s: 'K', patas: ['a', 'b', 'c', 'd', 'e'], pn: ['+', '−', 'COM', 'NA', 'NC'], ini: {} }
  };
  const patas = p => TIPOS[p.tipo].patas || ['a', 'b'];
  // CAMBIO v5: Arduino. Sus pines son agujeros "u:0", "u:1"… en este orden:
  const PINES = ['5V', '5V', 'GND', 'GND', 'GND', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1'];
  const DIGITALES = PINES.filter(x => x[0] === 'D');
  const MODOS = { libre: 'Sin usar', alto: 'Salida prendida', bajo: 'Salida apagada', parpadea: 'Salida que parpadea', copia: 'Salida: igual que una entrada', inverso: 'Salida: al revés de una entrada', menor: 'Salida: si un sensor baja de…', mayor: 'Salida: si un sensor sube de…', entrada: 'Entrada', pullup: 'Entrada con pull-up (botón a GND)' };
  function limpiaArduino(o) {
    if (!o || typeof o !== 'object') return null;
    const r = {};
    DIGITALES.forEach(d => {
      const x = o[d]; if (!x || typeof x !== 'object' || !Object.hasOwn(MODOS, x.m) || x.m === 'libre') return;
      const y = r[d] = { m: x.m };
      if (x.m === 'parpadea') y.ms = Number.isFinite(x.ms) ? Math.min(10000, Math.max(100, Math.round(x.ms))) : 500;
      if (x.m === 'copia' || x.m === 'inverso') y.de = DIGITALES.includes(x.de) && x.de !== d ? x.de : DIGITALES.find(q => q !== d);
      if (x.m === 'menor' || x.m === 'mayor') { y.de = x.de === 'A1' ? 'A1' : 'A0'; y.um = Number.isFinite(x.um) ? Math.min(1023, Math.max(0, Math.round(x.um))) : 500; }
    });
    return r;
  }

  // Agujeros: "+:3" y "-:3" son los rieles; "t:3:1" y "b:3:1" las tiras (columna:fila)
  function hoyo(h) {
    const p = String(h).split(':'), col = Number(p[1]), fila = Number(p[2]);
    if (p[0] === 'u') return p.length === 2 && p[1] !== '' && Number.isInteger(col) && col >= 0 && col < PINES.length ? { z: 'u', col, fila: 0 } : null; // pin del Arduino
    if (!Number.isInteger(col) || col < 0 || col >= COLS) return null;
    if ((p[0] === '+' || p[0] === '-') && p.length === 2) return { z: p[0], col, fila: 0 };
    if ((p[0] === 't' || p[0] === 'b') && p.length === 3 && Number.isInteger(fila) && fila >= 0 && fila < 5) return { z: p[0], col, fila };
    return null;
  }
  const red = h => { const p = h.split(':'); return p[0] === '+' || p[0] === '-' ? p[0] : p[0] === 'u' ? 'u' + PINES[p[1]] : p[0] + p[1]; };

  /** Deja pasar solo piezas y cables válidos (lo guardado puede venir de otra PC). */
  function limpiaCircuito(o) {
    o = o && typeof o === 'object' ? o : {};
    const usados = new Set(), libre = h => typeof h === 'string' && hoyo(h) && !usados.has(h) && usados.add(h), ids = new Set();
    const ard = limpiaArduino(o.arduino);
    const uno = (v, l, d) => (l.includes(v) ? v : d), num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
    const piezas = (Array.isArray(o.piezas) ? o.piezas : []).slice(0, 40).map(p => {
      if (!p || !Object.hasOwn(TIPOS, p.tipo)) return null;
      const ks = patas(p), hs = ks.map(k => p[k]);
      if (new Set(hs).size !== hs.length || !hs.every(h => typeof h === 'string' && hoyo(h) && h[0] !== 'u' && !usados.has(h))) return null;
      hs.forEach(h => usados.add(h));
      const id = Number.isInteger(p.id) && p.id > 0 && !ids.has(p.id) ? p.id : Math.max(0, ...ids) + 1; ids.add(id);
      const r = { id, tipo: p.tipo }, i = TIPOS[p.tipo].ini; ks.forEach(k => { r[k] = p[k]; });
      if ('v' in i) r.v = uno(p.v, Object.keys(PILAS).map(Number), 9);
      if ('ohm' in i) r.ohm = num(p.ohm, 1, 1e7, i.ohm);
      if ('color' in i) r.color = uno(p.color, Object.keys(LED), 'rojo');
      if ('canal' in i) r.canal = p.canal === 'PNP' ? 'PNP' : 'NPN';
      if ('on' in i) r.on = p.on === true;
      if ('pos' in i) r.pos = num(p.pos, 0, 100, 50);
      if ('luz' in i) r.luz = uno(p.luz, Object.keys(LUZ), 'cuarto');
      if ('uf' in i) r.uf = num(p.uf, 0.001, 1e5, 100);
      if ('ma' in i) { r.ma = num(p.ma, 10, 20000, 500); r.fundido = p.fundido === true; }
      return r;
    }).filter(Boolean);
    const cables = (Array.isArray(o.cables) ? o.cables : []).slice(0, 80).filter(c => Array.isArray(c) && c[0] !== c[1] && c.slice(0, 2).every(h => ard || String(h)[0] !== 'u') && hoyo(c[0]) && hoyo(c[1]) && !usados.has(c[0]) && !usados.has(c[1]) && libre(c[0]) && libre(c[1])).map(c => [c[0], c[1]]);
    return ard ? { piezas, cables, arduino: ard } : { piezas, cables };
  }

  /** R1, R2, LED1… */
  function nombres(piezas) {
    const n = {}, r = {};
    piezas.forEach(p => { const s = TIPOS[p.tipo].s; n[s] = (n[s] || 0) + 1; r[p.id] = s + n[s]; });
    return r;
  }

  function gauss(A, z) {
    const n = z.length;
    for (let c = 0; c < n; c++) {
      let m = c; for (let f = c + 1; f < n; f++) if (Math.abs(A[f][c]) > Math.abs(A[m][c])) m = f;
      [A[c], A[m]] = [A[m], A[c]]; [z[c], z[m]] = [z[m], z[c]];
      for (let f = c + 1; f < n; f++) {
        const k = A[f][c] / A[c][c]; if (!k) continue;
        for (let j = c; j < n; j++) A[f][j] -= k * A[c][j];
        z[f] -= k * z[c];
      }
    }
    for (let c = n - 1; c >= 0; c--) { for (let j = c + 1; j < n; j++) z[c] -= A[c][j] * z[j]; z[c] /= A[c][c]; }
    return z;
  }

  const diodo = (vf, i, nvt) => ({ is: i / Math.exp(vf / nvt), nvt });
  function modelo(p) {
    switch (p.tipo) {
      case 'bateria': return { fuente: p.v, r: PILAS[p.v] || 0.5 };
      case 'resistencia': return { r: p.ohm };
      case 'potenciometro': return { r: Math.max(1, p.ohm * p.pos / 100) };
      case 'ldr': return { r: LUZ[p.luz] };
      case 'fusible': return p.fundido ? null : { r: 0.1 };
      case 'motor': return { r: 40 };
      case 'interruptor': case 'pulsador': return p.on ? { r: 0.05 } : null;
      case 'led': return { d: diodo(LED[p.color][0], 0.015, 0.052) };
      case 'diodo': return { d: diodo(0.7, 0.01, 0.045) };
      case 'buzzer': return { d: diodo(0.7, 0.01, 0.045), serie: 250 };
      default: return null; // capacitor: en corriente continua, ya cargado, no deja pasar
    }
  }

  // Paso corto para diodos: la exponencial explota si se avanza de golpe
  function limita(v, o, nv, is) {
    const crit = nv * Math.log(nv / (Math.SQRT2 * is));
    if (v > crit && Math.abs(v - o) > 2 * nv) return o > 0 ? (1 + (v - o) / nv > 0 ? o + nv * Math.log(1 + (v - o) / nv) : crit) : nv * Math.log(Math.max(v / nv, 1.0001));
    return v;
  }
  const VT = 0.02585, IS = 1e-14, BF = 200, BR = 3; // transistor común: ganancia 200
  const ebers = (x, y) => { // corrientes y pendientes con vbe = x, vbc = y
    const f = Math.exp(Math.min(x / VT, 80)), g = Math.exp(Math.min(y / VT, 80)), d = IS * (f - 1), i = IS * (g - 1), gf = IS / VT * f + 1e-12, gr = IS / VT * g + 1e-12;
    return { ic: d - i * (1 + 1 / BR), ib: d / BF + i / BR, a1: gf, a2: -gr * (1 + 1 / BR), b1: gf / BF, b2: gr / BR };
  };

  function resuelve(piezas, cables, puntas, est) {
    est = est || { rele: {}, sal: {} };
    const padre = {}, raiz = k => { if (!(k in padre)) padre[k] = k; while (padre[k] !== k) k = padre[k] = padre[padre[k]]; return k; };
    cables.forEach(([a, b]) => { padre[raiz(red(a))] = raiz(red(b)); });
    const idx = {}; let n = 0;
    const nodoR = x => { const k = raiz(x); if (!(k in idx)) idx[k] = n++; return idx[k]; }, nodo = h => nodoR(red(h));
    const el = [];
    piezas.forEach(p => {
      if (p.tipo === 'transistor') { el.push({ id: p.id, q: 1, c: nodo(p.a), b: nodo(p.b), e: nodo(p.c), s: p.canal === 'PNP' ? -1 : 1, x: 0, y: 0 }); return; }
      if (p.tipo === 'rele') {
        el.push({ id: p.id, a: nodo(p.a), b: nodo(p.b), r: 70 }); const com = nodo(p.c), na = nodo(p.d), nc = nodo(p.e);
        el.push({ id: 'k' + p.id, a: com, b: est.rele[p.id] ? na : nc, r: 0.05 }); return;
      }
      const m = modelo(p), a = nodo(p.a), b = nodo(p.b);
      if (!m) return;
      if (m.serie) { const x = n++; idx['*' + p.id] = x; el.push({ id: p.id, a, b: x, d: m.d }, { a: x, b, r: m.serie }); }
      else el.push(Object.assign({ id: p.id, a, b }, m));
    });
    if (est.ard) { // CAMBIO v5: el Arduino es una fuente de 5 V y un interruptor por pin
      const g = nodoR('uGND'); el.push({ id: 'u5V', a: nodoR('u5V'), b: g, fuente: 5, r: 0.5 });
      Object.entries(est.ard).forEach(([d, x]) => {
        if (x.m === 'entrada') return;
        if (x.m === 'pullup') el.push({ id: 'u' + d, a: nodoR('u' + d), b: nodoR('u5V'), r: 35000 });
        else el.push({ id: 'u' + d, a: nodoR('u' + d), b: g, fuente: est.sal[d] ? 5 : 0, r: 25 });
      });
    }
    if (puntas) el.push({ a: nodo(puntas[0]), b: nodo(puntas[1]), r: 1e7 }); // el tester también carga un poquito
    let V = new Array(n).fill(0), listo = !n;
    el.forEach(e => { e.vd = 0; });
    const corriente = e => { const v = V[e.a] - V[e.b]; return e.d ? e.d.is * (Math.exp(Math.min(e.vd / e.d.nvt, 200)) - 1) : e.fuente != null ? (v - e.fuente) / e.r : v / e.r; };
    for (let it = 0; it < 600 && !listo; it++) {
      const A = Array.from({ length: n }, (_, i) => { const f = new Array(n).fill(0); f[i] = 1e-11; return f; }), z = new Array(n).fill(0);
      el.forEach(e => {
        if (e.q) {
          const k = ebers(e.x, e.y), c0 = e.s * (k.ic - k.a1 * e.x - k.a2 * e.y), b0 = e.s * (k.ib - k.b1 * e.x - k.b2 * e.y);
          A[e.c][e.b] += k.a1 + k.a2; A[e.c][e.e] -= k.a1; A[e.c][e.c] -= k.a2; z[e.c] -= c0;
          A[e.b][e.b] += k.b1 + k.b2; A[e.b][e.e] -= k.b1; A[e.b][e.c] -= k.b2; z[e.b] -= b0;
          A[e.e][e.b] -= k.a1 + k.a2 + k.b1 + k.b2; A[e.e][e.e] += k.a1 + k.b1; A[e.e][e.c] += k.a2 + k.b2; z[e.e] += c0 + b0;
          return;
        }
        let g, i = 0; // corriente a→b = g·v + i
        if (e.d) { const x = Math.exp(Math.min(e.vd / e.d.nvt, 200)); g = e.d.is / e.d.nvt * x + 1e-12; i = e.d.is * (x - 1) - g * e.vd; }
        else { g = 1 / e.r; if (e.fuente != null) i = -e.fuente / e.r; }
        A[e.a][e.a] += g; A[e.b][e.b] += g; A[e.a][e.b] -= g; A[e.b][e.a] -= g; z[e.a] -= i; z[e.b] += i;
      });
      V = gauss(A, z);
      let mov = 0;
      el.forEach(e => {
        if (e.q) {
          const x = limita(e.s * (V[e.b] - V[e.e]), e.x, VT, IS), y = limita(e.s * (V[e.b] - V[e.c]), e.y, VT, IS);
          mov = Math.max(mov, Math.abs(x - e.x), Math.abs(y - e.y)); e.x = x; e.y = y; return;
        }
        if (!e.d) return;
        const v = limita(V[e.a] - V[e.b], e.vd, e.d.nvt, e.d.is);
        mov = Math.max(mov, Math.abs(v - e.vd)); e.vd = v;
      });
      listo = mov < 1e-7;
    }
    const I = {}, Q = {};
    el.forEach(e => { if (e.q) { const k = ebers(e.x, e.y); Q[e.id] = { ic: e.s * k.ic, ib: e.s * k.ib, vce: V[e.c] - V[e.e], vbe: V[e.b] - V[e.e] }; } else if (e.id) I[e.id] = corriente(e); });
    return { v: h => V[idx[raiz(red(h))]] || 0, vr: x => (raiz(x) in idx ? V[idx[raiz(x)]] : 0), I, Q, listo, une: (a, b) => raiz(red(a)) === raiz(red(b)) };
  }

  /** Simula y explica. No cambia las piezas: los fusibles que saltan vienen en `fundidos`. */
  function simula(circ, puntas, op) {
    op = op || {};
    const piezas = circ.piezas.map(p => Object.assign({}, p)), fundidos = [], ard = circ.arduino || null, t = op.t || 0;
    const est = { rele: Object.assign({}, op.rele), sal: {}, ard };
    let r, estable = false;
    const salida = (x, d) => { // qué hace cada pin en este instante
      if (x.m === 'alto') return true; if (x.m === 'bajo') return false; if (x.m === 'parpadea') return Math.floor(t / x.ms) % 2 === 0;
      const v = r ? r.vr('u' + x.de) - r.vr('uGND') : 0;
      if (x.m === 'copia') return v > 2.5; if (x.m === 'inverso') return v <= 2.5;
      const l = Math.max(0, Math.min(1023, Math.round(v / 5 * 1023))); return x.m === 'menor' ? l < x.um : l > x.um;
    };
    for (let vuelta = 0; vuelta < 60 && !estable; vuelta++) { // relés, pines y fusibles cambian el circuito: se repite hasta que se queda quieto
      if (ard && !vuelta) Object.entries(ard).forEach(([d, x]) => { if (['alto', 'bajo', 'parpadea'].includes(x.m)) est.sal[d] = salida(x, d); });
      r = resuelve(piezas, circ.cables, puntas, est); estable = true;
      const f = piezas.filter(p => p.tipo === 'fusible' && !p.fundido && Math.abs(r.I[p.id]) * 1000 > p.ma).sort((x, y) => Math.abs(r.I[y.id]) / y.ma - Math.abs(r.I[x.id]) / x.ma)[0];
      if (f) { f.fundido = true; fundidos.push(f.id); estable = false; continue; }
      piezas.forEach(p => { if (p.tipo !== 'rele') return; const v = Math.abs(r.v(p.a) - r.v(p.b)), on = v > (est.rele[p.id] ? 1 : 3.5); if (on !== !!est.rele[p.id]) { est.rele[p.id] = on; estable = false; } });
      if (ard) Object.entries(ard).forEach(([d, x]) => { if (['entrada', 'pullup'].includes(x.m)) return; const on = salida(x, d); if (on !== !!est.sal[d]) { est.sal[d] = on; estable = false; } });
    }
    if (!estable) r = resuelve(piezas, circ.cables, puntas, est); // que los números correspondan al último estado
    const nom = nombres(piezas), det = {}, avisos = [], di = (t, x) => avisos.push([t, x]);
    const pilas = piezas.filter(p => p.tipo === 'bateria');
    if (!estable) di('ojo', 'El circuito no se queda quieto: un relé o un pin se prende y se apaga solo sin parar.');
    piezas.forEach(p => {
      if (p.tipo === 'transistor') { // CAMBIO v5
        const q = r.Q[p.id], s = p.canal === 'PNP' ? -1 : 1, d = det[p.id] = { v: q.vce, i: q.ic, ib: q.ib, vbe: q.vbe, p: Math.abs(q.vce * q.ic) + Math.abs(q.vbe * q.ib), est: '' };
        if (Math.abs(q.ib) > 0.05) { d.est = 'quema'; di('mal', nom[p.id] + ' se quema: por la base entran ' + C.bonito(Math.abs(q.ib), 'A') + '. Ponle una resistencia de 1 kΩ a 10 kΩ en la base.'); }
        else if (Math.abs(q.ic) > 0.6 || d.p > 0.5) { d.est = 'quema'; di('mal', nom[p.id] + ' se quema: ' + (Math.abs(q.ic) > 0.6 ? 'pasan ' + C.bonito(Math.abs(q.ic), 'A') + ' y aguanta unos 600 mA.' : 'disipa ' + C.bonito(d.p, 'W') + ' y aguanta 0,5 W.')); }
        else d.est = s * q.ic < 1e-5 ? 'corte' : s * q.vce < 0.35 ? 'ok' : 'medio';
        return;
      }
      if (p.tipo === 'rele') {
        const v = r.v(p.a) - r.v(p.b), on = !!est.rele[p.id]; det[p.id] = { v, i: r.I[p.id], ic: r.I['k' + p.id] || 0, p: Math.abs(v * r.I[p.id]), est: Math.abs(v) > 7.5 ? 'quema' : on ? 'ok' : '', on };
        if (Math.abs(v) > 7.5) di('mal', nom[p.id] + ' recibe ' + C.bonito(Math.abs(v), 'V') + ' y su bobina es de 5 V: se quema.');
        else if (!on && Math.abs(v) > 0.8) di('ojo', nom[p.id] + ' recibe solo ' + C.bonito(Math.abs(v), 'V') + ': no alcanza para mover el contacto.');
        const mando = piezas.some(q => q.tipo === 'transistor' && ['a', 'c'].some(k => r.une(q[k], p.a) || r.une(q[k], p.b)));
        if (mando && on && !piezas.some(q => q.tipo === 'diodo' && ((r.une(q.a, p.b) && r.une(q.b, p.a) && v > 0) || (r.une(q.a, p.a) && r.une(q.b, p.b) && v < 0)))) di('ojo', 'Falta un diodo en paralelo con la bobina de ' + nom[p.id] + ' (franja hacia el +). Al apagar, la bobina suelta un golpe que mata al transistor.');
        return;
      }
      const v = r.v(p.a) - r.v(p.b), i = p.tipo === 'bateria' ? -(r.I[p.id] || 0) : r.I[p.id] || 0, mA = i * 1000, d = det[p.id] = { v, i, p: Math.abs(v * i), est: '' };
      if (p.tipo === 'led') {
        d.est = mA > 30 ? 'quema' : mA >= 1 ? 'ok' : mA > 0.05 ? 'tenue' : v < -1 ? 'reves' : ''; d.brillo = Math.max(0, Math.min(1, Math.sqrt(mA / 20)));
        if (d.est === 'quema') di('mal', nom[p.id] + ' se quema: le llegan ' + C.bonito(i, 'A') + ' y aguanta unos 20 mA. Ponle una resistencia en serie de ' + C.bonito(C.comercial(Math.max(47, (Math.max(5, ...pilas.map(q => q.v)) - LED[p.color][0]) / 0.015), C.E12, 'arriba'), 'Ω') + ' o más.');
        if (d.est === 'reves') di('ojo', nom[p.id] + ' está al revés. La pata larga (+) va hacia el positivo.');
        if (d.est === 'tenue') di('ojo', nom[p.id] + ' prende muy bajito (' + C.bonito(i, 'A') + '). Baja la resistencia o sube el voltaje.');
      } else if (p.tipo === 'diodo') { d.est = mA > 1000 ? 'quema' : mA > 0.05 ? 'ok' : v < -0.5 ? 'reves' : ''; const bobina = piezas.some(q => q.tipo === 'rele' && ((r.une(p.a, q.a) && r.une(p.b, q.b)) || (r.une(p.a, q.b) && r.une(p.b, q.a)))); if (d.est === 'reves' && bobina) d.est = 'ok'; /* protege la bobina: ahí va al revés a propósito */ if (d.est === 'reves') di('ojo', nom[p.id] + ' bloquea la corriente: la franja (cátodo) va hacia el negativo.'); if (d.est === 'quema') di('mal', nom[p.id] + ' se quema: pasa más de 1 A.'); }
      else if (p.tipo === 'buzzer') { d.est = v >= 3 && mA > 3 ? 'ok' : v < -1 ? 'reves' : ''; if (d.est === 'reves') di('ojo', nom[p.id] + ' está al revés y no suena.'); }
      else if (p.tipo === 'motor') { d.est = Math.abs(v) >= 1.5 ? 'ok' : ''; d.sentido = v < 0 ? -1 : 1; }
      else if (p.tipo === 'capacitor') { d.est = v < -0.5 ? 'reves' : v > 0.5 ? 'ok' : ''; if (d.est === 'reves') di('mal', nom[p.id] + ' está al revés. Un electrolítico invertido puede reventar.'); }
      else if (p.tipo === 'resistencia') { d.est = d.p > 0.25 ? 'quema' : ''; if (d.est) di('mal', nom[p.id] + ' se recalienta: disipa ' + C.bonito(d.p, 'W') + ' y una común aguanta 1/4 W.'); }
      else if (p.tipo === 'fusible' && p.fundido) { d.est = 'quema'; di('mal', nom[p.id] + ' se fundió: protegió el circuito. Corrige la falla antes de cambiarlo.'); }
      else if (p.tipo === 'bateria') d.est = i > 1.5 ? 'corto' : '';
    });
    // CAMBIO v5: corrientes del Arduino
    let pines = null, corto5 = false;
    if (ard) {
      pines = {}; const g = r.vr('uGND');
      Object.keys(ard).concat('A0', 'A1').forEach(d => { const v = r.vr('u' + d) - g, x = ard[d], i = x && !['entrada', 'pullup'].includes(x.m) ? -r.I['u' + d] : 0; pines[d] = { v, i, on: !!est.sal[d], lee: Math.max(0, Math.min(1023, Math.round(v / 5 * 1023))) };
        if (Math.abs(i) > 0.04) di('mal', 'El pin ' + d + ' se quema: ' + (i > 0 ? 'entrega ' : 'recibe ') + C.bonito(Math.abs(i), 'A') + ' y aguanta 40 mA (mejor hasta 20). Usa una resistencia o un transistor.');
        else if (v > 5.6 || v < -0.6) di('mal', 'Al pin ' + d + ' le llegan ' + C.bonito(v, 'V') + '. Solo acepta de 0 a 5 V: se daña.'); });
      const i5 = -r.I.u5V; pines['5V'] = { v: r.vr('u5V') - g, i: i5 }; corto5 = i5 > 1.5;
      if (corto5) di('mal', 'Cortocircuito en los 5 V del Arduino: pide ' + C.bonito(i5, 'A') + '.'); else if (i5 > 0.5) di('mal', 'Los 5 V del Arduino entregan ' + C.bonito(i5, 'A') + ' y por USB el límite son unos 500 mA. Usa fuente aparte y une los GND.');
    }
    const corto = piezas.some(p => det[p.id].est === 'corto') || corto5;
    if (corto && !corto5) avisos.unshift(['mal', 'Cortocircuito: la pila entrega ' + C.bonito(Math.max(...pilas.map(p => det[p.id].i)), 'A') + '. Hay un camino del + al − casi sin resistencia.']);
    const total = pilas.reduce((s, p) => s + Math.max(0, det[p.id].i), 0) + (ard ? Math.max(0, -r.I.u5V) + Object.keys(ard).reduce((s, d) => s + Math.max(0, pines[d].i), 0) : 0);
    if (!pilas.length && !ard) di('', 'Agrega una pila para dar energía al circuito.');
    else if (!avisos.length) {
      if (total > 2e-5) di('ok', 'Funciona. ' + (pilas.length ? ard ? 'Las fuentes entregan ' : 'La pila entrega ' : 'El Arduino entrega ') + C.bonito(total, 'A') + '.');
      else if (ard && Object.values(ard).some(x => x.m === 'parpadea')) di('ok', 'Funciona. Ahora mismo está en la parte apagada.');
      else di('', 'No circula corriente: el camino está abierto. Revisa cables, interruptores y columnas.');
    }
    return { det, avisos, corto, total, fundidos, rele: est.rele, pines, nombres: nom, lectura: puntas ? r.v(puntas[0]) - r.v(puntas[1]) : null };
  }

  // ───────── Ejemplos listos (los del laboratorio original, más un divisor de voltaje) ─────────
  function armar(ramas, v) {
    const o = { piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: v || 9 }], cables: [] };
    let id = 2, c = 1;
    ramas.forEach(rama => {
      o.cables.push(['+:' + c, 't:' + c + ':0']);
      rama.forEach((x, k) => { const f = k % 2 ? 3 : 1, [tipo, mas] = Array.isArray(x) ? x : [x, {}]; o.piezas.push(Object.assign({ id: id++, tipo, a: 't:' + c + ':' + f, b: 't:' + (c + 4) + ':' + f }, TIPOS[tipo].ini, mas)); c += 4; });
      o.cables.push(['t:' + c + ':4', '-:' + c]); c += 1;
    });
    return o;
  }
  const R = ohm => ['resistencia', { ohm }], L = color => ['led', { color }], ON = { on: true };
  const EJEMPLOS = [
    ['led', 'LED simple', () => armar([[R(470), L('rojo')]])],
    ['interruptor', 'LED con interruptor', () => armar([[['interruptor', ON], R(470), L('rojo')]])],
    ['pulsador', 'LED con pulsador', () => armar([['pulsador', R(470), L('verde')]])],
    ['serie', '2 LED en serie', () => armar([[R(330), L('rojo'), L('verde')]])],
    ['paralelo', '2 LED en paralelo', () => armar([[R(470), L('rojo')], [R(470), L('verde')]])],
    ['tres', '3 LED en paralelo', () => armar([[R(470), L('rojo')], [R(470), L('amarillo')], [R(470), L('verde')]])],
    ['pot', 'LED con potenciómetro', () => armar([[R(220), ['potenciometro', { ohm: 5000, pos: 20 }], L('amarillo')]])],
    ['ldr', 'LED con LDR', () => armar([[R(220), ['ldr', { luz: 'sol' }], L('blanco')]])],
    ['diodo', 'Diodo y LED', () => armar([['diodo', R(470), L('rojo')]])],
    ['motor', 'Motor con interruptor', () => armar([[['interruptor', ON], 'motor']], 6)],
    ['motorled', 'Motor y LED', () => armar([['motor'], [R(470), L('verde')]], 6)],
    ['buzzer', 'Buzzer y LED', () => armar([['buzzer'], [R(470), L('rojo')]])],
    ['dobles', '2 interruptores en serie', () => armar([[['interruptor', ON], ['interruptor', ON], R(470), L('rojo')]])],
    ['divisor', 'Divisor de voltaje', () => armar([[R(1000), R(2000)]], 5)],
    ['fusible', 'Fusible de protección', () => armar([[['fusible', { ma: 250 }], R(470), L('rojo')]])]
  ];

  // ───────── CAMBIO v5: ejemplos con transistor, relé y Arduino ─────────
  const pz = l => l.map(([tipo, h, mas], i) => { const p = Object.assign({ id: i + 1, tipo }, TIPOS[tipo].ini, mas); (TIPOS[tipo].patas || ['a', 'b']).forEach((k, n) => { p[k] = h[n]; }); return p; });
  const u = (n, k) => 'u:' + (PINES.indexOf(n) + (k || 0));
  EJEMPLOS.push(
    ['transistor', 'Transistor como interruptor', () => ({ piezas: pz([['bateria', ['+:0', '-:0'], { v: 9 }], ['pulsador', ['t:1:1', 't:5:1'], { on: true }], ['resistencia', ['t:5:3', 't:9:3'], { ohm: 10000 }], ['transistor', ['t:7:1', 't:9:1', 't:11:1']], ['led', ['t:17:3', 't:13:3'], { color: 'rojo' }], ['resistencia', ['t:21:1', 't:17:1'], { ohm: 470 }]]), cables: [['+:1', 't:1:0'], ['+:21', 't:21:0'], ['t:13:0', 't:7:0'], ['t:11:4', '-:11']] })],
    ['luz', 'Luz automática (se prende de noche)', () => ({ piezas: pz([['bateria', ['+:0', '-:0'], { v: 9 }], ['resistencia', ['t:1:1', 't:5:1'], { ohm: 100000 }], ['ldr', ['t:5:3', 't:1:3'].map((h, i) => (i ? 'b:5:3' : 'b:1:3')), { luz: 'oscuro' }], ['transistor', ['t:9:3', 't:11:3', 't:13:3']], ['led', ['t:18:1', 't:14:1'], { color: 'blanco' }], ['resistencia', ['t:22:3', 't:18:3'], { ohm: 330 }]]), cables: [['+:1', 't:1:0'], ['t:5:4', 'b:1:0'], ['b:5:4', '-:5'], ['t:5:0', 't:11:0'], ['t:13:4', '-:13'], ['t:9:0', 't:14:0'], ['+:22', 't:22:0']] })],
    ['rele', 'Relé con transistor y motor', () => ({ piezas: pz([['bateria', ['+:0', '-:0'], { v: 5 }], ['pulsador', ['t:1:1', 't:5:1'], { on: true }], ['resistencia', ['t:5:3', 't:9:3'], { ohm: 1000 }], ['transistor', ['t:11:1', 't:9:1', 't:7:1'].map((h, i) => ['t:7:1', 't:9:1', 't:11:1'][i])], ['rele', ['t:16:4', 'b:16:0', 't:19:4', 't:22:4', 'b:22:0']], ['diodo', ['b:16:3', 'b:12:3']], ['motor', ['b:26:2', 'b:22:2'].map((h, i) => ['t:23:1', 't:27:1'][i])]]), cables: [['+:1', 't:1:0'], ['t:11:4', '-:11'], ['t:7:0', 'b:16:1'], ['+:16', 't:16:0'], ['b:12:1', 't:16:1'], ['+:19', 't:19:0'], ['t:22:0', 't:23:0'], ['t:27:4', '-:27']] })],
    ['blink', 'Arduino: LED que parpadea', () => ({ piezas: pz([['resistencia', ['b:8:1', 'b:12:1'], { ohm: 220 }], ['led', ['b:12:3', 'b:16:3'], { color: 'rojo' }]]), cables: [[u('D13'), 'b:8:4'], ['b:16:4', u('GND')]], arduino: { D13: { m: 'parpadea', ms: 500 } } })],
    ['boton', 'Arduino: botón que prende un LED', () => ({ piezas: pz([['pulsador', ['b:2:1', 'b:6:1'], { on: true }], ['resistencia', ['b:10:1', 'b:14:1'], { ohm: 220 }], ['led', ['b:14:3', 'b:18:3'], { color: 'verde' }]]), cables: [[u('D2'), 'b:2:4'], ['b:6:4', u('GND')], [u('D9'), 'b:10:4'], ['b:18:4', u('GND', 1)]], arduino: { D2: { m: 'pullup' }, D9: { m: 'inverso', de: 'D2' } } })],
    ['noche', 'Arduino: luz nocturna con LDR', () => ({ piezas: pz([['ldr', ['b:2:1', 'b:6:1'], { luz: 'oscuro' }], ['resistencia', ['b:6:3', 'b:10:3'], { ohm: 10000 }], ['resistencia', ['b:13:1', 'b:17:1'], { ohm: 220 }], ['led', ['b:17:3', 'b:21:3'], { color: 'blanco' }]]), cables: [[u('5V'), 'b:2:4'], ['b:6:4', u('A0')], ['b:10:4', u('GND')], [u('D9'), 'b:13:4'], ['b:21:4', u('GND', 1)]], arduino: { D9: { m: 'menor', de: 'A0', um: 400 } } })]
  );

  const encendidos = (c, s) => c.piezas.filter(p => p.tipo === 'led' && s.det[p.id].est === 'ok').length;
  const tiene = (c, f) => c.piezas.some(f), sano = s => !s.avisos.some(a => a[0] === 'mal');
  const RETOS = [ // también del laboratorio original
    ['LED seguro', 'Prende un LED con una resistencia de 470 Ω o más.', (c, s) => sano(s) && encendidos(c, s) > 0 && tiene(c, p => p.tipo === 'resistencia' && p.ohm >= 470)],
    ['Dos en el mismo camino', 'Prende dos LED en serie: por los dos pasa la misma corriente.', (c, s) => {
      const l = c.piezas.filter(p => p.tipo === 'led' && s.det[p.id].est === 'ok'); return sano(s) && l.length >= 2 && l.every(p => Math.abs(s.det[p.id].i - s.total) < s.total * 0.02);
    }],
    ['Con interruptor', 'Un interruptor que de verdad prenda y apague el LED.', (c, s) => sano(s) && encendidos(c, s) > 0 && c.piezas.some(p => p.tipo === 'interruptor' && p.on && encendidos(c, simula({ piezas: c.piezas.map(q => (q === p ? Object.assign({}, q, { on: false }) : q)), cables: c.cables })) < encendidos(c, s))],
    ['Regula el brillo', 'Prende un LED pasando por un potenciómetro.', (c, s) => sano(s) && encendidos(c, s) > 0 && tiene(c, p => p.tipo === 'potenciometro' && Math.abs(s.det[p.id].i) > 0.001)],
    ['Independientes', 'Dos LED en paralelo, cada uno con su propia corriente.', (c, s) => { const l = c.piezas.filter(p => p.tipo === 'led' && s.det[p.id].est === 'ok'); return sano(s) && l.length >= 2 && l.every(p => s.det[p.id].i < s.total * 0.9); }]
  ];

  /** Traduce la configuración de los pines a un programa real de Arduino. */
  function codigo(ard) {
    const e = Object.entries(ard || {}), n = d => d.replace('D', ''), def = [], set = [], loop = [], mod = {};
    e.forEach(([d, x]) => { mod[d] = x.m === 'entrada' ? 'INPUT' : x.m === 'pullup' ? 'INPUT_PULLUP' : 'OUTPUT'; if (x.de && x.de[0] === 'D' && !ard[x.de]) mod[x.de] = 'INPUT'; });
    Object.keys(mod).sort((a, b) => n(a) - n(b)).forEach(d => set.push('  pinMode(' + n(d) + ', ' + mod[d] + ');'));
    e.forEach(([d, x]) => {
      const p = n(d);
      if (x.m === 'alto') set.push('  digitalWrite(' + p + ', HIGH);');
      if (x.m === 'bajo') set.push('  digitalWrite(' + p + ', LOW);');
      if (x.m === 'parpadea') { def.push('const unsigned long MS_' + p + ' = ' + x.ms + '; // tiempo del pin ' + p); loop.push('  digitalWrite(' + p + ', (millis() / MS_' + p + ') % 2 == 0);'); }
      if (x.m === 'copia') loop.push('  digitalWrite(' + p + ', digitalRead(' + n(x.de) + '));');
      if (x.m === 'inverso') loop.push('  digitalWrite(' + p + ', !digitalRead(' + n(x.de) + '));');
      if (x.m === 'menor' || x.m === 'mayor') { def.push('const int LIMITE_' + p + ' = ' + x.um + '; // se compara con ' + x.de); loop.push('  digitalWrite(' + p + ', analogRead(' + x.de + ') ' + (x.m === 'menor' ? '<' : '>') + ' LIMITE_' + p + ');'); }
    });
    return '// Hecho con LabCel Electronics\n' + (def.length ? def.join('\n') + '\n' : '') + '\nvoid setup() {\n' + set.join('\n') + (set.length ? '\n' : '') + '}\n\nvoid loop() {\n' + loop.join('\n') + (loop.length ? '\n' : '') + '}\n';
  }

  return { PINES, DIGITALES, MODOS, patas, limpiaArduino, codigo, COLS, LED, PILAS, LUZ, TIPOS, EJEMPLOS, RETOS, hoyo, red, limpiaCircuito, nombres, simula };
});
