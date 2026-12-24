/* LabCel Electronics — plano del tablero: calcula cada circuito y dibuja el diagrama unifilar (nuevo en v5). */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./calculos.js'));
  else raiz.Plano = fabrica(raiz.Calc);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const MAX = 24, FASES = ['R', 'S', 'T'], TABLEROS = [8, 12, 18, 24, 36, 48, 60, 72], VOLT = { mono: 220, bi: 230, tri: 380 };
  const INICIAL = {
    nombre: '', tipo: 'mono', fs: 60, dist: 10, dif: 'general',
    circuitos: [['luces', 'Iluminación', 600, 25], ['tomas', 'Tomas sala y cuartos', 2500, 20], ['tomas', 'Tomas cocina', 2500, 12], ['ducha', 'Ducha', 5400, 15]].map(([uso, nombre, w, d]) => ({ uso, nombre, w, d, tri: false }))
  };
  const txt = (v, n) => (typeof v === 'string' ? v : '').slice(0, n), num = (v, a, b, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Math.min(b, Math.max(a, Number(v))) : d);
  function limpia(o) {
    if (!o || typeof o !== 'object') return JSON.parse(JSON.stringify(INICIAL));
    return {
      nombre: txt(o.nombre, 60), tipo: Object.hasOwn(VOLT, o.tipo) ? o.tipo : 'mono', fs: [40, 60, 80, 100].includes(Number(o.fs)) ? Number(o.fs) : 60, dist: num(o.dist, 1, 300, 10), dif: o.dif === 'cada' ? 'cada' : 'general',
      circuitos: (Array.isArray(o.circuitos) ? o.circuitos : []).filter(c => c && typeof c === 'object').slice(0, MAX).map(c => ({ uso: Object.hasOwn(C.USOS, c.uso) ? c.uso : 'otro', nombre: txt(c.nombre, 40), w: num(c.w, 0, 100000, 0), d: num(c.d, 1, 300, 10), tri: c.tri === true }))
    };
  }

  function calcula(p) {
    if (!p.circuitos.length) return { error: 'Agrega al menos un circuito.' };
    const v = VOLT[p.tipo], carga = { R: 0, S: 0, T: 0 }, avisos = [];
    const l = p.circuitos.map((c, i) => {
      const u = C.USOS[c.uso], tri = p.tipo === 'tri' && c.tri, tipo = tri ? 'tri' : p.tipo === 'bi' ? 'bi' : 'mono';
      const r = C.circuito({ tipo, tension: VOLT[tipo], w: c.w, fp: Number(u[2]), distancia: c.d, material: 'cu', caidaMax: 3, continua: u[3] === 'si', minimos: { awg: u[4], breaker: u[5] } });
      return Object.assign({ n: i + 1, tipo, dif30: !!u[6], r: r.error ? null : r, error: r.error || '', fase: '' }, c, { tri });
    });
    const malo = l.find(c => c.error); if (malo) return { error: 'Circuito ' + malo.n + ' (' + (malo.nombre || 'sin nombre') + '): ' + malo.error, circuitos: l };
    if (p.tipo === 'tri') { // reparte de mayor a menor en la fase más liviana
      l.filter(c => c.tri).forEach(c => { c.fase = 'RST'; FASES.forEach(f => { carga[f] += c.w / 3; }); });
      l.filter(c => !c.tri).sort((a, b) => b.w - a.w || a.n - b.n).forEach(c => { const f = FASES.reduce((m, x) => (carga[x] < carga[m] - 1e-9 ? x : m), 'R'); c.fase = f; carga[f] += c.w; });
    }
    const total = l.reduce((s, c) => s + c.w, 0), alto = Math.max(carga.R, carga.S, carga.T);
    const base = p.tipo === 'tri' ? alto * 3 : total; // en trifásico manda la fase más cargada
    const mayor = Math.max(...l.map(c => (p.tipo === 'tri' && !c.tri ? c.w * 3 : c.w))), demanda = Math.max(base * p.fs / 100, mayor);
    const ramal = Math.max(...l.map(c => c.r.breaker)), g = C.circuito({ tipo: p.tipo, tension: v, w: demanda * 1.25, fp: 0.95, distancia: p.dist, material: 'cu', caidaMax: 2, continua: false, minimos: { awg: '8', breaker: ramal } });
    if (g.error) return { error: 'Acometida: ' + g.error, circuitos: l };
    if (g.breaker === ramal) avisos.push('El general y un ramal son de ' + ramal + ' A: ante una falla pueden saltar los dos. Si el cable de la acometida lo permite, sube el general un paso.');
    if (p.tipo === 'tri' && total > 0) { const des = (alto - Math.min(carga.R, carga.S, carga.T)) / alto * 100; if (des > 20) avisos.push('Las fases quedan con ' + Math.round(des) + ' % de diferencia. Reparte mejor o agrega circuitos.'); }
    if (p.dif === 'general' && l.length > 6) avisos.push('Con un solo diferencial, una fuga deja a oscuras todo. Con tantos circuitos conviene uno por circuito.');
    if (p.dif === 'general' && !g.diferencial) return { error: 'No hay diferencial general de ' + g.breaker + ' A. Elige uno por circuito.', circuitos: l };
    const modulos = g.alim.polos + (p.dif === 'general' ? g.alim.polos : 0) + l.reduce((s, c) => s + c.r.alim.polos * (p.dif === 'cada' && c.dif30 ? 2 : 1), 0);
    return { circuitos: l, total, demanda, i: demanda / ((p.tipo === 'tri' ? Math.sqrt(3) : 1) * v * 0.95), v, general: g, carga: p.tipo === 'tri' ? carga : null, modulos, tablero: TABLEROS.find(t => t >= modulos * 1.2) || null, avisos, dif: p.dif };
  }

  function materiales(r) {
    if (r.error) return [];
    const m = new Map(), pon = (clave, desc, unidad, cant) => { const x = m.get(clave) || { clave, desc, unidad, cant: 0 }; x.cant += cant; m.set(clave, x); };
    const mmq = c => String(c.com).replace('.', ',');
    const cables = (g, dif) => C.materialesCircuito(g, dif).forEach(x => { const [t, a, b] = x.clave.split('|'); if (t === 'cable') pon(x.clave, 'Cable Cobre ' + b + ' AWG (' + mmq(C.CABLES[a].lista.find(q => q.awg === b)) + ' mm²)', 'm', x.cant); else pon(x.clave, x.desc, x.unidad, x.cant); });
    cables(r.general, r.dif === 'general'); r.circuitos.forEach(c => cables(c.r, r.dif === 'cada' && c.dif30));
    if (r.tablero) pon('tablero|' + r.tablero, 'Tablero de ' + r.tablero + ' módulos con riel DIN', 'pza', 1);
    const o = { cable: 0, tubo: 1, tm: 2, rcd: 3, tablero: 4 };
    return [...m.values()].sort((a, b) => o[a.clave.split('|')[0]] - o[b.clave.split('|')[0]]);
  }

  // ───────── Dibujo (blanco y negro, para imprimir) ─────────
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), kw = w => (w >= 1000 ? String(Math.round(w / 10) / 100).replace('.', ',') + ' kW' : Math.round(w) + ' W');
  const T = (x, y, s, o) => '<text x="' + x + '" y="' + y + '"' + (o || '') + '>' + esc(s) + '</text>';
  /** Termomagnético: contacto fijo con cruz y contacto móvil inclinado. Ocupa 40 de alto. */
  const TM = (x, y) => '<path d="M' + x + ' ' + y + 'v8M' + (x - 4) + ' ' + (y + 4) + 'l8 8m0 -8l-8 8M' + (x - 11) + ' ' + (y + 10) + 'L' + x + ' ' + (y + 30) + 'v10"/>';
  const RCD = (x, y) => '<path d="M' + x + ' ' + y + 'v8M' + (x - 11) + ' ' + (y + 10) + 'L' + x + ' ' + (y + 28) + 'v12"/><ellipse cx="' + x + '" cy="' + (y + 34) + '" rx="8" ry="3.500"/><path d="M' + (x - 8) + ' ' + (y + 34) + 'h-7v-15h7" stroke-dasharray="2 2"/>';
  const rayas = (x, y, n) => '<path d="' + Array.from({ length: n }, (_, i) => 'M' + (x - 5) + ' ' + (y + i * 4 + 3) + 'l10 -6').join('') + '"/>';
  const parte = (s, n) => { const w = s.split(/\s+/), l = ['']; w.forEach(q => { q = q.slice(0, n); if ((l[l.length - 1] + ' ' + q).trim().length <= n) l[l.length - 1] = (l[l.length - 1] + ' ' + q).trim(); else l.push(q); }); return l.slice(0, 2); };

  function dibuja(r) {
    if (r.error) return '';
    const POR = 8, W = 108, filas = Math.ceil(r.circuitos.length / POR), AN = Math.max(640, Math.min(POR, r.circuitos.length) * W + 60), g = r.general, cada = r.dif === 'cada', H0 = r.dif === 'general' ? 262 : 206, HF = cada ? 290 : 240, AL = H0 + filas * HF;
    const mmq = c => String(c.com).replace('.', ',') + ' mm²', x0 = 70, izq = ' text-anchor="start"';
    let s = '<svg viewBox="0 0 ' + AN + ' ' + AL + '" xmlns="http://www.w3.org/2000/svg" class="unifilar' + (filas > 1 ? ' grande' : '') + '" role="img" aria-label="Diagrama unifilar con ' + r.circuitos.length + ' circuitos"><rect width="' + AN + '" height="' + AL + '" fill="#fff"/><g fill="none" stroke="#111" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round">';
    let t = '';
    s += '<rect x="' + (x0 - 22) + '" y="12" width="44" height="30" rx="3"/><path d="M' + x0 + ' 42v46"/>' + rayas(x0, 56, g.hilos);
    t += T(x0, 32, 'kWh', ' font-weight="700"') + T(x0 + 34, 24, 'Medidor', izq + ' font-weight="700"') + T(x0 + 34, 39, r.v + ' V, ' + g.alim.nombre.toLowerCase(), izq) + T(x0 + 18, 68, g.cable.awg + ' AWG (' + mmq(g.cable) + ') + tierra ' + g.pe.awg + ' AWG, tubo ' + g.tubo.t + ', ' + String(g.p.distancia).replace('.', ',') + ' m', izq);
    s += TM(x0, 88); t += T(x0 + 18, 106, 'General ' + g.alim.polos + 'P ' + g.breaker + ' A', izq + ' font-weight="700"') + T(x0 + 18, 121, 'Demanda ' + kw(r.demanda) + ' (instalado ' + kw(r.total) + ')', izq);
    let y = 128;
    if (r.dif === 'general') { s += '<path d="M' + x0 + ' 128v14"/>' + RCD(x0, 142); t += T(x0 + 18, 162, 'Diferencial ' + g.alim.polos + 'P ' + g.diferencial + ' A, 30 mA', izq + ' font-weight="700"'); y = 182; }
    s += '<path d="M' + x0 + ' ' + y + 'V' + (H0 - 30) + '"/>';
    for (let f = 0; f < filas; f++) {
      const c = r.circuitos.slice(f * POR, f * POR + POR), yb = H0 - 30 + f * HF, xi = 30 + W / 2;
      s += '<path stroke-width="4" d="M' + Math.min(x0, xi - 16) + ' ' + yb + 'H' + (30 + c.length * W - W / 2 + 16) + '"/>';
      if (filas > 1) s += '<path stroke-width="2.500" d="M' + Math.min(x0, xi - 16) + ' ' + yb + 'H12' + (f ? 'V' + (yb - HF) : '') + '"/>';
      c.forEach((q, i) => {
        const x = xi + i * W; let yy = yb; s += '<path d="M' + x + ' ' + yy + 'v12"/>' + TM(x, yy + 12); t += T(x + 9, yy + 26, q.r.alim.polos + 'P', izq) + T(x + 9, yy + 40, q.r.breaker + ' A', izq + ' font-weight="700"'); yy += 52;
        if (cada) { if (q.dif30) { s += '<path d="M' + x + ' ' + yy + 'v6"/>' + RCD(x, yy + 6); t += T(x + 11, yy + 22, 'ΔI ' + q.r.diferencial + ' A', izq) + T(x + 11, yy + 35, '30 mA', izq); } else s += '<path d="M' + x + ' ' + yy + 'v50"/>'; yy += 50; }
        s += '<path d="M' + x + ' ' + yy + 'v44m-4 -8l4 8l4 -8"/>' + rayas(x, yy + 12, q.r.hilos);
        t += T(x + 9, yy + 16, q.r.cable.awg + ' AWG', izq) + T(x + 9, yy + 29, 'tubo ' + q.r.tubo.t, izq); yy += 44;
        s += '<circle cx="' + x + '" cy="' + (yy + 13) + '" r="12"/>'; t += T(x, yy + 17, q.n, ' font-weight="700"'); parte(q.nombre || C.USOS[q.uso][0], 16).forEach((w, k) => { t += T(x, yy + 41 + k * 13, w, ' font-weight="600"'); });
        t += T(x, yy + 69, kw(q.w) + (q.fase ? ' · ' + q.fase : ''));
      });
    }
    return s + '</g><g fill="#111" font-size="11" text-anchor="middle" font-family="Segoe UI,Roboto,sans-serif">' + t + '</g></svg>';
  }
  return { MAX, INICIAL, VOLT, limpia, calcula, materiales, dibuja, kw };
});
