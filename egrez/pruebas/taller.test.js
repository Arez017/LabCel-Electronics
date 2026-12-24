const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/diagnostico.js'), P = require('../js/plano.js'), F = require('../js/proforma.js'), C = require('../js/calculos.js');
const tit = r => r.titulo || r.error;

test('consumo: cada caso cae en su diagnóstico', () => {
  const c = (antes, pico, forma) => tit(G.consumo({ antes, pico, forma }));
  assert.match(c(1200, NaN), /Corto en una línea principal/); assert.match(c(90, NaN), /Fuga fuerte/); assert.match(c(12, NaN), /Fuga leve/); assert.match(c(0, NaN), /aprieta encendido/i); assert.match(c(NaN), /antes/);
  assert.match(c(0, 0, 'nada'), /No reacciona/); assert.match(c(1, 40, 'fijo'), /PMIC/); assert.match(c(1, 120, 'fijo'), /memoria/); assert.match(c(1, 400, 'fijo'), /medio arranque/); assert.match(c(1, 1500, 'fijo'), /secundaria/); assert.match(c(1, 300, 'bucle'), /bucle/); assert.match(c(1, 900, 'normal'), /arranca bien/); assert.match(c(1, 2600, 'normal'), /secundaria/);
});
test('todo diagnóstico trae causas y pasos, en todo el rango', () => {
  const ok = r => { if (r.error) return; assert.ok(['ok', 'ojo', 'mal'].includes(r.nivel)); assert.ok(r.titulo && r.causas.length && r.pasos.length, r.titulo); };
  for (const a of [0, 4, 5, 49, 50, 299, 300, 5000]) for (const p of [0, 9, 10, 59, 60, 199, 200, 799, 800, 2001]) for (const f of ['nada', 'fijo', 'bucle', 'normal']) ok(G.consumo({ antes: a, pico: p, forma: f }));
  for (const v of [0, 1, 4.3, 5, 9, 20]) for (const a of [0, 0.1, 0.4, 2, 5]) ok(G.carga({ v, a }));
  for (const k of Object.keys(G.LINEAS)) for (const o of [0, 0.5, 3, 20, 500, 1e5]) ok(G.linea({ linea: k, ohm: o }));
});
test('línea: nunca sugiere inyectar más que el voltaje normal y el CPU bajo no es corto', () => {
  const max = { vbat: 4.4, principal: 4.4, vbus: 5, v18: 1.8, v30: 3.3, ram: 1.1, cpu: 1.1 }; for (const k in max) assert.ok(G.LINEAS[k][4] <= max[k], k);
  assert.equal(G.linea({ linea: 'cpu', ohm: 0.8 }).nivel, 'ojo'); assert.equal(G.linea({ linea: 'vbat', ohm: 2 }).nivel, 'mal'); assert.equal(G.linea({ linea: 'cpu', ohm: 5 }).nivel, 'ok');
});
test('conector en modo diodo', () => {
  assert.equal(G.conector({ vbus: 0.5, dp: 0.45, dm: 0.46, cc1: 0.6, cc2: 0.61 }).nivel, 'ok'); assert.equal(G.conector({ dp: 0.45, dm: 0.6 }).nivel, 'ojo'); assert.equal(G.conector({ dp: 0 }).nivel, 'mal'); assert.equal(G.conector({ dm: Infinity, vbus: Infinity }).nivel, 'mal'); assert.equal(G.conector({ vbus: Infinity }).nivel, 'ojo'); assert.ok(G.conector({ vbus: NaN }).error);
  assert.equal(G.USBC.a.length, 12); assert.equal(G.USBC.b.length, 12); G.USBC.a.concat(G.USBC.b).forEach(s => assert.ok(G.info(s), s));
});
test('batería: manda lo peor y la hinchada no se carga', () => {
  assert.equal(G.bateria({ v: 3.9, disenio: 4000, medido: 3700, mohm: 90 }).nivel, 'ok'); assert.equal(G.bateria({ v: 3.9, disenio: 4000, medido: 2000, mohm: 160 }).nivel, 'mal'); assert.equal(G.bateria({ v: 2 }).nivel, 'mal'); assert.match(G.bateria({ hinchada: true, v: 3.9 }).pasos[0], /No la cargues/); assert.ok(G.bateria({}).error);
});

