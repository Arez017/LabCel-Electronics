const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../js/digital.js');
const V = n => X.LETRAS.slice(0, n);
const ev = (txt, vars) => { const e = X.lee(txt); assert.ok(!e.error, txt + ': ' + e.error); return X.tabla(e.f, vars); };

test('lee todas las formas de escribir', () => {
  const v = V(3), igual = (a, b) => assert.deepEqual(ev(a, v), ev(b, v), a + ' = ' + b);
  igual("A'B + C", 'NOT A AND B OR C'); igual('A·B', 'AB'); igual('A&B|C', 'AB+C'); igual('!A', "A'"); igual('A^B', "A'B+AB'"); igual('A XOR B', 'A⊕B'); igual("(A+B)'", "A'B'"); igual('A NAND B', "(AB)'"); igual('A nor b', "(A+B)'"); igual("A''", 'A'); igual('A(B+C)', 'AB+AC'); igual('A XNOR B', "AB+A'B'"); igual('Ā B', "A'B"); igual('A+1', '1');
});
test('avisa cuando está mal escrita', () => { for (const t of ['', 'A+', '(A', 'A)', '+A', 'A$B', 'F', '()']) assert.ok(X.lee(t).error, t); });
test('tabla de verdad: A es el bit de más peso', () => assert.deepEqual(ev("AB'", ['A', 'B']), [0, 0, 1, 0]));
test('ejemplos de clase', () => {
  const s = (m, n, d = []) => { const t = Array.from({ length: 2 ** n }, (_, i) => (m.includes(i) ? 1 : d.includes(i) ? 2 : 0)); return X.suma(t, V(n)).txt; };
  assert.equal(s([1, 3, 5, 7], 3), 'C'); assert.equal(s([0, 2, 8, 10], 4), "B'D'"); assert.equal(s([3, 5, 6, 7], 3), 'BC + AC + AB'); assert.equal(s([], 3), '0'); assert.equal(s([0, 1, 2, 3], 2), '1');
  assert.equal(s([1, 3, 7, 11, 15], 4, [0, 2, 5]).split(' + ').length, 2);
  assert.equal(X.producto([0, 1, 1, 1], V(2)).txt, 'A + B'); assert.equal(X.producto([0, 0, 0, 1], V(2)).txt, 'AB'); assert.equal(X.producto([0, 0], V(1)).txt, '0'); assert.equal(X.producto([1, 1], V(1)).txt, '1');
});
test('las 256 funciones de 3 variables: equivalentes y mínimas por fuerza bruta', () => {
  const v = V(3), prod = []; for (let m = 0; m < 8; m++) for (let x = 0; x < 8; x++) if (!(x & m)) prod.push({ v: x, m, l: 3 - [1, 2, 4].filter(b => m & b).length, c: [0, 1, 2, 3, 4, 5, 6, 7].reduce((s, i) => s | ((i & ~m) === x ? 1 << i : 0), 0) });
  const mejor = new Array(256).fill(null); mejor[0] = [0, 0]; let front = [0]; // recorre uniones con menos términos primero
  for (let k = 1; k <= 4; k++) { const nx = new Map(); front.forEach(f => prod.forEach(p => { const g = f | p.c, lit = mejor[f][1] + p.l; if (mejor[g] && mejor[g][0] < k) return; if (!nx.has(g) || nx.get(g) > lit) nx.set(g, lit); })); nx.forEach((lit, g) => { mejor[g] = [k, lit]; }); front = [...nx.keys()]; }
  for (let f = 0; f < 256; f++) { const t = Array.from({ length: 8 }, (_, i) => f >> i & 1), s = X.suma(t, v); assert.deepEqual(ev(s.txt, v), t); assert.deepEqual(ev(X.producto(t, v).txt, v), t); assert.equal(s.g.length, mejor[f][0], 'términos ' + f); assert.equal(s.g.reduce((q, p) => q + X.letras(p, v, true).length, 0), mejor[f][1], 'letras ' + f); }
});
test('600 funciones de 4 y 5 variables con «no importa»', () => {
  let s = 11; const az = n => (s = (s * 16807) % 2147483647) % n;
  for (let k = 0; k < 600; k++) { const n = 4 + k % 2, t = Array.from({ length: 2 ** n }, () => az(3)), v = V(n); for (const r of [X.suma(t, v), X.producto(t, v)]) { const q = ev(r.txt, v); t.forEach((x, i) => { if (x !== 2) assert.equal(q[i], x, r.txt); }); } }
});
test('mapa: celdas vecinas cambian un solo bit, también en los bordes', () => {
  for (const n of [2, 3, 4]) { const m = X.mapa(n), F = m.filas.length, C = m.cols.length, u = new Set(), dif = (a, b) => [1, 2, 4, 8].filter(x => (a ^ b) & x).length; for (let i = 0; i < F; i++) for (let j = 0; j < C; j++) { u.add(m.celda(i, j)); assert.equal(dif(m.celda(i, j), m.celda(i, (j + 1) % C)), 1); assert.equal(dif(m.celda(i, j), m.celda((i + 1) % F, j)), 1); } assert.equal(u.size, 2 ** n); }
});
test('chips para XOR', () => assert.deepEqual(X.chips([0, 1, 1, 0], V(2)).map(c => [c.chip, c.usa, c.cant]), [['74HC04', 2, 1], ['74HC08', 2, 1], ['74HC32', 1, 1]]));
test('bases numéricas', () => {
  const r = X.convierte('255', 10, 8); assert.deepEqual([r.bin, r.oct, r.hex, r.signo], ['1111 1111', '377', 'FF', '-1']);
  assert.equal(X.convierte('-5', 10, 8).bin, '1111 1011'); assert.equal(X.convierte('0x1F', 16, 8).dec, '31'); assert.equal(X.convierte('0100 0001', 2, 8).ascii, 'A'); assert.equal(X.convierte('19', 10, 8).bcd, '0001 1001'); assert.equal(X.convierte('FFFFFFFF', 16, 32).dec, '4294967295');
  for (const [t, b] of [['256', 10], ['-129', 10], ['102', 2], ['G', 16], ['8', 8], ['', 10], ['1.5', 10]]) assert.ok(X.convierte(t, b, 8).error, t);
});
