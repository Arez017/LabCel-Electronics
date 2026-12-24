/* LabCel Electronics — pantalla del plano del tablero (nueva en v5). El cálculo y el dibujo están en plano.js. */
(function () {
  'use strict';
  const P = window.Plano, C = window.Calc;
  const dec = n => String(C.redondea(n, 1)).replace('.', ',');
  function monta(el, App) {
    const S = () => App.datos().plano, esc = App.esc, op = (l, v) => l.map(([k, t]) => '<option value="' + k + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + t + '</option>').join('');
    const campo = (k, t, l) => '<div class="campo"><label for="t-' + k + '">' + t + '</label><select id="t-' + k + '" data-t="' + k + '">' + op(l, S()[k]) + '</select></div>';
    let r;
    function todo() {
      el.innerHTML = '<div class="plano-cab"><div class="campo"><label for="t-nombre">Obra o cliente</label><input id="t-nombre" data-t="nombre" maxlength="60" autocomplete="off" value="' + esc(S().nombre) + '"></div>' + campo('tipo', 'Alimentación', [['mono', 'Monofásico 220 V'], ['bi', 'Bifásico 230 V'], ['tri', 'Trifásico 380 V']]) + campo('fs', 'Se usa a la vez', [[40, '40 % (casa grande)'], [60, '60 % (casa)'], [80, '80 % (local)'], [100, '100 %']]) +
        campo('dif', 'Diferencial', [['general', 'Uno general'], ['cada', 'Uno por circuito']]) + '<div class="campo"><label for="t-dist">Medidor a tablero (m)</label><input id="t-dist" data-t="dist" type="number" min="1" max="300" step="any" value="' + S().dist + '"></div></div><h3>Circuitos</h3><div class="circuitos" id="tCir"></div><div class="chips" style="margin:10px 0 18px">' +
        Object.entries(C.USOS).map(([k, u]) => '<button type="button" class="chip" data-mas="' + k + '">+ ' + u[0] + '</button>').join('') + '</div><div id="tRes" aria-live="polite"></div>';
      filas(); res();
    }
    function filas() {
      const tri = S().tipo === 'tri';
      el.querySelector('#tCir').innerHTML = S().circuitos.length ? '<div class="cto cab' + (tri ? ' con3' : '') + '"><span>N.º</span><span>Nombre</span><span>Tipo</span><span>Vatios</span><span>Metros</span>' + (tri ? '<span>3F</span>' : '') + '<span></span></div>' + S().circuitos.map((c, i) => '<div class="cto' + (tri ? ' con3' : '') + '" data-c="' + i + '"><b>' + (i + 1) + '</b><input data-cc="nombre" aria-label="Nombre" maxlength="40" value="' + esc(c.nombre) + '"><select data-cc="uso" aria-label="Tipo">' + op(Object.entries(C.USOS).map(([k, u]) => [k, u[0]]), c.uso) + '</select><input data-cc="w" aria-label="Vatios" type="number" min="0" step="any" value="' + c.w + '"><input data-cc="d" aria-label="Metros" type="number" min="1" step="any" value="' + c.d + '">' + (tri ? '<input data-cc="tri" type="checkbox" aria-label="Carga trifásica"' + (c.tri ? ' checked' : '') + '>' : '') + '<button type="button" class="quitar" data-menos="' + i + '" aria-label="Quitar circuito ' + (i + 1) + '">×</button></div>').join('') : '<p class="nota">Agrega circuitos con los botones de abajo.</p>';
    }
    function res() {
      r = P.calcula(S()); const R = el.querySelector('#tRes');
      if (r.error) { R.innerHTML = '<p class="nota ojo">' + esc(r.error) + '</p>'; return; }
      R.innerHTML = '<dl class="datos" style="margin:0 0 14px"><div><dt>Breaker general</dt><dd>' + r.general.alim.polos + 'P ' + r.general.breaker + ' A</dd></div><div><dt>Cable del medidor</dt><dd>' + r.general.cable.awg + ' AWG</dd></div><div><dt>Demanda</dt><dd>' + P.kw(r.demanda) + ' (' + dec(r.i) + ' A)</dd></div><div><dt>Tablero</dt><dd>' + (r.tablero ? r.tablero + ' módulos' : 'Más de 72 módulos') + '</dd></div>' + (r.carga ? '<div><dt>Fases R, S y T</dt><dd>' + ['R', 'S', 'T'].map(f => P.kw(r.carga[f])).join(' · ') + '</dd></div>' : '') + '</dl>' +
        r.avisos.map(a => '<p class="nota ojo">' + esc(a) + '</p>').join('') + '<div class="plano-hoja">' + P.dibuja(r) + '</div><div class="acciones" style="margin-top:14px"><button type="button" class="btn principal" data-hacer="imprimir">Imprimir plano / PDF</button><button type="button" class="btn" data-hacer="presupuesto">Pasar materiales al presupuesto</button><button type="button" class="btn" data-hacer="guardar">Guardar plano</button></div>' + guardados();
    }
    const guardados = () => { const l = App.datos().planos; return l.length ? '<h3 style="margin:20px 0 4px">Planos guardados</h3>' + l.map((x, i) => '<div class="cir"><span>' + esc(x.nombre) + '<small>' + x.circuitos.length + ' circuitos</small></span><button type="button" class="chip" data-abre="' + i + '">Abrir</button><button type="button" class="quitar" data-borra="' + i + '" aria-label="Borrar ' + esc(x.nombre) + '">×</button></div>').join('') : ''; };
    const guarda = () => { App.persiste(); res(); };
    el.addEventListener('input', e => {
      const k = e.target.dataset.t, c = e.target.dataset.cc;
      if (k) { if (k === 'dist' && !(Number(e.target.value) >= 1)) return; S()[k] = ['fs', 'dist'].includes(k) ? Number(e.target.value) : e.target.value; if (k === 'tipo') filas(); guarda(); }
      if (c) { const x = S().circuitos[+e.target.closest('[data-c]').dataset.c]; if (c === 'tri') x.tri = e.target.checked; else if (c === 'w' || c === 'd') x[c] = Math.max(c === 'd' ? 1 : 0, Number(e.target.value) || 0); else x[c] = e.target.value; if (c === 'uso') { x.w = Number(C.USOS[x.uso][1]); e.target.closest('[data-c]').querySelector('[data-cc=w]').value = x.w; } guarda(); }
    });
    el.addEventListener('focusin', e => { if (e.target.type === 'number') e.target.select(); });
    let borrar = -1;
    el.addEventListener('click', e => {
      const d = e.target.dataset, l = App.datos().planos;
      if (d.mas) { if (S().circuitos.length >= P.MAX) return App.avisa('Máximo ' + P.MAX + ' circuitos por tablero.'); S().circuitos.push({ uso: d.mas, nombre: C.USOS[d.mas][0], w: Number(C.USOS[d.mas][1]), d: 15, tri: false }); filas(); guarda(); }
      if (d.menos != null) { S().circuitos.splice(+d.menos, 1); filas(); guarda(); }
      if (d.hacer === 'presupuesto') App.alPresupuesto(P.materiales(r));
      if (d.hacer === 'imprimir') window.print();
      if (d.hacer === 'guardar') { if (!S().nombre.trim()) { el.querySelector('#t-nombre').focus(); return App.avisa('Ponle nombre a la obra arriba y vuelve a guardar.'); } const c = P.limpia(S()), i = l.findIndex(x => x.nombre === c.nombre); if (i >= 0) l[i] = c; else l.unshift(c); l.splice(100); guarda(); App.avisa(i >= 0 ? 'Plano actualizado.' : 'Plano guardado.'); }
      if (d.abre != null) { App.datos().plano = P.limpia(l[+d.abre]); App.persiste(); todo(); }
      if (d.borra != null) { if (borrar !== +d.borra) { borrar = +d.borra; e.target.textContent = '¿?'; return App.avisa('Toca otra vez para borrar «' + l[borrar].nombre + '».'); } l.splice(borrar, 1); borrar = -1; guarda(); }
    });
    todo();
  }
  /** Hoja para imprimir. */
  function hoja(App) {
    const p = App.datos().plano, r = P.calcula(p), esc = App.esc; if (r.error) return '';
    const mmq = c => String(c.com).replace('.', ',') + ' mm²';
    return App.cabeza('Diagrama unifilar') + '<h1>' + esc(p.nombre || 'Tablero eléctrico') + '</h1>' + P.dibuja(r) + '<h2>Cuadro de cargas</h2><table><thead><tr><th>N.º</th><th>Circuito</th><th class="der">Potencia</th><th class="der">Corriente</th><th>Breaker</th><th>Cable y tierra</th><th>Tubo</th><th class="der">Largo</th>' + (r.carga ? '<th>Fase</th>' : '') + '</tr></thead><tbody>' +
      r.circuitos.map(c => '<tr><td>' + c.n + '</td><td>' + esc(c.nombre || C.USOS[c.uso][0]) + '</td><td class="der">' + P.kw(c.w) + '</td><td class="der">' + dec(c.r.p.corriente) + ' A</td><td>' + c.r.alim.polos + 'P ' + c.r.breaker + ' A' + (r.dif === 'cada' && c.dif30 ? ' + dif. ' + c.r.diferencial + ' A' : '') + '</td><td>' + c.r.cable.awg + ' AWG (' + mmq(c.r.cable) + ') + ' + c.r.pe.awg + '</td><td>' + c.r.tubo.t + '</td><td class="der">' + dec(c.d) + ' m</td>' + (r.carga ? '<td>' + c.fase + '</td>' : '') + '</tr>').join('') +
      '<tr><td></td><td><b>Total instalado</b></td><td class="der"><b>' + P.kw(r.total) + '</b></td><td colspan="' + (r.carga ? 6 : 5) + '">Demanda al ' + p.fs + ' %: ' + P.kw(r.demanda) + ', ' + dec(r.i) + ' A</td></tr></tbody></table><p class="h-pie">Cobre THHN en tubo PVC. Caída máxima: 3 % en ramales y 2 % en acometida. Cálculo de apoyo: un electricista calificado debe verificarlo en sitio según NB 777 y los requisitos de la distribuidora.</p>';
  }
  window.Electricidad.splice(1, 0, { id: 'plano', titulo: 'Plano del tablero', uso: 'Unifilar y cuadro de cargas, listos para imprimir.', campos: [], monta, hoja });
})();
