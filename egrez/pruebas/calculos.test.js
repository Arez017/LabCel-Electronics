// Correr con:  node --test pruebas/calculos.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calculos.js');
const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= Math.abs(b) * (tol ?? 0.01), `${a} no está cerca de ${b}`);
const ve = o => C.dimensionarVE({ ...C.VE_INICIAL, ...o });
const TIPOS = [['mono', 220], ['bi', 230], ['tri', 380]];

test('caso base: mono 32 A, 25 m, cobre', () => {
  const r = ve({});
  cerca(r.kW, 6.9, 0.01); assert.equal(r.disenio, 40); assert.equal(r.breaker, 40);
  assert.equal(r.cable.awg, '8'); assert.equal(r.cable.com, 10); assert.equal(r.hilos, 3); assert.equal(r.diferencial, 40);
});
test('caída a mano: 2·25 m·32 A con 8 AWG a 75 °C', () => {
  const z = 2.551 * 0.98 + 0.16 * Math.sqrt(1 - 0.98 ** 2);
  cerca(ve({}).dv, 2 * 0.025 * 32 * z, 1e-9);
});
test('con cable a 30 °C se parece a la app original (±5 %)', () => {
  cerca(ve({ tempCable: 30 }).dv, 3.37, 0.05);
  cerca(ve({ tempCable: 30, tipo: 'tri', tension: 380 }).dv, 2.92, 0.05);
  cerca(ve({ tempCable: 30, tipo: 'tri', tension: 380, corriente: 63 }).dv, 2.30, 0.05);
});
test('trifásico 63 A: 4 AWG, tierra 6 AWG, breaker 4P 80 A', () => {
  const r = ve({ tipo: 'tri', tension: 380, corriente: 63 });
  assert.equal(r.cable.awg, '4'); assert.equal(r.pe.awg, '6'); assert.equal(r.breaker, 80); assert.equal(r.alim.polos, 4);
  cerca(r.kW, 40.6, 0.01);
});
test('16 A nunca queda con 14 AWG bajo un breaker de 20 A', () => {
  const r = ve({ corriente: 16, distancia: 5 });
  assert.equal(r.breaker, 20); assert.equal(r.cable.awg, '12');
});
test('barrido completo: cable ≥ breaker, caída dentro del límite y tubo ≤ 40 %', () => {
  let n = 0;
  for (const [tipo, tension] of TIPOS) for (const material of ['cu', 'al']) for (const tempAmb of [30, 40, 50])
    for (const caidaMax of [2, 4]) for (let corriente = 6; corriente <= 80; corriente++) for (const distancia of [1, 25, 90, 200, 500]) {
      const r = ve({ tipo, tension, material, tempAmb, caidaMax, corriente, distancia });
      n++;
      if (!r.ok) { assert.ok(r.error); continue; }
      assert.ok(r.breaker >= r.disenio); assert.ok(r.soporta >= r.breaker); assert.ok(r.diferencial >= r.breaker);
      assert.ok(r.dvPct <= caidaMax + 1e-9);
      assert.ok(r.tubo && r.tubo.llenado <= 40);
      assert.ok(r.pe.mm2 >= Math.min(r.cable.mm2, r.cable.mm2 / 2));
    }
  assert.ok(n > 10000);
});
test('distancia larga sube el calibre y lo avisa', () => {
  const r = ve({ distancia: 150 });
  assert.ok(r.escalado); assert.ok(r.dvPctMinimo > 4); assert.ok(r.dvPct <= 4);
});
test('si ni 4/0 alcanza, lo dice en vez de inventar', () => {
  const r = ve({ corriente: 80, distancia: 500, caidaMax: 2, material: 'al' });
  assert.equal(r.ok, false); assert.match(r.error, /4\/0/); assert.deepEqual(C.materialesVE(r), []);
});
test('5 cables de 4 AWG no entran en 1": pide 1 1/4"', () => {
  assert.equal(ve({ tipo: 'tri', tension: 380, corriente: 63 }).tubo.t, '1 1/4"');
  assert.equal(ve({ tipo: 'tri', tension: 380 }).tubo.t, '3/4"');
});
test('metros con holgura: 25 m → 56 + 28; 150 m → 165 y no 166', () => {
  const m = C.materialesVE(ve({}));
  assert.equal(m[0].cant, 56); assert.equal(m[1].cant, 28); assert.equal(m.at(-1).cant, 25);
  assert.equal(C.materialesVE(ve({ distancia: 150 }))[1].cant, 165);
  assert.equal(C.materialesVE(ve({ holgura: false }))[1].cant, 25);
});
test('total del caso base igual a la app original: Bs 2.900', () => assert.equal(C.suma(C.materialesVE(ve({}))), 2900));
test('total trifásico 32 A igual a la app original: Bs 4.889,50', () =>
  assert.equal(C.suma(C.materialesVE(ve({ tipo: 'tri', tension: 380 }))), 4889.5));