test('plano de la casa de ejemplo', () => {
  const r = P.calcula(P.limpia(null)); assert.equal(r.error, undefined); assert.equal(r.total, 11000); assert.equal(r.demanda, 6600); assert.equal(r.general.breaker, 40); assert.equal(r.circuitos[3].r.breaker, 25); assert.equal(r.modulos, 12); assert.equal(r.tablero, 18);
  const m = P.materiales(r); assert.ok(m.every(x => x.cant > 0)); assert.equal(new Set(m.map(x => x.clave)).size, m.length); assert.equal(m.filter(x => x.clave.startsWith('tm|')).reduce((s, x) => s + x.cant, 0), 5); assert.equal(m.filter(x => x.clave.startsWith('rcd')).length, 1);
});
test('plano al azar: general ≥ ramales, cable ≥ breaker, fases repartidas y dibujo sano', () => {
  let s = 5; const az = n => (s = (s * 16807) % 2147483647) % n, U = Object.keys(C.USOS); let bien = 0;
  for (let k = 0; k < 800; k++) {
    const p = P.limpia({ tipo: ['mono', 'bi', 'tri'][az(3)], fs: [40, 60, 80, 100][az(4)], dist: 1 + az(40), dif: ['general', 'cada'][az(2)], circuitos: Array.from({ length: 1 + az(24) }, () => ({ uso: U[az(U.length)], nombre: '<b>Á & "x"', w: 100 + az(5500), d: 1 + az(40), tri: az(5) === 0 })) });
    const r = P.calcula(p); if (r.error) { assert.equal(P.dibuja(r), ''); continue; } bien++;
    const mayor = Math.max(...r.circuitos.map(c => c.r.breaker)); assert.ok(r.general.breaker >= mayor && r.general.breaker >= r.i * 1.25 - 1e-6); assert.ok(r.general.soporta >= r.general.breaker); r.circuitos.forEach(c => assert.ok(c.r.soporta >= c.r.breaker));
    if (p.tipo === 'tri') { assert.ok(Math.abs(r.carga.R + r.carga.S + r.carga.T - r.total) < 1e-6); r.circuitos.forEach(c => assert.ok(c.tri ? c.fase === 'RST' : 'RST'.includes(c.fase) && c.fase)); assert.ok(r.i * 220 * 0.95 >= Math.max(r.carga.R, r.carga.S, r.carga.T) * p.fs / 100 * 0.99); }
    const g = P.dibuja(r); assert.ok(!/NaN|undefined|Infinity|<b>/.test(g)); assert.equal((g.match(/<circle/g) || []).length, r.circuitos.length); assert.ok(!r.tablero || r.tablero >= r.modulos);
  }
  assert.ok(bien > 400, String(bien));
});
test('plano: basura afuera', () => { const p = P.limpia({ tipo: 'toString', fs: 7, circuitos: [null, 3, { uso: '__proto__', w: 'x', d: -4 }], dist: '' }); assert.deepEqual(p, { nombre: '', tipo: 'mono', fs: 60, dist: 10, dif: 'general', circuitos: [{ uso: 'otro', nombre: '', w: 0, d: 1, tri: false }] }); assert.ok(P.calcula(p).error); assert.ok(P.calcula(P.limpia({ circuitos: [] })).error); });

test('proforma: descuento, adelanto y saldo cuadran', () => {
  assert.deepEqual(F.cuentas(1000, { desc: 10, adel: 50, recibido: 450 }), { bruto: 1000, descuento: 100, total: 900, adelanto: 450, recibido: 450, saldo: 450 });
  assert.equal(F.cuentas(100, { recibido: 500 }).saldo, 0); assert.equal(F.cuentas(100, { desc: 300 }).total, 0); assert.equal(F.cuentas(0.3, { desc: 33 }).total, 0.2);
  for (let i = 0; i < 500; i++) { const x = F.cuentas(i * 13.37, { desc: i % 40, adel: i % 101, recibido: i * 3 }); assert.ok(Math.abs(x.recibido + x.saldo - x.total) < 0.011 && Math.abs(x.descuento + x.total - x.bruto) < 0.011); }
});
test('número, vencimiento y WhatsApp', () => {
  assert.equal(F.folio(7), 'P-0007'); assert.equal(F.folio(12345), 'P-12345'); assert.equal(F.vence('2026-12-24T16:00:00Z', 15).toISOString().slice(0, 10), '2027-01-08');
  assert.equal(F.vencida('2026-12-01T12:00:00Z', 10, new Date('2026-12-12T12:00:00Z')), true); assert.equal(F.vencida('2026-12-01T12:00:00Z', 15, new Date('2026-12-12T12:00:00Z')), false);
  assert.equal(F.whatsapp('70123456'), '59170123456'); assert.equal(F.whatsapp('+591 701-23456'), '59170123456'); assert.equal(F.whatsapp('2-812345'), ''); assert.equal(F.whatsapp(''), '');
});
