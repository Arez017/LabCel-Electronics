/* LabCel Electronics — pantallas de electrónica digital: tabla, Karnaugh, compuertas y bases (nuevo en v5).
   Se agregan a la caja de Electrónica. `monta` dibuja una herramienta con pantalla propia. */
(function () {
  'use strict';
  const X = window.Digital, INI = { txt: "A'B + BC + AC", n: 3, t: null };
  const TONO = ['#d3261c', '#0b78b8', '#3f8f16', '#a34fc0', '#d97a00', '#0b8f8a', '#b03a78', '#6a5a12'];
  window.LogicaLimpia = o => {
    if (!o || typeof o !== 'object') return Object.assign({}, INI);
    const n = [2, 3, 4, 5].includes(o.n) ? o.n : 3, t = Array.isArray(o.t) && o.t.length === 2 ** n && o.t.every(x => x === 0 || x === 1 || x === 2) ? o.t.slice() : null;
    return { txt: typeof o.txt === 'string' ? o.txt.slice(0, 200) : '', n, t };
  };
  const barra = s => s.replace(/([A-E])'/g, '<span class="neg">$1</span>');

  /** Mapa con los grupos dibujados encima (los que dan la vuelta salen partidos en los bordes). */
  function karnaugh(t, vars, g) {
    const n = vars.length, m = X.mapa(n), W = 58, H = 48, x0 = 66, y0 = 50, F = m.filas.length, Co = m.cols.length, bin = (v, k) => v.toString(2).padStart(k, '0');
    let s = '<svg class="kmap" viewBox="0 0 ' + (x0 + Co * W + 12) + ' ' + (y0 + F * H + 12) + '" role="img" aria-label="Mapa de Karnaugh"><text x="' + (x0 - 12) + '" y="' + (y0 - 28) + '" text-anchor="end" font-weight="700">' + vars.slice(0, m.nf).join('') + ' \\ ' + vars.slice(m.nf).join('') + '</text>';
    m.cols.forEach((c, j) => { s += '<text x="' + (x0 + j * W + W / 2) + '" y="' + (y0 - 9) + '" text-anchor="middle">' + bin(c, m.nc) + '</text>'; });
    m.filas.forEach((f, i) => {
      s += '<text x="' + (x0 - 10) + '" y="' + (y0 + i * H + 29) + '" text-anchor="end">' + bin(f, m.nf) + '</text>';
      m.cols.forEach((c, j) => { const q = m.celda(i, j); s += '<g data-celda="' + q + '"><rect x="' + (x0 + j * W) + '" y="' + (y0 + i * H) + '" width="' + W + '" height="' + H + '" fill="' + (t[q] === 1 ? '#fff' : t[q] === 2 ? '#fff6d6' : '#dcebf2') + '" stroke="#6fa9c1"/><text x="' + (x0 + j * W + W / 2) + '" y="' + (y0 + i * H + 31) + '" text-anchor="middle" font-size="19" font-weight="700">' + 'X'.repeat(t[q] === 2) + (t[q] === 2 ? '' : t[q]) + '</text><text x="' + (x0 + j * W + W - 5) + '" y="' + (y0 + i * H + 13) + '" text-anchor="end" font-size="10" fill="#5c7480">' + q + '</text></g>'; });
    });
    const tramos = (l, k) => { const r = []; for (let i = 0; i < k; i++) if (l[i] && !l[i - 1]) { let j = i; while (l[j + 1]) j++; r.push([i, j]); } return r; };
    g.forEach((p, k) => {
      const esta = (i, j) => (m.celda(i, j) & ~p.m) === p.v, fi = m.filas.map((_, i) => m.cols.some((_, j) => esta(i, j))), co = m.cols.map((_, j) => m.filas.some((_, i) => esta(i, j))), d = 4 + (k % 4) * 3;
      tramos(fi, F).forEach(([a, b]) => tramos(co, Co).forEach(([c, e]) => { s += '<rect x="' + (x0 + c * W + d) + '" y="' + (y0 + a * H + d) + '" width="' + ((e - c + 1) * W - 2 * d) + '" height="' + ((b - a + 1) * H - 2 * d) + '" rx="13" fill="' + TONO[k % 8] + '" fill-opacity=".1" stroke="' + TONO[k % 8] + '" stroke-width="2.500" pointer-events="none"/>'; }));
    });
    return s + '</svg>';
  }

  /** Circuito con compuertas: entradas → NOT → AND → OR. */
  function compuertas(t, vars, g) {
    if (!g.length || g.some(p => !X.letras(p, vars, true).length)) return '<p class="nota">La salida vale siempre ' + (g.length ? 1 : 0) + ': no hacen falta compuertas.</p>';
    const T = g.map(p => X.letras(p, vars, true)), usa = vars.filter(v => T.some(l => l.some(q => q[0] === v))), xV = v => 26 + usa.indexOf(v) * 34, xA = 26 + usa.length * 34 + 50;
    const alto = T.map(l => Math.max(44, l.length * 18 + 12)); let y = 40; const cy = alto.map(h => { const c = y + h / 2; y += h + 12; return c; }), AL = y + 8, xO = xA + 170, hO = Math.max(48, T.length * 14 + 16), yO = (cy[0] + cy[cy.length - 1]) / 2;
    let s = '<svg class="gates" viewBox="0 0 ' + (T.length > 1 ? xO + 120 : xA + 150) + ' ' + Math.max(AL, yO + hO / 2 + 12) + '" role="img" aria-label="Circuito con compuertas"><g fill="none" stroke="#123b50" stroke-width="2" stroke-linejoin="round">', tx = '';
    usa.forEach(v => { const ult = Math.max(...T.map((l, i) => (l.some(q => q[0] === v) ? cy[i] + alto[i] / 2 : 0))); s += '<path d="M' + xV(v) + ' 26V' + (ult - 4) + '"/>'; tx += '<text x="' + xV(v) + '" y="18">' + v + '</text>'; });
    T.forEach((l, i) => {
      const uno = l.length === 1, h = l.length * 18 + 8;
      l.forEach(([v, si], k) => {
        const yy = cy[i] + (k - (l.length - 1) / 2) * 18; s += '<circle cx="' + xV(v) + '" cy="' + yy + '" r="3" fill="#123b50"/><path d="M' + xV(v) + ' ' + yy + 'H' + (xA - 32) + '"/>';
        s += si ? '<path d="M' + (xA - 32) + ' ' + yy + 'H' + xA + '"/>' : '<path d="M' + (xA - 32) + ' ' + (yy - 7) + 'l14 7l-14 7z" fill="#ffe9a8"/><circle cx="' + (xA - 15) + '" cy="' + yy + '" r="3" fill="#fff"/><path d="M' + (xA - 12) + ' ' + yy + 'H' + xA + '"/>';
      });
      if (uno) s += '<path d="M' + xA + ' ' + cy[i] + 'h52"/>'; else { s += '<path d="M' + xA + ' ' + (cy[i] - h / 2) + 'h26a26 ' + h / 2 + ' 0 0 1 0 ' + h + 'h-26z" fill="' + TONO[i % 8] + '" fill-opacity=".18"/>'; tx += '<text x="' + (xA + 24) + '" y="' + (cy[i] + 4) + '" font-size="11">AND</text>'; }
      if (T.length > 1) { const ye = yO + (i - (T.length - 1) / 2) * 14, xm = xA + 66 + (i % 2 ? 0 : 0) + Math.abs(i - (T.length - 1) / 2) * 9; s += '<path d="M' + (xA + 52) + ' ' + cy[i] + 'H' + xm + 'V' + ye + 'H' + (xO + 8) + '"/>'; } else { s += '<path d="M' + (xA + 52) + ' ' + cy[i] + 'h36"/>'; tx += '<text x="' + (xA + 104) + '" y="' + (cy[i] + 5) + '">F</text>'; }
    });
    if (T.length > 1) { s += '<path d="M' + xO + ' ' + (yO - hO / 2) + 'q14 ' + hO / 2 + ' 0 ' + hO + 'q44 0 62 -' + hO / 2 + 'q-18 -' + hO / 2 + ' -62 -' + hO / 2 + 'z" fill="#d3f3c0"/><path d="M' + (xO + 62) + ' ' + yO + 'h26"/>'; tx += '<text x="' + (xO + 30) + '" y="' + (yO + 4) + '" font-size="11">OR</text><text x="' + (xO + 102) + '" y="' + (yO + 5) + '">F</text>'; }
    return s + '</g><g text-anchor="middle" font-weight="700" fill="#0d2230">' + tx + '</g></svg>';
  }

  function monta(el, App) {
    const S = () => App.datos().logica, esc = App.esc;
    el.innerHTML = '<div class="logica-cab"><div class="campo"><label for="logTxt">Expresión</label><input id="logTxt" autocomplete="off" spellcheck="false" maxlength="200" placeholder="A\'B + C"></div><div class="campo"><label for="logN">O llena la tabla con</label><select id="logN"><option value="">Desde la expresión</option><option value="2">2 variables</option><option value="3">3 variables</option><option value="4">4 variables</option><option value="5">5 variables</option></select></div></div><p class="suave" style="margin:-4px 0 14px">AB o A·B es AND, + es OR, A\' es NOT y ^ es XOR. También puedes escribir AND, OR y NOT.</p><div id="logRes" aria-live="polite"></div>';
    const T = el.querySelector('#logTxt'), N = el.querySelector('#logN'), R = el.querySelector('#logRes');
    T.value = S().txt; N.value = S().t ? S().n : '';
    function pinta() {
      let t, vars; const d = S();
      if (d.t) { t = d.t; vars = X.LETRAS.slice(0, d.n); }
      else { const e = X.lee(d.txt); if (e.error) { R.innerHTML = '<p class="nota ojo">' + esc(e.error) + '</p>'; return; } vars = e.vars.length ? e.vars : ['A']; t = X.tabla(e.f, vars); }
      const so = X.suma(t, vars), po = X.producto(t, vars), ch = X.chips(t, vars), n = vars.length;
      R.innerHTML = '<div class="simple"><p class="etq">Simplificada (suma de productos)</p><p class="grande">F = ' + barra(so.txt) + '</p></div><div class="logica"><div><h3>Tabla de verdad</h3><p class="suave chico">Toca F para cambiarla: 0, 1 o X (no importa).</p><div class="tv-caja"><table class="tv"><thead><tr><th>#</th>' + vars.map(v => '<th>' + v + '</th>').join('') + '<th>F</th></tr></thead><tbody>' +
        t.map((x, m) => '<tr' + (x === 1 ? ' class="uno"' : '') + '><td class="suave">' + m + '</td>' + vars.map((_, i) => '<td>' + (m >> (n - 1 - i) & 1) + '</td>').join('') + '<td><button type="button" class="chip" data-fila="' + m + '" aria-label="Fila ' + m + ', F = ' + (x === 2 ? 'no importa' : x) + '">' + (x === 2 ? 'X' : x) + '</button></td></tr>').join('') + '</tbody></table></div></div>' +
        '<div>' + (n >= 2 && n <= 4 ? '<h3>Mapa de Karnaugh</h3><div class="km-caja">' + karnaugh(t, vars, so.g) + '</div><div class="grupos">' + so.g.map((p, i) => '<span><i style="background:' + TONO[i % 8] + '"></i>' + (barra(X.letras(p, vars, true).map(([v, si]) => v + (si ? '' : "'")).join('')) || '1') + '</span>').join('') + '</div>' : '<p class="nota">' + (n === 5 ? 'Con 5 variables el mapa ya son dos hojas. La simplificación de arriba sí es exacta.' : 'El mapa sale desde 2 variables.') + '</p>') +
        '<dl class="filas" style="margin-top:14px"><div><dt>Producto de sumas</dt><dd>' + barra(po.txt) + '</dd></div><div><dt>Minitérminos</dt><dd>Σm(' + X.lista(t, 1).join(', ') + ')' + (t.includes(2) ? ' + d(' + X.lista(t, 2).join(', ') + ')' : '') + '</dd></div><div><dt>Maxitérminos</dt><dd>ΠM(' + X.lista(t, 0).join(', ') + ')</dd></div></dl></div></div>' +
        '<h3 style="margin-top:20px">Circuito</h3><div class="km-caja">' + compuertas(t, vars, so.g) + '</div>' + (ch.length ? '<p style="margin:12px 0">Con compuertas de 2 entradas necesitas: ' + ch.map(c => c.cant + ' × <b>' + c.chip + '</b> (' + c.usa + ' ' + c.tipo + ')').join(', ') + '.</p><button type="button" class="btn principal" data-chips>Pasar chips al presupuesto</button>' : '');
      if (d.t && document.activeElement !== T) { d.txt = so.txt; T.value = so.txt; } // la expresión acompaña a la tabla
      R.dataset.n = n; pinta.t = t; pinta.ch = ch;
    }
    T.addEventListener('input', () => { S().txt = T.value; S().t = null; N.value = ''; App.persiste(); pinta(); });
    N.addEventListener('change', () => { const n = Number(N.value); if (n) { S().n = n; S().t = new Array(2 ** n).fill(0); } else S().t = null; App.persiste(); pinta(); });
    R.addEventListener('click', e => {
      const f = e.target.closest('[data-fila],[data-celda]');
      if ('chips' in e.target.dataset) return App.alPresupuesto(pinta.ch.map(c => ({ desc: 'Integrado ' + c.chip + ' (' + c.tipo + ')', unidad: 'pza', cant: c.cant })));
      if (!f) return;
      const m = Number(f.dataset.fila ?? f.dataset.celda), n = Number(R.dataset.n), t = pinta.t.slice(); t[m] = { 0: 1, 1: 2, 2: 0 }[t[m]];
      if (!S().t && X.lee(S().txt).vars.join('') !== X.LETRAS.slice(0, n).join('')) App.avisa('Las variables pasan a llamarse ' + X.LETRAS.slice(0, n).join(', ') + '.');
      S().n = Math.max(2, n); S().t = n < 2 ? t.concat(t).map((_, i) => t[i >> 1]) : t; N.value = S().n; App.persiste(); pinta();
      if ('fila' in f.dataset) { const b = R.querySelector('[data-fila="' + m + '"]'); if (b) b.focus(); }
    });
    pinta();
  }

  window.Herramientas.push(
    { id: 'logica', titulo: 'Tabla y Karnaugh', uso: 'Simplifica y dibuja el circuito con compuertas.', campos: [], monta },
    {
      id: 'bases', titulo: 'Binario y hexadecimal', uso: 'Pasa un número a todas las bases.',
      campos: [{ k: 'n', label: 'Número', def: '255' }, { k: 'b', label: 'Está escrito en', def: '10', opciones: [['10', 'Decimal'], ['2', 'Binario'], ['16', 'Hexadecimal'], ['8', 'Octal']] }, { k: 'a', label: 'Tamaño', def: '8', opciones: [['8', '8 bits (1 byte)'], ['16', '16 bits'], ['32', '32 bits']] }],
      calc(d) { const r = X.convierte(d.n, +d.b, +d.a); return r.error ? r : { grande: d.b === '2' ? r.dec : r.bin, etq: d.b === '2' ? 'Decimal' : 'Binario', filas: [d.b !== '2' && d.b !== '10' && ['Decimal', r.dec], d.b === '2' ? null : null, ['Hexadecimal', '0x' + r.hex], ['Octal', r.oct], ['Con signo (complemento a 2)', r.signo], ['BCD', r.bcd], r.ascii && ['Letra ASCII', r.ascii]] }; }
    }
  );
})();