test('todos los materiales tienen precio base', () => {
  for (const [tipo, tension] of TIPOS) for (const material of ['cu', 'al']) for (const corriente of [6, 16, 32, 50, 63, 80]) for (const distancia of [5, 100, 200])
    C.materialesVE(ve({ tipo, tension, material, corriente, distancia })).forEach(x => assert.ok(x.precio > 0, x.clave));
});
test('tus precios mandan sobre los referenciales', () => {
  assert.equal(C.materialesVE(ve({}), k => (k === 'cable|cu|8' ? 20 : 0))[0].precio, 20);
});
test('datos raros se corrigen solos', () => {
  const p = C.normalizaVE({ tipo: 'x', corriente: 'abc', distancia: -5, fp: 9, material: '<b>', tempAmb: 99, caidaMax: 40 });
  assert.deepEqual([p.tipo, p.corriente, p.distancia, p.fp, p.material, p.tempAmb, p.caidaMax], ['mono', 32, 1, 1, 'cu', 30, 4]);
  assert.equal(C.normalizaVE({ tipo: 'toString' }).tipo, 'mono');
  assert.equal(C.normalizaVE({ fp: '0,9' }).fp, 0.9);
});

test('leer valores como se escriben en el taller', () => {
  const casos = { '4k7': 4700, '10k': 10000, '2,2M': 2.2e6, '470': 470, '220 ohm': 220, '100nF': 1e-7, '10uF': 1e-5, '4R7': 4.7, '20m': 0.02, '1M': 1e6, '22pF': 22e-12, '12V': 12 };
  for (const [t, v] of Object.entries(casos)) cerca(C.leeValor(t), v, 1e-9);
  for (const t of ['', 'hola', '1.2k3', '-5', '1e5', null]) assert.ok(Number.isNaN(C.leeValor(t)), String(t));
});
test('mostrar valores bonitos', () => {
  assert.equal(C.bonito(4700, 'Ω'), '4,7 kΩ'); assert.equal(C.bonito(1000, 'Ω'), '1 kΩ');
  assert.equal(C.bonito(0.02, 'A'), '20 mA'); assert.equal(C.bonito(1e-7, 'F'), '100 nF'); assert.equal(C.bonito(NaN, 'V'), '—');
});
test('Ley de Ohm: cualquier par de datos da lo mismo', () => {
  const t = { v: 12, i: 0.5, r: 24, p: 6 }, k = ['v', 'i', 'r', 'p'];
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    const r = C.ohm({ [k[a]]: t[k[a]], [k[b]]: t[k[b]] });
    k.forEach(x => cerca(r[x], t[x], 1e-9));
  }
  assert.ok(C.ohm({ v: 5 }).error); assert.ok(C.ohm({ v: 5, i: 1, r: 5 }).error);
});
test('LED rojo con 5 V a 20 mA → 150 Ω', () => {
  const r = C.led({ vs: 5, vf: 2, i: 0.02, serie: 1 });
  cerca(r.ideal, 150); assert.equal(r.r, 150); assert.equal(r.w, 0.25);
  assert.ok(C.led({ vs: 5, vf: 3.2, i: 0.02, serie: 2 }).error);
});
test('la resistencia comercial nunca pasa la corriente pedida', () => {
  for (let vs = 3; vs < 30; vs += 0.37) for (const i of [0.005, 0.01, 0.02]) {
    const r = C.led({ vs, vf: 2, i, serie: 1 });
    if (!r.error) assert.ok(r.iReal <= i * (1 + 1e-6));
  }
});
test('divisor 5 V → 3,33 V para el RX del HC-05', () => {
  cerca(C.divisor({ vin: 5, r1: 1000, r2: 2000 }).vout, 3.333, 0.001);
  cerca(C.divisorR2(5, 1000, 3.3), 1941, 0.001);
  assert.ok(C.divisor({ vin: 5, r1: 1000, r2: 2000, carga: 1000 }).vout < 3);
});
test('serie, paralelo, 555 y RC', () => {
  assert.equal(C.serie([1000, 2200]), 3200); cerca(C.paralelo([1000, 1000]), 500, 1e-9);
  const a = C.astable555({ r1: 1000, r2: 10000, c: 1e-5 });
  cerca(a.f, 6.87, 0.01); cerca(a.duty, 52.4, 0.01); cerca(C.mono555(1e6, 1e-6), 1.1, 0.01);
  cerca(C.rc(1000, 1e-6).fc, 159.15, 0.001);
});
test('batería, regulador, cable DC y fuente', () => {
  cerca(C.bateria({ mah: 2000, ma: 100, util: 80 }), 16, 1e-9);
  const r = C.regulador({ vin: 12, vout: 5, i: 0.5, ta: 25 });
  cerca(r.p, 3.5); assert.ok(r.tj > 125); assert.ok(C.regulador({ vin: 6, vout: 5, i: 0.1, ta: 25 }).error);
  const d = C.cableDC({ v: 12, i: 5, l: 10, max: 5 });
  assert.equal(d.awg, '12'); assert.ok(d.pct <= 5);
  assert.equal(C.fuente([{ cant: 36, ma: 15 }, { cant: 1, ma: 70 }]).a, 1);
});
test('código de colores ida y vuelta (toda la serie E24)', () => {
  assert.equal(C.leeBandas(['amarillo', 'violeta'], 'rojo', 'dorado').v, 4700);
  for (let e = -1; e < 6; e++) for (const x of C.E24) for (const n of [4, 5]) {
    const b = C.aBandas(x * 10 ** e, n);
    cerca(C.leeBandas(b.bandas.slice(0, n - 2), b.bandas[n - 2], b.bandas[n - 1]).v, x * 10 ** e, 1e-6);
  }
});
test('códigos SMD', () => {
  const casos = { '103': 10000, '4702': 47000, '4R7': 4.7, 'R10': 0.1, '01C': 10000, '000': 0, '100': 10, '68x': 49.9 };
  for (const [c, v] of Object.entries(casos)) assert.ok(Math.abs(C.smd(c).v - v) < 1e-6, c + ' → ' + C.smd(c).v);
  assert.ok(C.smd('ZZ').error); assert.ok(C.smd('99C').error);
});

