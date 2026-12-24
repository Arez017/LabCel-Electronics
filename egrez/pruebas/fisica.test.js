const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/fisica.js');
const cerca = (a, b, t = 1e-9, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * t, 1e-300), `${m} ${a} ≠ ${b}`);
const ej = q => Object.fromEntries(q.v.map(v => [v.k, F.base(v.x, v.t, v.u)]));

test('hay muchas fórmulas, sin repetir y completas', () => {
  assert.ok(F.FORMULAS.length >= 60, String(F.FORMULAS.length)); assert.equal(new Set(F.FORMULAS.map(q => q.id)).size, F.FORMULAS.length);
  for (const q of F.FORMULAS) { assert.ok(F.GRUPOS[q.g] && q.nombre && q.idea && q.ver, q.id); q.v.forEach(v => assert.ok(F.UNIDADES[v.t] && F.UNIDADES[v.t][2][v.u], q.id + ' ' + v.k)); assert.deepEqual(Object.keys(q.e || q.r).sort(), q.v.map(v => v.k).sort(), q.id); }
});
test('análisis dimensional: las unidades cuadran en todas las de producto', () => {
  for (const q of F.FORMULAS) if (q.e) for (let i = 0; i < 6; i++) { const s = q.v.reduce((a, v) => a + q.e[v.k] * (F.UNIDADES[v.t][1][i] || 0), 0); assert.equal(s, (q.dim || [])[i] || 0, q.id + ' dimensión ' + i); }
});
test('cada despeje es coherente: calculo uno y recupero todos los demás', () => {
  let s = 3; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const q of F.FORMULAS) for (let n = 0; n < 25; n++) {
    const o = ej(q); q.v.forEach(v => { if (v.max == null && o[v.k]) o[v.k] *= 0.5 + az(); });
    const p = q.v[0].k; let r = F.resuelve(q, p, o); if (r.error) continue; o[p] = r.x; if (r.aviso) continue;
    for (const v of q.v) { if (q.id === 'serie' || true) { r = F.resuelve(q, v.k, o); if (r.error && o[v.k] === 0) continue; assert.ok(!r.error, q.id + ' ' + v.k + ' ' + r.error); if (Math.abs(o[v.k]) > 1e-9 || v.t === 'energia') cerca(r.x, o[v.k], 1e-6, q.id + '.' + v.k); } }
  }
});
test('con el ejemplo inicial se puede despejar cualquier letra', () => {
  for (const q of F.FORMULAS) for (const v of q.v) { const r = F.resuelve(q, v.k, Object.assign(ej(q), Object.fromEntries([[q.v[0].k, F.resuelve(q, q.v[0].k, ej(q)).x]]))); assert.ok(!r.error, q.id + '.' + v.k + ': ' + r.error); }
});
test('valores conocidos', () => {
  const c = (id, k, o) => { const q = F.busca(id), r = F.resuelve(q, k, Object.assign(ej(q), o)); assert.ok(!r.error, id + r.error); return r.x; };
  cerca(c('energia', 'E'), 216000); cerca(c('cinetica', 'Ec'), 3500); cerca(c('potencial', 'Ep'), 6867); cerca(c('masaenergia', 'E'), 8.98755e13, 1e-5); cerca(c('trabajo', 'W'), 100); cerca(c('trabajo', 'W', { θ: 60 }), 50);
  cerca(c('costo', 'Costo'), 45); cerca(c('eficiencia', 'η'), 0.85); cerca(c('ohm', 'I'), 0.5); cerca(c('potvr', 'P'), 1000); cerca(c('potvr', 'P', { V: 110 }), 250); cerca(c('joule', 'E'), 12000); cerca(c('carga', 'Q'), 7200); cerca(c('bateria', 'E') / 3600, 19.25);
  cerca(c('resistividad', 'R'), 0.344); cerca(c('paralelo', 'Rt'), 110); cerca(c('rtemp', 'R'), 11.965); cerca(c('trifasica', 'P'), 5594.5, 1e-4); cerca(c('pico', 'Vp'), 311.13, 1e-4); cerca(c('trafo', 'V₂'), 12); cerca(c('xc', 'Xc'), 318.31, 1e-4); cerca(c('xl', 'XL'), 31.416, 1e-4); cerca(c('resonancia', 'f'), 1.5915e6, 1e-4);
  cerca(c('ecap', 'E'), 5.4); cerca(c('coulomb', 'F'), 0.89876, 1e-4); cerca(c('hilo', 'B'), 4e-5, 1e-9); cerca(c('caida', 't', { h: 19.62 }), 2); cerca(c('mruv2', 't'), 10); cerca(c('mruv2', 't', { a: 0, 'v₀': 5 }), 20); cerca(c('mruv3', 'v'), 20); cerca(c('giro', 'v'), 17.907, 1e-4); cerca(c('potgiro', 'P'), 759.2, 1e-4); cerca(c('centripeta', 'F'), 2000);
  cerca(c('calor', 'Q'), 293020); cerca(c('conduccion', 'P'), 800); cerca(c('dilatacion', 'ΔL'), 0.0048); cerca(c('fahrenheit', '°F', { '°C': -40 }), -40); cerca(c('gas', 'p') / 101325, 1.0023, 1e-3); cerca(c('hidro', 'p'), 98100); cerca(c('bomba', 'P'), 392.4); cerca(c('antena', 'λ'), 0.12491, 1e-4); cerca(c('foton', 'E') / 1.602176634e-19, 2.6054, 1e-3); cerca(c('decibel', 'L'), 60); cerca(c('snell', 'θ₂'), 22.08, 1e-3);
});
test('lo que dicen las comparaciones es cierto', () => {
  const kwh = F.resuelve(F.busca('masaenergia'), 'E', { m: 0.001 }).x / 3.6e6; assert.ok(kwh > 24e6 && kwh < 26e6); // «25 millones de kWh»
  cerca(F.resuelve(F.busca('antena'), 'λ', { f: 2.4e9 }).x / 4, 0.0312, 1e-2); cerca(9 * 10 * 3600, 5400 * 60); // foco 10 h = ducha 1 min
});
test('despejes escritos', () => {
  const d = (id, k) => F.despeje(F.busca(id), k);
  assert.equal(d('energia', 't'), '{E} ÷ {P}'); assert.equal(d('cinetica', 'v'), '√(2 · {Ec} ÷ {m})'); assert.equal(d('cinetica', 'Ec'), '{m} · {v}² ÷ 2'); assert.equal(d('xc', 'C'), '1 ÷ (2π · {Xc} · {f})'); assert.equal(d('potir', 'I'), '√({P} ÷ {R})'); assert.equal(d('trafo', 'V₂'), '{V₁} · {N₂} ÷ {N₁}'); assert.equal(d('periodo', 'f'), '1 ÷ {T}'); assert.equal(d('resonancia', 'f'), '√(1 ÷ (4π² · {L} · {C}))'); assert.equal(d('potvr', 'V'), '√({P} · {R})');
});
test('errores claros', () => {
  const r = (id, k, o) => F.resuelve(F.busca(id), k, Object.assign(ej(F.busca(id)), o));
  assert.match(r('energia', 'E', { P: NaN }).error, /Falta potencia/); assert.match(r('ohm', 'R', { I: 0 }).error, /cero/); assert.match(r('activa', 'P', { cosφ: 1.5 }).error, /no puede pasar de 1/); assert.match(r('cinetica', 'v', { Ec: -5 }).error, /negativos/); assert.match(r('eficiencia', 'η', { Psale: 2000 }).aviso, /100 %/); assert.ok(r('snell', 'θ₂', { 'n₁': 2.4, 'θ₁': 80, 'n₂': 1 }).error); assert.match(r('serie', 'R₁', { Rt: 10 }).aviso, /negativo/);
});
test('unidades ida y vuelta, y números bonitos', () => {
  for (const [k, u] of Object.entries(F.UNIDADES)) u[2].forEach((_, i) => cerca(F.desde(F.base(37, k, i), k, i), 37, 1e-9, k + i));
  cerca(F.desde(F.base(212, 'temp', 1), 'temp', 0), 100); cerca(F.desde(F.base(0, 'temp', 0), 'temp', 2), 273.15); cerca(F.desde(F.base(1, 'energia', 4), 'energia', 0), 3.6e6);
  assert.equal(F.numero(324000), '324.000'); assert.equal(F.numero(0.05), '0,05'); assert.equal(F.numero(9e13), '9 × 10¹³'); assert.equal(F.numero(6.626e-34), '6,626 × 10⁻³⁴'); assert.equal(F.numero(-1234.5), '−1.234,5'); assert.equal(F.numero(0), '0'); assert.equal(F.numero(1 / 3), '0,33333');
});
