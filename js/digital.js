/* LabCel Electronics — electrónica digital: expresiones, tabla de verdad, Karnaugh y bases (nuevo en v5). */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Digital = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LETRAS = ['A', 'B', 'C', 'D', 'E'];

  /** Lee «A'B + C(D ⊕ B)», «A AND NOT B», «A·B̄»… y devuelve {vars, f(valores)}. */
  function lee(txt) {
    const s = String(txt).toUpperCase().normalize('NFD').replace(/([A-E01)])\u0304/g, "$1'").normalize('NFC')
      .replace(/\b(NAND|NOR|XNOR|XOR|AND|OR|NOT)\b/g, m => ({ NAND: '↑', NOR: '↓', XNOR: '⊙', XOR: '⊕', AND: '·', OR: '+', NOT: '!' }[m]));
    const t = [];
    for (const c of s) {
      if (/\s/.test(c)) continue;
      if (/[A-E01()↑↓⊙⊕]/.test(c)) t.push(c);
      else if ('·.*&∧'.includes(c)) t.push('·'); else if ('+|∨'.includes(c)) t.push('+'); else if ('!¬~'.includes(c)) t.push('!'); else if ("'’´`".includes(c)) t.push("'"); else if (c === '^') t.push('⊕');
      else return { error: 'No entiendo «' + c + '». Usa letras de la A a la E, + para OR y \' para negar.' };
    }
    if (!t.length) return { error: 'Escribe una expresión, por ejemplo A\'B + BC.' };
    let i = 0;
    const mal = m => { throw new Error(m); };
    const o = () => { let a = x(); while (t[i] === '+' || t[i] === '↓') { const k = t[i++], l = a, r = x(); a = k === '+' ? v => l(v) || r(v) : v => !(l(v) || r(v)); } return a; };
    const x = () => { let a = y(); while (t[i] === '⊕' || t[i] === '⊙') { const k = t[i++], l = a, r = y(); a = k === '⊕' ? v => l(v) !== r(v) : v => l(v) === r(v); } return a; };
    const y = () => { let a = n(); for (;;) { if (t[i] === '·') { i++; const l = a, r = n(); a = v => l(v) && r(v); } else if (t[i] === '↑') { i++; const l = a, r = n(); a = v => !(l(v) && r(v)); } else if (t[i] && /[A-E01(!]/.test(t[i])) { const l = a, r = n(); a = v => l(v) && r(v); } else return a; } };
    const n = () => {
      if (t[i] === '!') { i++; const a = n(); return v => !a(v); }
      const c = t[i++]; let a;
      if (c === '(') { a = o(); if (t[i++] !== ')') mal('Falta cerrar un paréntesis.'); }
      else if (c === '0' || c === '1') a = () => c === '1';
      else if (LETRAS.includes(c)) a = v => !!v[c];
      else mal(c ? 'Falta algo antes de «' + c + '».' : 'La expresión está incompleta.');
      while (t[i] === "'") { i++; const b = a; a = v => !b(v); }
      return a;
    };
    try { const f = o(); if (i < t.length) mal(t[i] === ')' ? 'Sobra un paréntesis.' : 'Hay algo de más en «' + t[i] + '».'); const vars = LETRAS.filter(l => t.includes(l)); return { vars, f }; }
    catch (e) { return { error: e.message }; }
  }

  /** Tabla de verdad como arreglo de 0, 1 (o 2 = no importa). La primera variable es la de más peso. */
  const tabla = (f, vars) => Array.from({ length: 2 ** vars.length }, (_, m) => (f(Object.fromEntries(vars.map((v, i) => [v, !!(m >> (vars.length - 1 - i) & 1)]))) ? 1 : 0));

  const bits = x => { let c = 0; for (; x; x &= x - 1) c++; return c; };
  /** Quine-McCluskey + cobertura mínima exacta. Devuelve implicantes {v, m}: m marca los bits que se eliminaron. */
  function minimiza(t, n, objetivo) {
    const quiere = objetivo == null ? 1 : objetivo, unos = [], usa = [];
    t.forEach((x, i) => { if (x === quiere) unos.push(i); if (x === quiere || x === 2) usa.push(i); });
    if (!unos.length) return [];
    let nivel = new Map(usa.map(v => [v + '|0', { v, m: 0 }])); const primos = [];
    while (nivel.size) {
      const sig = new Map(), usado = new Set(), l = [...nivel.values()];
      for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
        if (l[a].m !== l[b].m) continue; const d = l[a].v ^ l[b].v; if (bits(d) !== 1) continue;
        const q = { v: l[a].v & l[b].v, m: l[a].m | d }; sig.set(q.v + '|' + q.m, q); usado.add(l[a]); usado.add(l[b]);
      }
      l.forEach(x => { if (!usado.has(x)) primos.push(x); }); nivel = sig;
    }
    const cubre = (p, x) => (x & ~p.m) === p.v, costo = p => n - bits(p.m);
    const faltan0 = new Set(unos), fijos = [];
    unos.forEach(x => { const c = primos.filter(p => cubre(p, x)); if (c.length === 1 && !fijos.includes(c[0])) fijos.push(c[0]); });
    fijos.forEach(p => unos.forEach(x => { if (cubre(p, x)) faltan0.delete(x); }));
    const resto = primos.filter(p => !fijos.includes(p) && [...faltan0].some(x => cubre(p, x))).sort((a, b) => costo(a) - costo(b));
    let mejor = null, mejorC = [Infinity, Infinity];
    (function busca(sel, faltan, lit) { // primero menos términos, después menos letras
      if (!faltan.length) { if (sel.length < mejorC[0] || (sel.length === mejorC[0] && lit < mejorC[1])) { mejor = sel.slice(); mejorC = [sel.length, lit]; } return; }
      if (sel.length + 1 > mejorC[0] || (sel.length + 1 === mejorC[0] && lit >= mejorC[1])) return;
      const x = faltan.map(f => [f, resto.filter(p => cubre(p, f))]).sort((a, b) => a[1].length - b[1].length)[0];
      x[1].forEach(p => { sel.push(p); busca(sel, faltan.filter(f => !cubre(p, f)), lit + costo(p)); sel.pop(); });
    })([], [...faltan0], 0);
    return fijos.concat(mejor || []).sort((a, b) => costo(a) - costo(b) || a.v - b.v);
  }
  const letras = (p, vars, producto) => vars.map((v, i) => { const b = 1 << (vars.length - 1 - i); return p.m & b ? null : [v, !!(p.v & b) === producto]; }).filter(Boolean); // [letra, sin negar]
  const esc1 = l => l.map(([v, si]) => v + (si ? '' : "'"));
  function suma(t, vars) { // suma de productos
    const g = minimiza(t, vars.length, 1); if (!g.length) return { txt: '0', g };
    return { txt: g.map(p => esc1(letras(p, vars, true)).join('') || '1').join(' + '), g };
  }
  function producto(t, vars) { // producto de sumas, desde los ceros
    const g = minimiza(t, vars.length, 0); if (!g.length) return { txt: '1', g };
    const p = g.map(q => esc1(letras(q, vars, false)).join(' + ')); if (p.some(x => !x)) return { txt: '0', g };
    return { txt: p.length === 1 ? p[0] : p.map(x => (x.length > 2 ? '(' + x + ')' : x)).join(''), g };
  }
  const lista = (t, x) => t.map((v, i) => (v === x ? i : -1)).filter(i => i >= 0);

  /** Orden Gray del mapa: filas = primeras variables, columnas = las demás (hasta 4). */
  function mapa(n) {
    const f = n >> 1, c = n - f, gray = k => Array.from({ length: 2 ** k }, (_, i) => i ^ (i >> 1));
    return { nf: f, nc: c, filas: gray(f), cols: gray(c), celda: (i, j) => gray(f)[i] << c | gray(c)[j] };
  }

  /** Chips para armarlo con compuertas de 2 entradas. */
  function chips(t, vars) {
    const { g } = suma(t, vars), inv = new Set(); let and = 0;
    g.forEach(p => { const l = letras(p, vars, true); l.forEach(([v, si]) => { if (!si) inv.add(v); }); and += Math.max(0, l.length - 1); });
    const or = Math.max(0, g.length - 1), r = [];
    if (inv.size) r.push(['74HC04', 'NOT', inv.size, 6]); if (and) r.push(['74HC08', 'AND', and, 4]); if (or) r.push(['74HC32', 'OR', or, 4]);
    return r.map(([chip, tipo, usa, trae]) => ({ chip, tipo, usa, cant: Math.ceil(usa / trae) }));
  }

  /** Entero en cualquier base → todas las demás. */
  function convierte(txt, base, ancho) {
    let s = String(txt).trim().replace(/[\s_]/g, '').toUpperCase(); const neg = s[0] === '-'; if (neg) s = s.slice(1);
    s = s.replace(base === 16 ? /^(0X|#)/ : base === 2 ? /^0B/ : /^$/, '');
    const ok = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9A-F]+$/ }[base];
    if (!s) return { error: 'Escribe un número.' };
    if (!ok.test(s)) return { error: 'Ese número no es ' + { 2: 'binario: solo lleva 0 y 1', 8: 'octal: lleva del 0 al 7', 10: 'decimal', 16: 'hexadecimal: lleva del 0 al 9 y de la A a la F' }[base] + '.' };
    if (s.length > 40) return { error: 'Es demasiado largo.' };
    const v = BigInt({ 2: '0b', 8: '0o', 10: '', 16: '0x' }[base] + s) * (neg ? -1n : 1n), N = BigInt(ancho), tope = 1n << N, min = -(1n << (N - 1n));
    if (v >= tope || v < min) return { error: 'No entra en ' + ancho + ' bits: va de ' + min + ' a ' + (tope - 1n) + '.' };
    const u = v < 0n ? v + tope : v, bin = u.toString(2).padStart(ancho, '0'), conSigno = u >= tope / 2n ? u - tope : u;
    return { bin: bin.replace(/(\d{4})(?=\d)/g, '$1 '), oct: u.toString(8), dec: u.toString(10), hex: u.toString(16).toUpperCase().padStart(ancho / 4, '0'), signo: conSigno.toString(10), bcd: [...u.toString(10)].map(d => (+d).toString(2).padStart(4, '0')).join(' '), ascii: u >= 32n && u < 127n ? String.fromCharCode(Number(u)) : null };
  }

  return { LETRAS, lee, tabla, minimiza, letras, suma, producto, lista, mapa, chips, convierte };
});