// ───────── CAMBIO v2: electricidad ─────────
const cir = o => C.circuito({ tipo: 'mono', tension: 220, w: 5400, fp: 1, distancia: 15, material: 'cu', caidaMax: 3, continua: false, ...o });
test('ducha de 5.400 W: 24,5 A, breaker 25 A, cable 10 AWG', () => {
  const r = cir({}); cerca(r.p.corriente, 24.55); assert.equal(r.breaker, 25); assert.equal(r.cable.awg, '10');
});
test('circuitos: barrido de seguridad', () => {
  let n = 0, malos = 0;
  for (const [tipo, tension] of TIPOS) for (const material of ['cu', 'al']) for (const continua of [true, false]) for (const distancia of [3, 30, 120]) for (let w = 100; w < 90000; w = Math.ceil(w * 1.09)) {
    const r = cir({ tipo, tension, material, continua, distancia, w, minimos: { awg: '12', breaker: 16 } }); n++;
    if (r.error) { malos++; continue; }
    assert.ok(r.breaker >= r.p.corriente * (continua ? 1.25 : 1) - 1e-9); assert.ok(r.soporta >= r.breaker); assert.ok(r.breaker >= 16);
    assert.ok(r.dvPct <= 3); assert.ok(r.cable.mm2 >= 3.31); assert.ok(r.tubo.llenado <= 40);
  }
  assert.ok(n > 2000 && malos < n / 2);
});
test('circuito imposible o con datos malos avisa', () => {
  assert.match(cir({ w: 1e6 }).error, /demasiada/); assert.ok(cir({ w: NaN }).error); assert.ok(cir({ fp: 1.5 }).error);
});
test('materiales del circuito', () => {
  const m = C.materialesCircuito(cir({}), true);
  assert.deepEqual(m.map(x => x.cant), [34, 17, 1, 1, 15]); m.forEach(x => assert.ok(C.precioBase(x.clave) > 0));
  assert.equal(C.materialesCircuito(cir({}), false).length, 4); assert.equal(C.precioBase('tm|2|160'), 0);
});
test('conversiones ida y vuelta', () => {
  for (const tipo of ['mono', 'tri']) {
    const r = C.convierte({ tipo, v: 380, fp: 0.9, dato: 7460, unidad: 'W' }); cerca(r.hp, 10, 1e-9);
    for (const [u, x] of [['A', r.a], ['HP', r.hp], ['VA', r.va]]) cerca(C.convierte({ tipo, v: 380, fp: 0.9, dato: x, unidad: u }).w, 7460, 1e-9);
  }
  cerca(C.convierte({ tipo: 'tri', v: 380, fp: 1, dato: 10, unidad: 'A' }).w, 6582, 0.001);
});
test('motor 3 HP trifásico 380 V', () => {
  const m = C.motor({ tipo: 'tri', v: 380, hp: 3, efi: 85, fp: 0.85, distancia: 15 });
  cerca(m.i, 4.71); assert.equal(m.contactor, 9); assert.equal(m.r.breaker, 6); assert.equal(m.r.cable.awg, '12');
});
test('factor de potencia 0,75 → 0,95 con 10 kW', () => {
  const r = C.corrigeFP({ tipo: 'tri', v: 380, kw: 10, fp1: 0.75, fp2: 0.95, hz: 50 });
  cerca(r.kvar, 5.53, 0.005); cerca(r.c * 1e6, 40.7, 0.01); assert.ok(r.i2 < r.i1);
  assert.ok(C.corrigeFP({ tipo: 'tri', v: 380, kw: 10, fp1: 0.95, fp2: 0.9, hz: 50 }).error);
});
test('revisar cable: 12 AWG no va con 30 A', () => {
  const d = { tipo: 'mono', v: 220, material: 'cu', awg: '12', a: 30, distancia: 10, caidaMax: 3 };
  const r = C.revisaCable(d); assert.equal(r.okA, false); assert.equal(r.breaker, 20);
  const z = C.revisaCable({ ...d, a: 15, distancia: r.dMax * 2 }); cerca(z.pct, 3, 0.001);
  assert.ok(C.revisaCable({ ...d, material: 'al', awg: '14' }).error);
});
test('consumo y tablero general', () => {
  const l = [{ n: 'Ducha', cant: 1, w: 5400, h: 0.5 }, { n: 'Foco', cant: 10, w: 10, h: 5 }];
  const r = C.consumo(l, 1); cerca(r.kwh, 96, 1e-9); cerca(r.costo, 96, 1e-9); assert.equal(r.top[0].n, 'Ducha'); assert.equal(C.consumo(l, 0).costo, null);
  const g = C.tableroGeneral(l, { tipo: 'mono', v: 220, fs: 40, fp: 0.95 }); assert.equal(g.demanda, 5400); assert.equal(g.breaker, 40);
  assert.ok(C.tableroGeneral([], { tipo: 'mono', v: 220, fs: 60, fp: 1 }).error);
});
test('focos, tierra, tubo y solar', () => {
  const f = C.iluminacion({ largo: 4, ancho: 3, lux: 200, lm: 800, w: 9 }); assert.equal(f.n, 7); assert.ok(f.luxReal >= 200);
  const t = n => C.tierra({ rho: 100, l: 2.4, d: 0.016, n }).r; cerca(t(1), 40.3); assert.ok(t(4) < t(3) && t(3) < t(2) && t(2) < t(1));
  assert.equal(C.llenaTubo([['12', 3], ['14', 4]]).t, '3/4"'); assert.ok(C.llenaTubo([['12', 0]]).error); assert.ok(C.llenaTubo([['4/0', 40]]).error);
  const s = C.solar({ kwh: 2, hsp: 5, panel: 450, vb: 24, dias: 1, dod: 80 }); assert.equal(s.n, 2); cerca(s.ah, 115.7);
});
test('cortocircuito: 100 kVA, 4 %, 380 V', () => {
  const r = C.cortocircuito({ tipo: 'tri', v: 380, kva: 100, z: 4, awg: '2', distancia: 0 }); cerca(r.icc, 3798, 0.001); assert.equal(r.corte, 6);
  assert.ok(C.cortocircuito({ tipo: 'tri', v: 380, kva: 100, z: 4, awg: '2', distancia: 50 }).icc < r.icc);
});
