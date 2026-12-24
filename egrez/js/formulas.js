/* Egrez — pantalla de física (nueva en v7). Las fórmulas y unidades están en fisica.js. */
window.FisicaPantalla = function (App) {
  'use strict';
  const F = window.Fisica, { $, esc, persiste } = App, S = () => App.datos().fis, U = t => F.UNIDADES[t][2], N = F.numero;
  const lee = t => { const s = String(t == null ? '' : t).trim().replace(',', '.').replace(/\s/g, '').replace(/[x×*]10\^?/i, 'e'); return s === '' ? NaN : /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : window.Calc.leeValor(t); };
  const INI = () => ({ a: { n: 'Foco LED', w: '9', t: '10', u: 3 }, b: { n: 'Ducha eléctrica', w: '5400', t: '1', u: 2 }, k: {}, v: {}, conv: { t: 'energia', x: '1', u: 4 } });
  App.limpiaFis = o => {
    const d = INI(), ok = x => x && typeof x === 'object', s = (x, n) => (typeof x === 'string' ? x.slice(0, n) : null), u = (x, t, def) => (Number.isInteger(x) && x >= 0 && x < U(t).length ? x : def); if (!ok(o)) return d;
    for (const k of ['a', 'b']) if (ok(o[k])) d[k] = { n: s(o[k].n, 40) ?? d[k].n, w: s(o[k].w, 14) ?? d[k].w, t: s(o[k].t, 14) ?? d[k].t, u: u(o[k].u, 'tiempo', 3) };
    F.FORMULAS.forEach(q => { const k = ok(o.k) && o.k[q.id], v = ok(o.v) && o.v[q.id]; if (q.v.some(x => x.k === k)) d.k[q.id] = k; if (ok(v)) { d.v[q.id] = {}; q.v.forEach(x => { const y = v[x.k]; if (Array.isArray(y) && typeof y[0] === 'string') d.v[q.id][x.k] = [y[0].slice(0, 20), u(y[1], x.t, x.u)]; }); } });
    if (ok(o.conv) && Object.hasOwn(F.UNIDADES, o.conv.t) && U(o.conv.t).length > 1) d.conv = { t: o.conv.t, x: s(o.conv.x, 20) ?? '1', u: u(o.conv.u, o.conv.t, 0) };
    return d;
  };
  const caja = $('#fisCaja'), txt = x => String(x).replace('.', ','), unidades = (t, u) => U(t).map((q, i) => '<option value="' + i + '"' + (i === u ? ' selected' : '') + '>' + (q[0] || '—') + '</option>').join('');
  let actual = '', id = 'energia', reloj = null, desdeT = 0;

  // ───────── Watts y joules ─────────
  const energia = x => { const w = lee(x.w), t = F.base(lee(x.t), 'tiempo', x.u); return w >= 0 && t >= 0 ? { w, t, e: w * t } : null; };
  const lado = (k, c) => { const x = S()[k]; return '<div class="aparato ' + c + '" data-lado="' + k + '"><input data-l="n" aria-label="Aparato" maxlength="40" value="' + esc(x.n) + '"><div class="fila2"><div class="campo"><label for="w-' + k + '">Potencia</label><div class="con-unidad"><input id="w-' + k + '" data-l="w" inputmode="decimal" autocomplete="off" value="' + esc(x.w) + '"><i>W</i></div></div><div class="campo"><label for="t-' + k + '">Prendido</label><div class="con-sel"><input id="t-' + k + '" data-l="t" inputmode="decimal" autocomplete="off" value="' + esc(x.t) + '"><select data-l="u" aria-label="Unidad de tiempo">' + unidades('tiempo', x.u) + '</select></div></div></div></div>'; };
  function watts() {
    caja.innerHTML = '<section class="panel"><div class="panel-cab"><h2>Watts no es lo mismo que joules</h2></div><div class="panel-cuerpo"><div class="dos-ideas"><div><h3>Watt (W): qué tan rápido</h3><p>Es el chorro del caño. 1 watt gasta <b>1 joule cada segundo</b>.</p></div><div><h3>Joule (J): cuánto en total</h3><p>Es el agua que juntaste en el balde. Depende del chorro <b>y del tiempo</b>.</p></div></div>' +
      '<h3 style="margin:20px 0 10px">Compara dos aparatos</h3><div class="versus">' + lado('a', 'uno') + lado('b', 'dos') + '</div><div id="wjRes" aria-live="polite"></div></div></section>' +
      '<section class="panel"><div class="panel-cab"><h2>Míralo correr</h2><span class="suave">Cada segundo cae otro paquete de joules</span></div><div class="panel-cuerpo"><button type="button" class="btn principal" id="wjPlay">Prender los dos</button><div class="corre" id="wjCorre"></div></div></section>';
    comparar(); pinta0();
  }
  function comparar() {
    const a = energia(S().a), b = energia(S().b), R = $('#wjRes'); if (!a || !b) { R.innerHTML = '<p class="nota ojo">Escribe la potencia y el tiempo con números.</p>'; return; }
    const na = esc(S().a.n || 'El primero'), nb = esc(S().b.n || 'El segundo'), mw = Math.max(a.w, b.w) || 1, me = Math.max(a.e, b.e) || 1;
    const barras = (t, x, y, m, u) => '<div class="barras"><h3>' + t + '</h3>' + [[na, x, 'uno'], [nb, y, 'dos']].map(q => '<div class="barra-f"><span>' + q[0] + '</span><div><i class="' + q[2] + '" style="width:' + Math.max(q[1] ? 0.6 : 0, q[1] / m * 100).toFixed(1) + '%"></i></div><b>' + N(q[1], 6) + ' ' + u + '</b></div>').join('') + '</div>';
    const veces = (x, y) => N(x / y, 2), igual = Math.abs(a.e - b.e) <= me * 0.01, [gana, pierde, ng, np] = a.e >= b.e ? [a, b, na, nb] : [b, a, nb, na];
    const frase = !me || !gana.e ? 'Sin potencia o sin tiempo no hay energía.' : igual ? '<b>Gastan lo mismo.</b> ' + (Math.abs(a.w - b.w) > mw * 0.01 ? (a.w > b.w ? na : nb) + ' gasta ' + veces(mw, Math.min(a.w, b.w)) + ' veces más rápido, pero funcionó mucho menos tiempo.' : 'Tienen la misma potencia y el mismo tiempo.') : '<b>' + ng + ' gasta más' + (pierde.e ? ': ' + veces(gana.e, pierde.e) + ' veces' : '') + '.</b>' + (gana.w < pierde.w ? ' Tiene menos watts, pero funcionó más tiempo.' : '');
    R.innerHTML = '<div class="dos-barras">' + barras('Potencia: qué tan rápido gasta', a.w, b.w, mw, 'W') + barras('Energía: cuánto gastó', a.e, b.e, me, 'J') + '</div><p class="nota ok" style="margin:14px 0">' + frase + '</p>' +
      '<table class="compara"><thead><tr><th>Con esa energía alcanza para…</th><th class="der">' + na + '</th><th class="der">' + nb + '</th></tr></thead><tbody>' + F.COMPARA.map(q => '<tr><td>' + q[0] + '</td><td class="der">' + N(a.e / q[1], 3) + ' ' + (Math.abs(a.e / q[1] - 1) < 0.005 ? 'vez' : 'veces') + '</td><td class="der">' + N(b.e / q[1], 3) + ' ' + (Math.abs(b.e / q[1] - 1) < 0.005 ? 'vez' : 'veces') + '</td></tr>').join('') + '<tr><td>En la factura se cobra como</td><td class="der">' + N(a.e / 3.6e6, 3) + ' kWh</td><td class="der">' + N(b.e / 3.6e6, 3) + ' kWh</td></tr></tbody></table>';
  }
  function pinta0() { para(); tic(0); }
  function tic(s) {
    const z = $('#wjCorre'); if (!z) return para();
    z.innerHTML = '<p class="etq">Van <b>' + N(Math.floor(s * 10) / 10, 4) + ' s</b></p>' + ['a', 'b'].map(k => { const x = S()[k], w = lee(x.w); return '<div><span>' + esc(x.n || 'Aparato') + '</span><b class="grande">' + (w >= 0 ? N(Math.floor(w * s), 9) : '—') + ' J</b><small>' + (w >= 0 ? N(w) : '—') + ' J más cada segundo</small></div>'; }).join('');
  }
  function para() { clearInterval(reloj); reloj = null; const b = $('#wjPlay'); if (b) b.textContent = 'Prender los dos'; }

  // ───────── Fórmulas ─────────
  function lista(q) {
    const t = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), limpio = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const l = F.FORMULAS.filter(x => !t || limpio([x.nombre, x.ver, F.GRUPOS[x.g], ...x.v.map(v => v.n + ' ' + F.UNIDADES[v.t][0])].join(' ')).includes(t));
    $('#fisLista').innerHTML = Object.entries(F.GRUPOS).map(([g, n]) => { const m = l.filter(x => x.g === g); return m.length ? '<h3>' + n + '</h3>' + m.map(x => '<a href="#fisica/formulas/' + x.id + '"' + (x.id === id ? ' aria-current="page"' : '') + '>' + x.nombre + '<small>' + x.ver + '</small></a>').join('') : ''; }).join('') || '<p class="suave" style="padding:10px">No hay ninguna con ese nombre.</p>';
  }
  function formulas() {
    caja.innerHTML = '<div class="dos-col fis"><div class="fis-lado"><input type="search" id="fisBusca" placeholder="Buscar entre ' + F.FORMULAS.length + ' fórmulas" aria-label="Buscar fórmula"><nav class="lista-herr" id="fisLista" aria-label="Fórmulas"></nav></div><div id="fisPanel"></div></div>';
    lista(''); ficha();
    const a = $('#fisLista [aria-current]'), l = $('#fisLista'); if (a) { l.scrollTop = a.offsetTop - l.offsetTop - 60; }
  }
  const halla = q => S().k[q.id] || q.ini || q.v[0].k, dato = (q, v) => (S().v[q.id] || {})[v.k] || [txt(v.x), v.u];
  function ficha() {
    const q = F.busca(id), k = halla(q);
    $('#fisPanel').innerHTML = '<section class="panel"><div class="panel-cab"><h2>' + q.nombre + '</h2><span class="suave">' + F.GRUPOS[q.g] + '</span></div><div class="panel-cuerpo"><p class="formula">' + q.ver + '</p><p class="nota" style="margin-bottom:18px">' + q.idea + '</p><fieldset class="campo"><legend>¿Qué quieres hallar?</legend><div class="chips" style="margin:0">' + q.v.map(v => '<button type="button" class="chip" data-halla="' + v.k + '" aria-pressed="' + (v.k === k) + '"><b>' + v.k + '</b> ' + v.n.replace(/ \(.*/, '') + '</button>').join('') + '</div></fieldset></div><div class="herr"><div>' +
      q.v.filter(v => v.k !== k).map(v => { const d = dato(q, v); return '<div class="campo"><label for="f-' + v.k + '"><span><b class="letra">' + v.k + '</b> ' + v.n + '</span></label><div class="con-sel"><input id="f-' + v.k + '" data-f="' + v.k + '" inputmode="decimal" autocomplete="off" value="' + esc(d[0]) + '">' + (U(v.t).length > 1 ? '<select data-fu="' + v.k + '" aria-label="Unidad de ' + v.n + '">' + unidades(v.t, d[1]) + '</select>' : U(v.t)[0][0] ? '<span class="fija">' + U(v.t)[0][0] + '</span>' : '') + '</div></div>'; }).join('') + '</div><div class="herr-res" id="fisRes" aria-live="polite"></div></div></section>';
    calcula();
  }
  function calcula() {
    const q = F.busca(id), k = halla(q), vals = {}, sale = q.v.find(v => v.k === k), us = U(sale.t), uS = dato(q, sale)[1];
    q.v.forEach(v => { if (v.k !== k) { const d = dato(q, v); vals[v.k] = F.base(lee(d[0]), v.t, d[1]); } });
    const r = F.resuelve(q, k, vals), Z = $('#fisRes'); if (r.error) { Z.innerHTML = '<p class="nota ojo">' + esc(r.error) + '</p>'; return; }
    const pasos = F.despeje(q, k), num = pasos.replace(/\{([^}]+)\}(²?)/g, (_, x, dos) => { const v = q.v.find(y => y.k === x), b = vals[x], s = U(v.t)[0], u0 = v.t === 'latente' || v.t === 'pct' || v.t === 'precio' ? { latente: 'J/kg', pct: '', precio: '' }[v.t] : v.t === 'resistividad' ? 'Ω·m' : s[0]; const y = v.t === 'precio' ? N(b * 3.6e6) + ' Bs/kWh' : N(b); const tx = y + (v.t === 'precio' ? '' : u0 ? (u0 === '°' ? '' : ' ') + u0 : ''); return b < 0 || (dos && /[ ×]/.test(tx)) ? '(' + tx + ')' + dos : tx + dos; });
    const convierte = q.v.some(v => v.k !== k && U(v.t).length > 1 && dato(q, v)[1] !== 0 && !['pct', 'precio', 'latente'].includes(v.t)), res = (u, c) => N(F.desde(r.x, sale.t, u), c) + (us[u][0] === '°' ? '' : ' ') + us[u][0];
    const numE = q.id === 'costo' ? pasos.replace('{E}', N(vals.E / 3.6e6) + ' kWh').replace('{precio}', N(vals.precio * 3.6e6) + ' Bs/kWh').replace('{Costo}', 'Bs ' + N(vals.Costo)) : num;
    Z.innerHTML = '<div><p class="etq">' + sale.n.replace(/ \(.*/, '') + '</p><p class="grande">' + sale.k + ' = ' + res(uS) + '</p></div>' + (us.length > 1 ? '<div class="campo" style="margin:0"><label for="fisU">Ver en</label><select id="fisU">' + unidades(sale.t, uS) + '</select></div>' : '') +
      '<div class="pasos"><h3>Cómo se resuelve</h3><p>' + sale.k + ' = ' + pasos.replace(/[{}]/g, '') + '</p><p>' + sale.k + ' = ' + esc(numE) + '</p><p><b>' + sale.k + ' = ' + (q.id === 'costo' ? res(sale.k === 'E' ? 4 : 0) : sale.t === 'pct' ? N(r.x) + ' = ' + res(0) : res(0)) + '</b></p>' + (q.cte ? '<small>' + q.cte + '</small>' : '') + (convierte && q.id !== 'costo' ? '<small>Primero se pasa todo a unidades base: metros, kilos, segundos.</small>' : '') + '</div>' +
      (r.aviso ? '<p class="nota ojo">' + esc(r.aviso) + '</p>' : '') + (sale.t === 'energia' && r.x > 0 && q.id !== 'foton' ? '<p class="nota">Alcanza para ' + (c => c[0][0].toLowerCase() + c[0].slice(1) + ': ' + N(r.x / c[1], 3) + (Math.abs(r.x / c[1] - 1) < 0.005 ? ' vez.' : ' veces.'))(F.COMPARA.slice().reverse().find(c => r.x >= c[1]) || F.COMPARA[0]) + '</p>' : '');
  }

  // ───────── Unidades ─────────
  function conversor() {
    const c = S().conv, T = Object.entries(F.UNIDADES).filter(([k, v]) => v[2].length > 1 && !['dt', 'kelvin'].includes(k));
    caja.innerHTML = '<section class="panel"><div class="panel-cab"><h2>Cambiar de unidad</h2><span class="suave">Escribe un valor y salen todas</span></div><div class="herr"><div><div class="campo"><label for="cT">Qué mides</label><select id="cT">' + T.map(([k, v]) => '<option value="' + k + '"' + (k === c.t ? ' selected' : '') + '>' + v[0] + '</option>').join('') + '</select></div><div class="campo"><label for="cX">Valor</label><div class="con-sel"><input id="cX" inputmode="decimal" autocomplete="off" value="' + esc(c.x) + '"><select id="cU" aria-label="Unidad">' + unidades(c.t, c.u) + '</select></div></div></div><div class="herr-res" id="cR" aria-live="polite"></div></div></section>';
    convertir();
  }
  function convertir() { const c = S().conv, x = F.base(lee(c.x), c.t, c.u); $('#cR').innerHTML = Number.isFinite(x) ? '<dl class="filas">' + U(c.t).map((u, i) => (i === c.u ? '' : '<div><dt>' + u[0] + '</dt><dd>' + N(F.desde(x, c.t, i), 7) + '</dd></div>')).join('') + '</dl>' : '<p class="nota ojo">Escribe un número, por ejemplo 2,5.</p>'; }

  // ───────── Eventos ─────────
  caja.addEventListener('input', e => {
    const t = e.target, l = t.dataset.l, q = F.busca(id);
    if (l) { const x = S()[t.closest('[data-lado]').dataset.lado]; x[l] = l === 'u' ? Number(t.value) : t.value.slice(0, l === 'n' ? 40 : 14); persiste(); comparar(); pinta0(); }
    if (t.dataset.f || t.dataset.fu) { const k = t.dataset.f || t.dataset.fu, v = q.v.find(x => x.k === k), d = dato(q, v).slice(); if (t.dataset.f) d[0] = t.value.slice(0, 20); else d[1] = Number(t.value); (S().v[id] = S().v[id] || {})[k] = d; persiste(); calcula(); }
    if (t.id === 'fisU') { const k = halla(q), v = q.v.find(x => x.k === k); (S().v[id] = S().v[id] || {})[k] = [dato(q, v)[0], Number(t.value)]; persiste(); calcula(); $('#fisU').focus(); }
    if (t.id === 'fisBusca') lista(t.value);
    if (t.id === 'cT') { S().conv = { t: t.value, x: S().conv.x, u: 0 }; persiste(); conversor(); $('#cT').focus(); }
    if (t.id === 'cX') { S().conv.x = t.value.slice(0, 20); persiste(); convertir(); } if (t.id === 'cU') { S().conv.u = Number(t.value); persiste(); convertir(); }
  });
  caja.addEventListener('click', e => {
    const h = e.target.closest('[data-halla]'), q = F.busca(id);
    if (h && h.dataset.halla !== halla(q)) { // lo que salió pasa a ser un dato más, para seguir jugando con los mismos números
      const k = halla(q), v = q.v.find(x => x.k === k), vals = {}; q.v.forEach(x => { if (x.k !== k) { const d = dato(q, x); vals[x.k] = F.base(lee(d[0]), x.t, d[1]); } }); const r = F.resuelve(q, k, vals), u = dato(q, v)[1];
      if (!r.error) (S().v[id] = S().v[id] || {})[k] = [txt(Number(F.desde(r.x, v.t, u).toPrecision(6))), u];
      S().k[id] = h.dataset.halla; persiste(); ficha(); $('#fisPanel [data-halla="' + h.dataset.halla + '"]').focus();
    }
    if (e.target.id === 'wjPlay') { if (reloj) return para(); desdeT = Date.now(); e.target.textContent = 'Apagar'; reloj = setInterval(() => { const s = (Date.now() - desdeT) / 1000; tic(s); if (s > 600) para(); }, 100); }
  });
  return function pinta(parte, extra) {
    if (parte === 'fuera') { if (actual) para(); actual = ''; return; }
    const v = ['watts', 'formulas', 'unidades'].includes(parte) ? parte : 'watts', antes = actual; actual = v; if (extra && F.busca(extra)) id = extra;
    document.querySelectorAll('#fisTabs a').forEach(a => { if (a.hash === '#fisica/' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (v !== 'watts') para();
    if (v === 'formulas' && antes === 'formulas' && $('#fisLista')) { lista($('#fisBusca').value); ficha(); if (matchMedia('(max-width:960px)').matches) $('#fisPanel').scrollIntoView({ block: 'start' }); return; } // conserva la búsqueda
    ({ watts, formulas, unidades: conversor })[v]();
  };
};
