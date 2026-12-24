// Correr con:  node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../js/circuito.js');
const cerca = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${a} no está cerca de ${b}`);
const ej = k => K.EJEMPLOS.find(x => x[0] === k)[2]();
const de = (c, tipo) => c.piezas.filter(p => p.tipo === tipo);
const mal = s => s.avisos.filter(a => a[0] === 'mal').map(a => a[1]).join('|');

test('LED rojo, 470 Ω y 9 V: unos 15 mA', () => {
  const c = ej('led'), s = K.simula(c), d = s.det[de(c, 'led')[0].id];
  cerca(d.i, (9 - 2) / 472, 0.03); assert.equal(d.est, 'ok'); assert.match(s.avisos[0][1], /Funciona/); assert.equal(s.corto, false);
});
test('todos los ejemplos son válidos, no queman nada y se conservan al limpiar', () => {
  for (const [k, , f] of K.EJEMPLOS) { const c = f(), s = K.simula(c); assert.deepEqual(K.limpiaCircuito(c), c, k); assert.equal(mal(s), '', k); assert.ok(k === 'pulsador' || s.total > 1e-4, k); assert.ok(!s.avisos.some(a => a[0] === 'ojo'), k + ': ' + s.avisos); }
});
test('serie: misma corriente y se restan los dos voltajes', () => {
  const c = ej('serie'), s = K.simula(c), [a, b] = de(c, 'led').map(p => s.det[p.id]);
  cerca(a.i, b.i, 1e-4); cerca(a.i, (9 - 4.2) / 332, 0.04);
});
test('paralelo: las corrientes se suman', () => {
  const c = ej('tres'), s = K.simula(c); cerca(s.total, de(c, 'led').reduce((x, p) => x + s.det[p.id].i, 0), 1e-4);
});
test('divisor 1k y 2k con 5 V: el tester marca 3,33 V', () => {
  const c = ej('divisor'), r = de(c, 'resistencia')[1]; cerca(K.simula(c, [r.a, r.b]).lectura, 3.333, 0.002); cerca(K.simula(c, [r.b, r.a]).lectura, -3.333, 0.002);
});
test('LED sin resistencia se quema y sugiere una', () => {
  const s = K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }, { id: 2, tipo: 'led', color: 'rojo', a: '+:5', b: '-:5' }], cables: [] });
  assert.equal(s.det[2].est, 'quema'); assert.match(mal(s), /470 Ω/);
});
test('cable directo de + a − es cortocircuito', () => {
  const s = K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }], cables: [['+:4', '-:4']] });
  assert.ok(s.corto); cerca(s.total, 9 / 1.7); assert.match(s.avisos[0][1], /Cortocircuito/);
});
test('LED al revés no prende y lo explica', () => {
  const c = ej('led'), l = de(c, 'led')[0]; [l.a, l.b] = [l.b, l.a]; const s = K.simula(c);
  assert.equal(s.det[l.id].est, 'reves'); assert.ok(Math.abs(s.det[l.id].i) < 1e-6);
});
test('interruptor abierto corta', () => {
  const c = ej('interruptor'); de(c, 'interruptor')[0].on = false; const s = K.simula(c); assert.ok(s.total < 1e-6); assert.match(s.avisos[0][1], /abierto/);
});
test('el tester ve toda la pila en un interruptor abierto', () => {
  const c = ej('interruptor'), i = de(c, 'interruptor')[0]; i.on = false; const v = K.simula(c, [i.a, i.b]).lectura; assert.ok(v > 7 && v <= 9.01, String(v));
});
test('fusible: salta con un corto y protege', () => {
  const c = ej('fusible'), l = de(c, 'led')[0], r = de(c, 'resistencia')[0]; c.cables.push([r.a.replace(/\d$/, '0'), l.b.replace(/\d$/, '0')]);
  const s = K.simula(c); assert.deepEqual(s.fundidos, [de(c, 'fusible')[0].id]); assert.ok(s.total < 1e-6); assert.match(mal(s), /fundió/); assert.equal(de(c, 'fusible')[0].fundido, false, 'no toca el original');
});
test('motor gira al revés si inviertes la pila', () => {
  const c = ej('motor'), m = de(c, 'motor')[0]; assert.equal(K.simula(c).det[m.id].sentido, 1); [m.a, m.b] = [m.b, m.a]; const d = K.simula(c).det[m.id]; assert.equal(d.sentido, -1); assert.equal(d.est, 'ok');
});
test('LDR y potenciómetro cambian el brillo', () => {
  const c = ej('ldr'), x = de(c, 'ldr')[0], i = () => K.simula(c).total, sol = i(); x.luz = 'cuarto'; const cu = i(); x.luz = 'oscuro'; assert.ok(sol > cu && cu > i());
});
test('resistencia chica se recalienta; capacitor invertido avisa', () => {
  assert.match(mal(K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }, { id: 2, tipo: 'resistencia', ohm: 100, a: '+:3', b: '-:3' }], cables: [] })), /recalienta/);
  assert.match(mal(K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }, { id: 2, tipo: 'capacitor', uf: 100, a: '-:3', b: '+:3' }], cables: [] })), /reventar/);
});
test('puente de Wheatstone equilibrado: 0 V en el centro (serie y paralelo mezclados)', () => {
  const R = (id, a, b, ohm) => ({ id, tipo: 'resistencia', a, b, ohm }), c = { piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 5 }, R(2, '+:3', 't:5:1', 1000), R(3, 't:5:2', '-:3', 2000), R(4, '+:8', 't:10:1', 2000), R(5, 't:10:2', '-:8', 4000), R(6, 't:5:3', 't:10:3', 330)], cables: [] };
  assert.ok(Math.abs(K.simula(c, ['t:5:0', 't:10:0']).lectura) < 1e-6); c.piezas[4].ohm = 1000; assert.ok(Math.abs(K.simula(c).det[6].i) > 1e-4);
});
test('2.000 circuitos al azar, con transistores, relés y Arduino: converge y cumple Kirchhoff', () => {
  let s = 7; const az = n => (s = (s * 16807) % 2147483647) % n, T = Object.keys(K.TIPOS), M = Object.keys(K.MODOS); let conQ = 0;
  for (let n = 0; n < 2000; n++) {
    const u = new Set(), h = w => { for (;;) { const z = (w ? '+-tbu' : '+-tb')[az(w ? 5 : 4)], x = z + ':' + az(z === 'u' ? 19 : 6) + (z === 't' || z === 'b' ? ':' + az(5) : ''); if (!u.has(x)) { u.add(x); return x; } } };
    const con = n % 2, crudo = { piezas: Array.from({ length: 2 + az(8) }, (_, i) => { const tipo = i ? T[az(T.length)] : 'bateria', p = { id: i + 1, tipo, v: [1.5, 5, 9, 12][az(4)], ohm: [10, 220, 1000, 10000][az(4)], on: az(2) === 1, canal: ['NPN', 'PNP'][az(2)], color: Object.keys(K.LED)[az(5)] }; K.patas(p).forEach(k => { p[k] = h(); }); return p; }), cables: Array.from({ length: az(6) }, () => [h(con), h(con)]) };
    if (con) crudo.arduino = Object.fromEntries(K.DIGITALES.map(d => [d, { m: M[az(M.length)], ms: 500, de: ['D2', 'D3', 'A0'][az(3)], um: 400 }]));
    const c = K.limpiaCircuito(crudo), r = K.simula(c, null, { t: az(3000) });
    const padre = {}, raiz = k => { padre[k] ??= k; while (padre[k] !== k) k = padre[k]; return k; }; c.cables.forEach(([a, b]) => { padre[raiz(K.red(a))] = raiz(K.red(b)); });
    const suma = {}; let max = 1e-3; const mete = (x, i) => { assert.ok(Number.isFinite(i), JSON.stringify(c)); max = Math.max(max, Math.abs(i)); const k = raiz(x); suma[k] = (suma[k] || 0) + i; }, dos = (a, b, i) => { mete(K.red(a), -i); mete(K.red(b), i); };
    c.piezas.forEach(p => { const d = r.det[p.id];
      if (p.tipo === 'transistor') { conQ++; mete(K.red(p.a), -d.i); mete(K.red(p.b), -d.ib); mete(K.red(p.c), d.i + d.ib); }
      else if (p.tipo === 'rele') { dos(p.a, p.b, d.i); dos(p.c, d.on ? p.d : p.e, d.ic); }
      else dos(p.a, p.b, p.tipo === 'bateria' ? -d.i : d.i); });
    if (c.arduino) { for (const [d, x] of Object.entries(r.pines)) { mete('u' + d, x.i); mete('uGND', -x.i); if (c.arduino[d]?.m === 'pullup') { const i = (r.pines['5V'].v - x.v) / 35000; mete('u' + d, i); mete('u5V', -i); } } }
    Object.values(suma).forEach(x => assert.ok(Math.abs(x) < max * 2e-3, 'Kirchhoff ' + x + ' de ' + max + ' ' + JSON.stringify(c)));
  }
  assert.ok(conQ > 300);
});
test('transistor: corte, saturación y ganancia', () => {
  const c = ej('transistor'), q = de(c, 'transistor')[0], d = K.simula(c).det[q.id]; assert.equal(d.est, 'ok'); assert.ok(d.v < 0.3); cerca(d.i, 0.0147, 0.05); cerca(d.ib, 0.00083, 0.05);
  de(c, 'pulsador')[0].on = false; const o = K.simula(c); assert.equal(o.det[q.id].est, 'corte'); assert.ok(o.total < 1e-6);
  de(c, 'pulsador')[0].on = true; de(c, 'resistencia')[0].ohm = 1e6; const m = K.simula(c).det[q.id]; assert.equal(m.est, 'medio'); cerca(m.i / m.ib, 200, 0.02);
});
test('PNP conduce al revés que el NPN', () => {
  const f = canal => K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }, { id: 2, tipo: 'transistor', canal, a: 't:7:1', b: 't:9:1', c: 't:11:1' }, { id: 3, tipo: 'resistencia', ohm: 10000, a: 't:9:3', b: '-:9' }, { id: 4, tipo: 'resistencia', ohm: 1000, a: 't:7:3', b: '-:7' }], cables: [['+:11', 't:11:0']] }).det[2];
  assert.equal(f('PNP').est, 'ok'); cerca(-f('PNP').i, 0.0089, 0.05); assert.equal(f('NPN').est, 'corte');
});
test('base sin resistencia quema el transistor', () => {
  const s = K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }, { id: 2, tipo: 'transistor', canal: 'NPN', a: 't:7:1', b: 't:9:1', c: 't:11:1' }], cables: [['+:9', 't:9:0'], ['t:11:0', '-:11']] }); assert.match(mal(s), /base/);
});
test('luz automática: oscuro prende, con luz se apaga', () => {
  const c = ej('luz'), l = de(c, 'led')[0], x = de(c, 'ldr')[0], i = () => K.simula(c).det[l.id].i; assert.ok(i() > 0.005); x.luz = 'cuarto'; assert.ok(i() < 1e-4); x.luz = 'sol'; assert.ok(i() < 1e-6);
});
test('relé: mueve el motor, pide su diodo y no aguanta 12 V', () => {
  const c = ej('rele'), s = K.simula(c), k = de(c, 'rele')[0], m = de(c, 'motor')[0]; assert.equal(s.det[k.id].on, true); assert.equal(s.det[m.id].est, 'ok');
  const sin = { ...c, piezas: c.piezas.filter(p => p.tipo !== 'diodo') }; assert.ok(K.simula(sin).avisos.some(a => /diodo/.test(a[1])));
  de(c, 'pulsador')[0].on = false; const o = K.simula(c); assert.equal(o.det[k.id].on, false); assert.ok(Math.abs(o.det[m.id].i) < 1e-6);
  assert.match(mal(K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 12 }, { id: 2, tipo: 'rele', a: 't:16:4', b: 'b:16:0', c: 't:19:4', d: 't:22:4', e: 'b:22:0' }], cables: [['+:16', 't:16:0'], ['b:16:4', '-:16']] })), /5 V/);
});
test('relé que se corta a sí mismo (zumbador): avisa y no se cuelga', () => {
  const s = K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 5 }, { id: 2, tipo: 'rele', a: 't:16:4', b: 'b:16:0', c: 't:19:4', d: 't:22:4', e: 'b:22:0' }], cables: [['+:19', 't:19:0'], ['b:22:4', 't:16:0'], ['b:16:4', '-:16']] }); assert.ok(s.avisos.some(a => /quieto/.test(a[1])));
});
test('Arduino: parpadeo, botón y sensor', () => {
  const b = ej('blink'), l = de(b, 'led')[0], i = t => K.simula(b, null, { t }).det[l.id].i; cerca(i(0), (5 - 2) / 246, 0.05); assert.ok(i(600) < 1e-6); assert.ok(i(1100) > 0.01);
  const c = ej('boton'), v = de(c, 'led')[0]; assert.equal(K.simula(c).det[v.id].est, 'ok'); de(c, 'pulsador')[0].on = false; assert.ok(K.simula(c).det[v.id].i < 1e-6);
  const n = ej('noche'), w = de(n, 'led')[0]; const s = K.simula(n); assert.equal(s.det[w.id].est, 'ok'); assert.ok(s.pines.A0.lee < 60); de(n, 'ldr')[0].luz = 'cuarto'; const d = K.simula(n); assert.ok(d.pines.A0.lee > 600); assert.ok(d.det[w.id].i < 1e-6);
});
test('Arduino: pin en corto y 9 V en un pin avisan', () => {
  assert.match(mal(K.simula({ piezas: [], cables: [['u:7', 'u:2']], arduino: { D4: { m: 'alto' } } })), /pin D4 se quema/);
  assert.match(mal(K.simula({ piezas: [{ id: 1, tipo: 'bateria', a: '+:0', b: '-:0', v: 9 }], cables: [['+:3', 'u:7'], ['-:3', 'u:2']], arduino: { D4: { m: 'entrada' } } })), /0 a 5 V/);
});
test('código de Arduino', () => {
  const c = K.codigo({ D2: { m: 'pullup' }, D9: { m: 'inverso', de: 'D2' }, D13: { m: 'parpadea', ms: 250 }, D5: { m: 'menor', de: 'A0', um: 400 }, D6: { m: 'copia', de: 'D7' } });
  for (const x of ['pinMode(2, INPUT_PULLUP);', 'pinMode(7, INPUT);', 'pinMode(9, OUTPUT);', 'digitalWrite(9, !digitalRead(2));', '(millis() / MS_13) % 2 == 0', 'analogRead(A0) < LIMITE_5']) assert.ok(c.includes(x), x + '\n' + c);
});
test('limpiar descarta basura', () => {
  const c = K.limpiaCircuito({ piezas: [null, { tipo: 'toString', a: '+:1', b: '-:1' }, { tipo: 'led', a: 't:99:1', b: 't:1:1' }, { tipo: 'led', a: 't:1:1', b: 't:5:1', color: '<b>', id: '<i>' }, { tipo: 'led', a: 't:1:1', b: 't:6:1' }], cables: [['+:1', '<x>'], ['+:1', '+:1'], 5] });
  assert.deepEqual(c, { piezas: [{ id: 1, tipo: 'led', a: 't:1:1', b: 't:5:1', color: 'rojo' }], cables: [] });
  assert.deepEqual(K.limpiaCircuito({ piezas: [{ tipo: 'led', a: 'u:1', b: 't:1:1' }], cables: [['u:0', '+:1'], ['u:99', '+:2']] }), { piezas: [], cables: [] });
  assert.deepEqual(K.limpiaCircuito({ arduino: { D2: { m: 'toString' }, D3: { m: 'copia', de: 'D3' }, D4: { m: 'menor', um: 'x' }, X: { m: 'alto' } } }).arduino, { D3: { m: 'copia', de: 'D2' }, D4: { m: 'menor', de: 'A0', um: 500 } }); assert.deepEqual(K.limpiaCircuito('x'), { piezas: [], cables: [] });
});
test('retos: se logran con lo que piden', () => {
  const ok = (i, c) => K.RETOS[i][2](c, K.simula(c));
  assert.ok(ok(0, ej('led'))); assert.ok(ok(1, ej('serie'))); assert.ok(!ok(1, ej('paralelo'))); assert.ok(ok(2, ej('interruptor'))); assert.ok(ok(3, ej('pot'))); assert.ok(ok(4, ej('paralelo'))); assert.ok(!ok(4, ej('serie')));
});
