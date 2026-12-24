/* LabCel Electronics — pantalla del laboratorio: protoboard, componentes, teoría y quiz (nuevo en v3).
   app.js lo arranca y le pasa sus herramientas (guardar, avisar, dibujar textos seguros). */
window.Laboratorio = function (App) {
  'use strict';
  const K = window.Circuito, C = window.Calc, DAT = window.LabDatos, { $, esc, avisa, persiste } = App, b = C.bonito;
  const L = () => App.datos().lab;
  const clon = o => JSON.parse(JSON.stringify(o));

  // ───────── Medidas de la protoboard ─────────
  const P = 22, X0 = 24, ANCHO = X0 * 2 + (K.COLS - 1) * P, ALTO = 336, Y = { '+': 24, '-': 312, u: 368 }; // CAMBIO v5: u = pines del Arduino
  const xy = h => { const o = K.hoyo(h); return { x: X0 + o.col * (o.z === 'u' ? 33 : P), y: o.z === 't' ? 58 + o.fila * P : o.z === 'b' ? 190 + o.fila * P : Y[o.z] }; };
  const TODOS = [];
  for (let c = 0; c < K.COLS; c++) { TODOS.push('+:' + c, '-:' + c); for (let f = 0; f < 5; f++) TODOS.push('t:' + c + ':' + f, 'b:' + c + ':' + f); }
  const PINES = K.PINES.map((_, i) => 'u:' + i), todos = () => (L().arduino ? TODOS.concat(PINES) : TODOS), hs = p => K.patas(p).map(k => p[k]);
  const ocupados = (menos) => new Set(L().piezas.filter(p => p.id !== menos).flatMap(hs).concat(L().cables.flat()));

  let sel = null, pendiente = null, midiendo = false, puntas = [], agarre = null, sim = null, reto = 0, pin = 'D13', t0 = Date.now(), reles = {};
  const pieza = id => L().piezas.find(p => p.id === id);
  const historial = [];
  const recuerda = () => { historial.push(JSON.stringify({ piezas: L().piezas, cables: L().cables, arduino: L().arduino || null })); if (historial.length > 60) historial.shift(); };
  function cambia(f) { recuerda(); f(); refresca(); persiste(); }
  function pon(c) { Object.assign(L(), { arduino: null }, K.limpiaCircuito(c)); reles = {}; sel = null; pendiente = null; puntas = []; }

  // ───────── Dibujo ─────────
  const grueso = { bateria: 0, resistencia: 20, led: 11, interruptor: 19, pulsador: 12, potenciometro: 14, ldr: 11, diodo: 15, capacitor: 13, motor: 16, buzzer: 15, fusible: 18 };
  function cuerpo(p, d) {
    const on = d.est === 'ok';
    switch (p.tipo) {
      case 'resistencia': {
        const f = C.aBandas(p.ohm, 4), t = window.TINTAS;
        return '<rect x="-20" y="-7" width="40" height="14" rx="6" fill="#e5cfa4" stroke="' + (d.est ? '#d3261c' : '#94794a') + '" stroke-width="' + (d.est ? 2.5 : 1) + '"/>' + (f ? f.bandas.map((c, i) => '<rect x="' + [-14, -7, 0, 11][i] + '" y="-7" width="4" height="14" fill="' + t[c] + '"/>').join('') : '');
      }
      case 'led': {
        const c = K.LED[p.color], q = d.est === 'quema', b1 = d.brillo || 0;
        return (b1 > 0.05 ? '<circle r="' + (14 + 16 * b1) + '" fill="' + (q ? '#fff' : c[1]) + '" opacity="' + (0.15 + 0.35 * b1).toFixed(2) + '"/>' : '') +
          '<path d="M8 -8 A11 11 0 1 0 8 8 Z" fill="' + (q ? '#3a2a2a' : b1 > 0.05 ? c[1] : c[2]) + '" stroke="#2a1517" stroke-width="1.2"/>' + (q ? '<path d="M-6 -6L4 5M4 -6L-6 5" stroke="#ff6a4d" stroke-width="2.5"/>' : '<circle cx="-4" cy="-4" r="2.6" fill="#fff" opacity=".55"/>');
      }
      case 'interruptor': return '<rect x="-19" y="-9" width="38" height="18" rx="9" fill="' + (p.on ? '#1f8a45' : '#6d7780') + '" stroke="#22292f"/><circle cx="' + (p.on ? 10 : -10) + '" r="7" fill="#fff" stroke="#22292f"/>';
      case 'pulsador': return '<rect x="-12" y="-12" width="24" height="24" rx="4" fill="#39434c" stroke="#161b20"/><circle r="' + (p.on ? 6 : 8) + '" fill="' + (p.on ? '#ff9a3d' : '#d8dde1') + '" stroke="#161b20"/>';
      case 'potenciometro': { const a = (-135 + 270 * p.pos / 100) * Math.PI / 180; return '<circle r="14" fill="#2f63a8" stroke="#173761"/><circle r="8" fill="#e8edf2"/><path d="M0 0L' + (8 * Math.sin(a)).toFixed(1) + ' ' + (-8 * Math.cos(a)).toFixed(1) + '" stroke="#17212b" stroke-width="2.6"/>'; }
      case 'ldr': return '<circle r="11" fill="' + { sol: '#ffd9a0', cuarto: '#d79a5c', oscuro: '#6e5138' }[p.luz] + '" stroke="#5b3a20"/><path d="M-7 5V-5H-3V5H1V-5H5V5" fill="none" stroke="#8d2c1d" stroke-width="1.8"/>';
      case 'diodo': return '<rect x="-14" y="-6" width="28" height="12" rx="2" fill="#23282d" stroke="' + (d.est === 'quema' ? '#ff4a35' : '#000') + '"/><rect x="7" y="-6" width="4" height="12" fill="#dfe4e8"/>';
      case 'capacitor': return '<rect x="-13" y="-10" width="26" height="20" rx="4" fill="' + (d.est === 'reves' ? '#a3261c' : '#26477a') + '" stroke="#12233d"/><rect x="6" y="-10" width="6" height="20" fill="#cdd8e6"/><path d="M7.500 0h3" stroke="#12233d" stroke-width="2"/>';
      case 'motor': return '<circle r="16" fill="#aeb6bd" stroke="#4d5861" stroke-width="2"/><g' + (on ? ' class="gira"' + (d.sentido < 0 ? ' style="animation-direction:reverse"' : '') : '') + '><path d="M-11 0H11M0 -11V11" stroke="#17212b" stroke-width="3.500" stroke-linecap="round"/><circle cx="8" r="2.5" fill="#f2c500"/></g>';
      case 'buzzer': return (on ? '<circle class="onda" r="16" fill="none" stroke="#0bb4e4" stroke-width="2.500"/>' : '') + '<circle r="15" fill="#22282e" stroke="#000"/><circle r="3.500" fill="#77828b"/>';
      case 'fusible': return '<rect x="-18" y="-6" width="36" height="12" rx="3" fill="#dff1f7" stroke="#77868f"/><rect x="-18" y="-6" width="7" height="12" fill="#a9b3ba"/><rect x="11" y="-6" width="7" height="12" fill="#a9b3ba"/>' + (p.fundido ? '<path d="M-10 0h6M4 0h6" stroke="#d3261c" stroke-width="2"/><circle r="4" fill="#5b4a45" opacity=".6"/>' : '<path d="M-10 0H10" stroke="#59656d" stroke-width="1.600"/>');
    }
    return '';
  }
  const detalle = p => ({ resistencia: () => b(p.ohm, 'Ω'), potenciometro: () => b(p.ohm * p.pos / 100, 'Ω'), capacitor: () => b(p.uf * 1e-6, 'F'), bateria: () => b(p.v, 'V'), fusible: () => b(p.ma / 1000, 'A') }[p.tipo] || (() => ''))();

  // CAMBIO v5: transistor (3 patas) y relé (5 patas)
  function dibujaQ(p, act, nom) {
    const q = hs(p).map(xy), d = sim.det[p.id], mx = (q[0].x + q[2].x) / 2, my = (q[0].y + q[1].y + q[2].y) / 3 - 18;
    return q.map((x, i) => '<path d="M' + x.x + ' ' + x.y + 'L' + (mx - 7 + i * 7) + ' ' + (my + 8) + '" stroke="#8c979f" stroke-width="3" fill="none" stroke-linecap="round"/>').join('') +
      '<g transform="translate(' + mx + ' ' + my + ')">' + (act ? '<rect class="marco" x="-20" y="-18" width="40" height="34" rx="8"/>' : '') + '<path d="M-14 9V0A14 13 0 0 1 14 0V9Z" fill="#23282d" stroke="' + (d.est === 'quema' ? '#ff4a35' : d.est === 'ok' || d.est === 'medio' ? '#3ee06f' : '#000') + '" stroke-width="' + (d.est === 'corte' || !d.est ? 1 : 2.5) + '"/><text class="volt" style="font-size:9px" y="5">' + p.canal + '</text></g>' +
      q.map((x, i) => '<text class="pin" x="' + x.x + '" y="' + (x.y + 15) + '">' + 'CBE'[i] + '</text>').join('') + '<text class="rotulo" x="' + (mx + 26) + '" y="' + (my + 2) + '">' + nom + '</text>';
  }
  function dibujaK(p, act, nom) {
    const q = hs(p).map(xy), d = sim.det[p.id], x = q[0].x - 11, w = q[3].x - q[0].x + 22, y = q[0].y + 5, h = q[1].y - q[0].y - 10, c = q[2].x;
    return '<g transform="translate(' + (x + w / 2) + ' ' + (y + h / 2) + ')"><rect ' + (act ? 'class="marco" ' : '') + 'x="' + (-w / 2 - 4) + '" y="' + (-h / 2 - 4) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" rx="7" fill="transparent"/><rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" rx="4" fill="' + (d.est === 'quema' ? '#8f2a20' : '#1557a8') + '" stroke="' + (d.on ? '#84e03c' : '#0b2f5c') + '" stroke-width="' + (d.on ? 3 : 1) + '"/></g>' +
      '<g pointer-events="none"><path d="M' + c + ' ' + (y + 16) + 'L' + (d.on ? q[3].x - 3 + ' ' + (y + 16) : q[4].x - 9 + ' ' + (y + h - 6)) + '" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>' + q.map((k, i) => '<circle cx="' + k.x + '" cy="' + k.y + '" r="4" fill="#c9d2d8" stroke="#39434c"/><text class="pin" style="fill:#fff" x="' + k.x + '" y="' + (i === 1 || i === 4 ? y + h - 4 : y + 11) + '">' + K.TIPOS.rele.pn[i] + '</text>').join('') + '<text class="volt" style="font-size:10px" x="' + (q[0].x + 24) + '" y="' + (y + h / 2 + 7) + '">' + nom + '</text></g>';
  }
  function dibujaArduino() {
    const act = sel === 'u';
    return '<g class="placa-ard" data-ard="1"><rect x="0" y="346" width="' + ANCHO + '" height="66" rx="9" fill="#0c7f86" stroke="' + (act ? '#84e03c' : '#07575c') + '" stroke-width="' + (act ? 3 : 1) + '"/><text x="14" y="405" class="volt" style="text-anchor:start;font-size:11px">Arduino Uno</text>' + K.PINES.map((n, i) => {
      const q = xy('u:' + i), m = L().arduino[n], d = sim.pines && sim.pines[n], sale = m && !['entrada', 'pullup'].includes(m.m);
      return '<g data-pin="' + n + '"><rect x="' + (q.x - 15) + '" y="378" width="30" height="16" rx="4" fill="' + (act && pin === n ? '#84e03c' : sale && d.on ? '#ffd21f' : m ? '#dff3f4' : '#07575c') + '"/><text x="' + q.x + '" y="390" class="pin" style="fill:' + ((act && pin === n) || m ? '#0b2a2c' : '#fff') + '">' + n + '</text></g>'; }).join('') + '</g>';
  }

  function dibuja() {
    const foco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.pieza;
    const nom = sim.nombres, l = L(), pilas = l.piezas.filter(p => p.tipo === 'bateria');
    let s = '<rect x="0" y="0" width="' + ANCHO + '" height="' + ALTO + '" rx="10" fill="#f4efe2" stroke="#cfc6b0"/><rect x="0" y="157" width="' + ANCHO + '" height="22" fill="#e2dac6"/>' +
      '<path d="M14 11H' + (ANCHO - 14) + '" stroke="#d3261c" stroke-width="2"/><path d="M14 325H' + (ANCHO - 14) + '" stroke="#1f5fbf" stroke-width="2"/><text x="6" y="29" class="riel" fill="#d3261c">+</text><text x="7" y="316" class="riel" fill="#1f5fbf">−</text>';
    const red1 = pendiente && K.red(pendiente);
    if (l.arduino) s += dibujaArduino();
    $('#placa').setAttribute('viewBox', '-128 -4 774 ' + (l.arduino ? 420 : 344));
    todos().forEach(h => { const q = xy(h); s += '<circle class="hoyo' + (h === pendiente ? ' elegido' : red1 === K.red(h) ? ' misma' : '') + '" data-hoyo="' + h + '" cx="' + q.x + '" cy="' + q.y + '" r="4"/><circle data-hoyo="' + h + '" cx="' + q.x + '" cy="' + q.y + '" r="10.500" fill="transparent"/>'; });

    l.piezas.filter(p => p.tipo !== 'bateria').forEach(p => {
      if (K.TIPOS[p.tipo].patas) { s += '<g class="pieza' + (sel === p.id ? ' activa' : '') + '" data-pieza="' + p.id + '" tabindex="0" role="button" aria-label="' + nom[p.id] + ', ' + K.TIPOS[p.tipo].n + '">' + (p.tipo === 'rele' ? dibujaK : dibujaQ)(p, sel === p.id, nom[p.id]) + '</g>'; return; }
      const A = xy(p.a), B = xy(p.b), d = sim.det[p.id], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, ang = Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI, act = sel === p.id;
      s += '<g class="pieza' + (act ? ' activa' : '') + '" data-pieza="' + p.id + '" tabindex="0" role="button" aria-label="' + nom[p.id] + ', ' + K.TIPOS[p.tipo].n + '"><path d="M' + A.x + ' ' + A.y + 'L' + B.x + ' ' + B.y + '" stroke="#8c979f" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M' + A.x + ' ' + A.y + 'L' + B.x + ' ' + B.y + '" stroke="transparent" stroke-width="20"/><g transform="translate(' + mx + ' ' + my + ') rotate(' + ang.toFixed(1) + ')">' + (act ? '<rect class="marco" x="' + (-grueso[p.tipo] - 6) + '" y="-20" width="' + (grueso[p.tipo] * 2 + 12) + '" height="40" rx="8"/>' : '') + cuerpo(p, d) + '</g>' +
        (K.TIPOS[p.tipo].polar ? '<text class="signo" x="' + (A.x + (B.x - A.x) * 0.17) + '" y="' + (A.y + (B.y - A.y) * 0.17 - 5) + '">+</text>' : '') +
        '<text class="rotulo" x="' + mx + '" y="' + (my + (Math.abs(ang % 180) > 45 && Math.abs(ang % 180) < 135 ? 4 : 27)) + '"' + (Math.abs(ang % 180) > 45 && Math.abs(ang % 180) < 135 ? ' dx="34"' : '') + '>' + nom[p.id] + (detalle(p) ? ' ' + detalle(p) : '') + '</text></g>';
    });
    pilas.forEach((p, i) => {
      const A = xy(p.a), B = xy(p.b), y = 168 + (i - (pilas.length - 1) / 2) * 62, act = sel === p.id;
      const cab = (q, y0, c) => '<path d="M-26 ' + y0 + 'C-4 ' + y0 + ' ' + (q.x - 26) + ' ' + q.y + ' ' + q.x + ' ' + q.y + '" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/>';
      s += '<g class="pieza' + (act ? ' activa' : '') + '" data-pieza="' + p.id + '" tabindex="0" role="button" aria-label="' + nom[p.id] + '">' + cab(A, y - 12, '#d3261c') + cab(B, y + 12, '#3b7ddd') +
        '<rect class="marco" x="-120" y="' + (y - 28) + '" width="98" height="56" rx="9" style="' + (act ? '' : 'display:none') + '"/><rect x="-114" y="' + (y - 22) + '" width="86" height="44" rx="6" fill="#23282d" stroke="' + (sim.det[p.id].est === 'corto' ? '#ff3b2b' : '#000') + '" stroke-width="' + (sim.det[p.id].est === 'corto' ? 4 : 1) + '"/><path d="M-114 ' + (y + 6) + 'v10a6 6 0 0 0 6 6h74a6 6 0 0 0 6 -6v-10z" fill="#0bb4e4"/>' +
        '<text x="-72" y="' + (y + 1) + '" class="volt">' + detalle(p) + '</text><text x="-36" y="' + (y - 8) + '" class="signo" style="fill:#ff7b70">+</text><text x="-36" y="' + (y + 17) + '" class="signo" style="fill:#fff">−</text></g>';
    });
    const COL = ['#e0a100', '#1f8a45', '#7a3fb0', '#d9661f', '#0b8fb8', '#b03a78'];
    l.cables.forEach((c, i) => {
      const A = xy(c[0]), B = xy(c[1]), z = c.map(h => h[0]), col = z.includes('+') ? '#d3261c' : z.includes('-') ? '#3b7ddd' : COL[i % COL.length];
      const dx = B.x - A.x, dy = B.y - A.y, comba = Math.min(26, 8 + Math.hypot(dx, dy) * 0.1), n = Math.hypot(dx, dy) || 1, d = 'M' + A.x + ' ' + A.y + 'Q' + ((A.x + B.x) / 2 - dy / n * comba).toFixed(1) + ' ' + ((A.y + B.y) / 2 + dx / n * comba).toFixed(1) + ' ' + B.x + ' ' + B.y;
      s += '<g class="cable' + (sel === 'c' + i ? ' activa' : '') + '" data-cable="' + i + '"><path d="' + d + '" stroke="transparent" stroke-width="14"/>' + (sel === 'c' + i ? '<path d="' + d + '" stroke="#0bb4e4" stroke-width="10" opacity=".5"/>' : '') + '<path d="' + d + '" stroke="' + col + '" stroke-width="4.500" stroke-linecap="round"/></g>';
    });
    const act = typeof sel === 'number' && pieza(sel);
    if (act && act.tipo !== 'rele') K.patas(act).forEach(k => { const q = xy(act[k]); s += '<circle class="pata" data-pata="' + k + '" cx="' + q.x + '" cy="' + q.y + '" r="8"/>'; });
    puntas.forEach((h, i) => { const q = xy(h); s += '<g pointer-events="none"><path d="M' + q.x + ' ' + q.y + 'l14 -34" stroke="' + (i ? '#23282d' : '#d3261c') + '" stroke-width="7" stroke-linecap="round"/><circle cx="' + q.x + '" cy="' + q.y + '" r="4" fill="#fff" stroke="' + (i ? '#23282d' : '#d3261c') + '" stroke-width="2"/></g>'; });
    $('#placa').innerHTML = s;
    if (foco) { const f = $('#placa [data-pieza="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); }
  }

  // ───────── Panel de la derecha ─────────
  const op = (l, v) => l.map(([x, t]) => '<option value="' + x + '"' + (String(x) === String(v) ? ' selected' : '') + '>' + t + '</option>').join('');
  const campo = (k, t, html) => '<div class="campo"><label for="p-' + k + '">' + t + '</label>' + html + '</div>';
  function controles(p) {
    switch (p.tipo) {
      case 'bateria': return campo('v', 'Voltaje', '<select id="p-v" data-p="v">' + op(Object.keys(K.PILAS).map(Number).sort((x, y) => x - y).map(v => [v, b(v, 'V') + (v === 5 ? ' (USB)' : '')]), p.v) + '</select>');
      case 'resistencia': return campo('ohm', 'Valor', '<input id="p-ohm" data-p="ohm" value="' + b(p.ohm).replace(' ', '') + '" autocomplete="off">') + '<div class="chips">' + [220, 330, 470, 1000, 4700, 10000].map(v => '<button type="button" class="chip" data-ohm="' + v + '" aria-pressed="' + (v === p.ohm) + '">' + b(v, 'Ω') + '</button>').join('') + '</div>';
      case 'led': return campo('color', 'Color', '<select id="p-color" data-p="color">' + op(Object.keys(K.LED).map(c => [c, c[0].toUpperCase() + c.slice(1)]), p.color) + '</select>');
      case 'ldr': return campo('luz', 'Luz que recibe', '<select id="p-luz" data-p="luz">' + op([['sol', 'Mucha luz (300 Ω)'], ['cuarto', 'Cuarto normal (5 kΩ)'], ['oscuro', 'Oscuro (200 kΩ)']], p.luz) + '</select>');
      case 'potenciometro': return campo('ohm', 'Valor total', '<select id="p-ohm" data-p="ohm">' + op([1000, 5000, 10000, 50000, 100000].map(v => [v, b(v, 'Ω')]), p.ohm) + '</select>') + campo('pos', 'Perilla', '<input type="range" id="p-pos" data-p="pos" min="0" max="100" value="' + p.pos + '">');
      case 'capacitor': return campo('uf', 'Valor en µF', '<input id="p-uf" data-p="uf" type="number" min="0.001" step="any" value="' + p.uf + '">');
      case 'fusible': return campo('ma', 'Aguanta', '<select id="p-ma" data-p="ma">' + op([100, 250, 500, 1000, 2000].map(v => [v, b(v / 1000, 'A')]), p.ma) + '</select>') + (p.fundido ? '<button type="button" class="btn principal" data-h="cambiar">Cambiar fusible</button>' : '');
      case 'transistor': return campo('canal', 'Tipo', '<select id="p-canal" data-p="canal">' + op([['NPN', 'NPN (el más común)'], ['PNP', 'PNP']], p.canal) + '</select>');
      case 'interruptor': return '<button type="button" class="btn principal" data-h="on">' + (p.on ? 'Apagar' : 'Prender') + '</button>';
      case 'pulsador': return '<button type="button" class="btn principal" data-h="on">' + (p.on ? 'Soltar' : 'Apretar') + '</button>';
    }
    return '';
  }
  function lecturas(p) {
    const fila = f => '<dl class="filas">' + f.map(x => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('') + '</dl>', cero = (x, u) => b(Math.abs(x) < (u === 'V' ? 1e-3 : 1e-6) ? 0 : x, u);
    if (p.tipo === 'transistor') { const d = sim.det[p.id]; return fila([['Estado', { corte: 'Cerrado', ok: 'Abierto del todo', medio: 'A medias', quema: 'Se quema' }[d.est]], ['Base', cero(d.ib, 'A')], ['Colector', cero(d.i, 'A')], ['Entre C y E', cero(d.v, 'V')]]) + '<p class="suave" style="font-size:14px;margin-bottom:12px">Es como una llave de agua: una corriente chica en la base abre el paso entre C y E.</p>'; }
    if (p.tipo === 'rele') { const d = sim.det[p.id]; return fila([['Bobina', cero(d.v, 'V') + ' · ' + cero(d.i, 'A')], ['Contacto', d.on ? 'COM con NA' : 'COM con NC'], ['Por el contacto', cero(d.ic, 'A')]]); }
    const d = sim.det[p.id], f = [['Voltaje', b(Math.abs(d.v) < 1e-3 ? 0 : d.v, 'V')], ['Corriente', b(Math.abs(d.i) < 1e-6 ? 0 : d.i, 'A')]];
    if (d.p > 1e-5) f.push(['Potencia', b(d.p, 'W')]);
    return '<dl class="filas">' + f.map(x => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('') + '</dl>';
  }
  // CAMBIO v5: qué hace cada pin del Arduino
  function panelArduino() {
    const A = L().arduino, n = pin, x = A[n] || { m: 'libre' }, esD = n[0] === 'D';
    return '<h3>Arduino Uno</h3><div class="pines">' + K.DIGITALES.map(d => '<button type="button" class="chip" data-elige="' + d + '" aria-pressed="' + (d === n) + '">' + d + (A[d] ? ' •' : '') + '</button>').join('') + '</div>' + (esD ? campo('m', 'Qué hace ' + n, '<select id="p-m" data-u="m">' + op(Object.entries(K.MODOS), x.m) + '</select>') +
      (x.m === 'parpadea' ? campo('ms', 'Cambia cada (ms)', '<input id="p-ms" data-u="ms" type="number" min="100" max="10000" step="50" value="' + x.ms + '">') : '') +
      (x.m === 'copia' || x.m === 'inverso' ? campo('de', 'Entrada que mira', '<select id="p-de" data-u="de">' + op(K.DIGITALES.filter(d => d !== n).map(d => [d, d]), x.de) + '</select>') : '') +
      (x.m === 'menor' || x.m === 'mayor' ? campo('de', 'Sensor', '<select id="p-de" data-u="de">' + op([['A0', 'A0'], ['A1', 'A1']], x.de) + '</select>') + campo('um', 'Límite (0 a 1023)', '<input id="p-um" data-u="um" type="number" min="0" max="1023" value="' + x.um + '">') : '') : '<p class="suave" style="margin-bottom:12px">' + ({ '5V': 'Alimenta sensores y módulos: hasta unos 500 mA por USB.', GND: 'El negativo de todo. Une aquí todos los GND.' }[n] || 'Entrada analógica: lee de 0 a 5 V como un número de 0 a 1023.') + '</p>') +
      '<div id="labLect">' + lectArduino() + '</div><div class="chips"><button type="button" class="chip" data-h="codigo">Ver código</button><button type="button" class="chip" data-h="sinard">Quitar Arduino</button></div>';
  }
  function lectArduino() {
    const d = sim.pines && sim.pines[pin], f = d ? [['Voltaje en ' + pin, b(Math.abs(d.v) < 1e-3 ? 0 : d.v, 'V')]] : [];
    if (d && pin[0] === 'A') f.push(['Lectura', d.lee]); if (d && Math.abs(d.i) > 1e-6) f.push([d.i > 0 ? 'Entrega' : 'Recibe', b(Math.abs(d.i), 'A')]);
    return f.length ? '<dl class="filas">' + f.map(x => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('') + '</dl>' : '';
  }
  function panel() {
    if (sel === 'u' && L().arduino) { $('#labPanel').innerHTML = panelArduino(); return; }
    const p = typeof sel === 'number' ? pieza(sel) : null, cab = typeof sel === 'string' && sel !== 'u' && L().cables[+sel.slice(1)];
    $('#labPanel').innerHTML = p ? '<h3>' + sim.nombres[p.id] + ' · ' + K.TIPOS[p.tipo].n + '</h3>' + controles(p) + '<div id="labLect">' + lecturas(p) + '</div><div class="chips">' + (['interruptor', 'pulsador', 'rele'].includes(p.tipo) ? '' : '<button type="button" class="chip" data-h="girar">Invertir patas</button>') + '<button type="button" class="chip" data-h="quitar">Quitar</button></div>'
      : cab ? '<h3>Cable</h3><p class="suave">Une dos puntos de la placa.</p><div class="chips" style="margin-top:12px"><button type="button" class="chip" data-h="quitar">Quitar cable</button></div>'
      : '<h3>Cómo se usa</h3><ul class="ayuda"><li>Toca un componente de arriba y aparece en la placa.</li><li>Para poner un cable, toca un agujero y luego otro.</li><li>Arrastra una pieza para moverla. Si la tocas, arrastra sus patas celestes.</li><li>Los 5 agujeros de una columna están unidos por dentro.</li></ul>';
  }
  function estado() {
    $('#labAvisos').innerHTML = sim.avisos.slice(0, 4).map(a => '<p class="nota ' + a[0] + '">' + esc(a[1]) + '</p>').join('');
    $('#btnMedir').setAttribute('aria-pressed', String(midiendo));
    $('#labTester').hidden = !midiendo;
    $('#labTester').innerHTML = midiendo ? '<b>' + (sim.lectura == null ? '---' : (Math.abs(sim.lectura) < 0.005 ? '0,00' : C.redondea(sim.lectura, 2).toFixed(2).replace('.', ','))) + ' V</b><span>' + (puntas.length === 0 ? 'Toca un agujero para la punta roja' : puntas.length === 1 ? 'Ahora la punta negra' : 'Voltaje entre las dos puntas') + '</span>' : '';
    const r = K.RETOS[reto], ok = r[2](L(), sim);
    $('#labReto').className = 'reto' + (ok ? ' hecho' : '');
    $('#labReto').innerHTML = '<div><b>' + (ok ? '✓ Reto logrado: ' : 'Reto ' + (reto + 1) + ' de ' + K.RETOS.length + ': ') + r[0] + '</b><span>' + r[1] + '</span></div><button type="button" class="chip" id="otroReto">' + (ok ? 'Siguiente' : 'Otro reto') + '</button>';
    $('#btnDeshacer').disabled = !historial.length;
  }
  function calcula() { // los fusibles que saltan se quedan fundidos
    sim = K.simula(L(), midiendo && puntas.length === 2 ? puntas : null, { t: Date.now() - t0, rele: reles }); reles = sim.rele;
    if (sim.fundidos.length) L().piezas.forEach(p => { if (sim.fundidos.includes(p.id)) p.fundido = true; });
  }
  function refresca(sinPanel) { calcula(); dibuja(); if (sinPanel) { const p = pieza(sel), z = $('#labLect'); if (z) z.innerHTML = sel === 'u' ? lectArduino() : p ? lecturas(p) : ''; } else panel(); estado(); }

  // CAMBIO v5: el parpadeo del Arduino corre en vivo mientras miras la placa
  let faseAnt = '';
  setInterval(() => {
    const A = L().arduino; if (!A || agarre || document.hidden || !$('#lab-protoboard').offsetParent) return;
    const f = Object.entries(A).filter(x => x[1].m === 'parpadea').map(x => Math.floor((Date.now() - t0) / x[1].ms) % 2).join('');
    if (f && f !== faseAnt) { faseAnt = f; refresca(true); }
  }, 50);

  // ───────── Acciones ─────────
  function agrega(tipo) {
    if (L().piezas.length >= 40) return avisa('La placa ya está llena.');
    const u = ocupados(), i = K.TIPOS[tipo].ini;
    if (K.TIPOS[tipo].patas) { // CAMBIO v5
      const usadas = new Set([...u].map(K.red)), forma = tipo === 'rele' ? c => ['t:' + c + ':4', 'b:' + c + ':0', 't:' + (c + 3) + ':4', 't:' + (c + 6) + ':4', 'b:' + (c + 6) + ':0'] : null;
      const lugares = []; for (let c = 1; c + (forma ? 6 : 4) < K.COLS; c++) if (forma) lugares.push(forma(c)); else for (const zf of ['t:3', 'b:3', 't:1', 'b:1']) { const [zn, f] = zf.split(':'); lugares.push([0, 2, 4].map(k => zn + ':' + (c + k) + ':' + f)); }
      const h = lugares.find(l => l.every(x => !u.has(x) && !usadas.has(K.red(x)))) || lugares.find(l => l.every(x => !u.has(x)));
      if (!h) return avisa('No queda espacio. Quita o mueve algo.');
      return cambia(() => { const n = Math.max(0, ...L().piezas.map(p => p.id)) + 1, p = { id: n, tipo }; K.patas(p).forEach((k, m) => { p[k] = h[m]; }); L().piezas.push(Object.assign(p, i)); sel = n; pendiente = null; });
    }
    let a, z;
    if (tipo === 'bateria') {
      if (L().piezas.filter(p => p.tipo === tipo).length >= 3) return avisa('Máximo 3 pilas.');
      for (let c = 0; c < K.COLS && !a; c++) if (!u.has('+:' + c) && !u.has('-:' + c)) { a = '+:' + c; z = '-:' + c; }
    } else busca: for (const limpio of [true, false]) for (const zona of ['t', 'b']) for (let f = 1; f < 5; f += 2) for (let c = 1; c + 4 < K.COLS; c += limpio ? 1 : 1) {
      const h = [zona + ':' + c + ':' + f, zona + ':' + (c + 4) + ':' + f];
      const red = new Set([...u].map(K.red)), cruza = L().piezas.some(p => { const q = hs(p).map(K.hoyo).filter(o => o.z === zona && Math.abs(o.fila - f) < 2).map(o => o.col); return q.length && Math.min(...q) < c + 4 && Math.max(...q) > c; });
      if (u.has(h[0]) || u.has(h[1]) || cruza || (limpio && (red.has(zona + c) || red.has(zona + (c + 4))))) continue;
      a = h[0]; z = h[1]; break busca;
    }
    if (!a || !z) return avisa('No queda espacio. Quita o mueve algo.');
    cambia(() => { const n = Math.max(0, ...L().piezas.map(p => p.id)) + 1; L().piezas.push(Object.assign({ id: n, tipo, a, b: z }, i)); sel = n; pendiente = null; });
  }
  function quita() {
    if (sel == null || sel === 'u') return;
    cambia(() => { if (typeof sel === 'string') L().cables.splice(+sel.slice(1), 1); else L().piezas = L().piezas.filter(p => p.id !== sel); sel = null; });
  }
  function libreEn(h, u) { // si el agujero está ocupado, usa otro de la misma columna
    if (!u.has(h)) return h;
    const o = K.hoyo(h);
    if (o.z === '+' || o.z === '-' || o.z === 'u') return todos().filter(x => x[0] === o.z && (o.z !== 'u' || K.red(x) === K.red(h)) && !u.has(x)).sort((p, q) => Math.abs(K.hoyo(p).col - o.col) - Math.abs(K.hoyo(q).col - o.col))[0];
    return TODOS.find(x => K.red(x) === K.red(h) && !u.has(x));
  }
  function tocaHoyo(h) {
    if (midiendo) { if (puntas.length === 2) puntas = []; if (puntas[0] !== h) puntas.push(h); return refresca(); }
    if (!pendiente) { pendiente = h; sel = null; return refresca(); }
    if (pendiente === h) { pendiente = null; return refresca(); }
    if (K.red(pendiente) === K.red(h)) { pendiente = h; refresca(); return avisa('Esos dos agujeros ya están unidos por dentro.'); }
    const u = ocupados(), a = libreEn(pendiente, u); if (a) u.add(a); const z = libreEn(h, u);
    if (!a || !z) { pendiente = null; refresca(); return avisa('Ese punto ya está lleno. Usa otro.'); }
    cambia(() => { L().cables.push([a, z]); pendiente = null; const d = [a, z].filter(x => x[0] === 'u').map(x => K.PINES[x.slice(2)]).find(x => x[0] === 'D' && !L().arduino[x]); if (d) { sel = 'u'; pin = d; avisa(d + ' todavía no hace nada: elige qué hace en el panel.'); } });
  }
  function mueve(p, dc, df) { // devuelve los agujeros nuevos o null si no entra
    if (p.tipo === 'rele') df = 0;
    const u = ocupados(p.id), n = hs(p).map(h => {
      const o = K.hoyo(h), col = o.col + dc; if (col < 0 || col >= K.COLS) return null;
      if (o.z === '+' || o.z === '-') return o.z + ':' + col;
      const i = (o.z === 'b' ? 5 : 0) + o.fila + df; return i < 0 || i > 9 ? null : (i > 4 ? 'b' : 't') + ':' + col + ':' + i % 5;
    });
    return n.every(h => h && !u.has(h)) ? n : null;
  }

  // ───────── Mouse, dedo y teclado ─────────
  const svg = $('#placa');
  const punto = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: q.y }; };
  svg.addEventListener('pointerdown', e => {
    if (e.button || midiendo) return;
    const pata = e.target.closest('[data-pata]'), g = e.target.closest('[data-pieza]');
    if (!pata && !g) return;
    const id = pata ? sel : +g.dataset.pieza, p = pieza(id);
    agarre = { id, pata: pata && pata.dataset.pata, q: punto(e), h: hs(p), movio: false };
    svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  svg.addEventListener('pointermove', e => {
    if (!agarre) return;
    const p = pieza(agarre.id), q = punto(e);
    if (!agarre.movio && Math.hypot(q.x - agarre.q.x, q.y - agarre.q.y) < 7) return;
    if (!agarre.movio) { recuerda(); agarre.movio = true; sel = agarre.id; pendiente = null; panel(); }
    if (agarre.pata) {
      const u = ocupados(p.id); K.patas(p).forEach(k => { if (k !== agarre.pata) u.add(p[k]); });
      const h = TODOS.filter(x => !u.has(x)).reduce((m, x) => { const k = xy(x), d = Math.hypot(k.x - q.x, k.y - q.y); return d < m[1] ? [x, d] : m; }, [null, 1e9])[0];
      if (h && h !== p[agarre.pata]) { p[agarre.pata] = h; refresca(true); }
    } else if (p.tipo !== 'bateria') {
      const dy = q.y - agarre.q.y, ks = K.patas(p), ini = hs(p); ks.forEach((k, i) => { p[k] = agarre.h[i]; });
      const fila = h => { const o = K.hoyo(h); return (o.z === 'b' ? 5 : 0) + o.fila; }, base = xy(agarre.h[0]).y;
      const df = 'tb'.indexOf(agarre.h[0][0]) < 0 ? 0 : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((m, i) => (Math.abs(xy((i > 4 ? 'b' : 't') + ':0:' + i % 5).y - base - dy) < Math.abs(xy((m > 4 ? 'b' : 't') + ':0:' + m % 5).y - base - dy) ? i : m), 0) - fila(agarre.h[0]);
      const n = mueve(p, Math.round((q.x - agarre.q.x) / P), df);
      ks.forEach((k, i) => { p[k] = ini[i]; });
      if (n && n.some((x, i) => x !== ini[i])) { ks.forEach((k, i) => { p[k] = n[i]; }); refresca(true); }
    }
  });
  const suelta = () => {
    if (!agarre) return;
    const g = agarre; agarre = null;
    if (g.movio) return persiste();
    const p = pieza(g.id), ya = sel === g.id;
    sel = g.id; pendiente = null;
    if (!g.pata && (p.tipo === 'interruptor' || p.tipo === 'pulsador')) return cambia(() => { p.on = !p.on; });
    if (!ya) refresca();
  };
  svg.addEventListener('pointerup', suelta); svg.addEventListener('pointercancel', () => { agarre = null; });
  svg.addEventListener('click', e => {
    const c = e.target.closest('[data-cable]'), h = e.target.closest('[data-hoyo]');
    if (midiendo && !h) { const q = punto(e), m = todos().reduce((r, x) => { const k = xy(x), d = Math.hypot(k.x - q.x, k.y - q.y); return d < r[1] ? [x, d] : r; }, [null, 20])[0]; if (m) tocaHoyo(m); return; }
    const n = e.target.closest('[data-pin]'), ard = e.target.closest('[data-ard]');
    if (!h && !c && ard) { if (n) pin = n.dataset.pin; sel = 'u'; pendiente = null; return refresca(); }
    if (c) { sel = 'c' + c.dataset.cable; pendiente = null; refresca(); } else if (h) tocaHoyo(h.dataset.hoyo);
  });
  svg.addEventListener('keydown', e => {
    const g = e.target.closest('[data-pieza]'); if (!g) return;
    const p = pieza(+g.dataset.pieza), f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const foco = () => { const n = svg.querySelector('[data-pieza="' + p.id + '"]'); if (n) n.focus(); };
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (sel === p.id && 'on' in p) cambia(() => { p.on = !p.on; }); else { sel = p.id; refresca(); } foco(); }
    if (f && p.tipo !== 'bateria') { e.preventDefault(); const n = mueve(p, f[0], f[1]); if (n) { sel = p.id; cambia(() => { K.patas(p).forEach((k, i) => { p[k] = n[i]; }); }); foco(); } }
  });
  document.addEventListener('keydown', e => {
    if (!$('#lab-protoboard').offsetParent || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { if (sel != null) { e.preventDefault(); quita(); } }
    if (e.key === 'Escape') { pendiente = null; sel = null; puntas = []; refresca(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); deshace(); }
  });
  function deshace() { const h = historial.pop(); if (h) { pon(JSON.parse(h)); refresca(); persiste(); } }

  $('#labPiezas').innerHTML = Object.entries(K.TIPOS).map(([k, t]) => '<button type="button" class="pza" data-tipo="' + k + '"><span>' + DAT.iconos[k] + '</span>' + t.n + '</button>').join('') + '<button type="button" class="pza" data-tipo="arduino"><span>' + DAT.iconos.microcontrolador + '</span>Arduino</button>';
  function ponArduino() { if (!L().arduino) cambia(() => { L().arduino = {}; sel = 'u'; pin = 'D13'; pendiente = null; }); else { sel = 'u'; refresca(); } }
  $('#labPiezas').addEventListener('click', e => { const x = e.target.closest('[data-tipo]'); if (x) { midiendo = false; puntas = []; if (x.dataset.tipo === 'arduino') ponArduino(); else agrega(x.dataset.tipo); } });
  $('#labPanel').addEventListener('input', e => {
    const w = e.target.dataset.u;
    if (w) { // CAMBIO v5: configuración de un pin
      if ((w === 'ms' || w === 'um') && e.target.value === '') return;
      if (w === 'm') recuerda();
      const x = Object.assign({}, L().arduino[pin], { [w]: w === 'ms' || w === 'um' ? Number(e.target.value) : e.target.value });
      L().arduino = K.limpiaArduino(Object.assign({}, L().arduino, { [pin]: x })); refresca(w !== 'm'); persiste(); if (w === 'm') $('#p-m').focus(); return;
    }
    const k = e.target.dataset.p, p = pieza(sel); if (!k || !p) return;
    let v = e.target.value;
    if (k === 'ohm' && p.tipo === 'resistencia') { v = C.leeValor(v); if (!(v >= 1 && v <= 1e7)) return; }
    else if (k === 'uf') { v = Number(v); if (!(v >= 0.001 && v <= 1e5)) return; }
    else if (['ohm', 'v', 'pos', 'ma'].includes(k)) v = Number(v);
    if (k !== 'pos') recuerda();
    p[k] = v; if (k === 'ma') p.fundido = false;
    refresca(true); persiste();
    $('#labPanel').querySelectorAll('[data-ohm]').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.ohm === p.ohm)));
    if (k === 'ma') panel();
  });
  $('#labPanel').addEventListener('click', e => {
    const h = e.target.dataset.h, o = e.target.dataset.ohm, p = pieza(sel);
    if (o && p) cambia(() => { p.ohm = +o; });
    if (e.target.dataset.elige) { pin = e.target.dataset.elige; refresca(); }
    if (h === 'codigo') { $('#codArd').textContent = K.codigo(L().arduino); $('#dlgCodigo').showModal(); }
    if (h === 'sinard') cambia(() => { L().arduino = null; L().cables = L().cables.filter(c => c[0][0] !== 'u' && c[1][0] !== 'u'); sel = null; });
    if (h === 'on') cambia(() => { p.on = !p.on; });
    if (h === 'cambiar') { cambia(() => { p.fundido = false; }); if (pieza(sel).fundido) avisa('Se volvió a fundir: la falla sigue ahí.'); }
    if (h === 'girar') cambia(() => { const z = p.tipo === 'transistor' ? 'c' : 'b'; [p.a, p[z]] = [p[z], p.a]; });
    if (h === 'quitar') quita();
  });
  $('#labEjemplo').innerHTML = '<option value="">Cargar un ejemplo…</option>' + K.EJEMPLOS.map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('');
  function ejemplo(k) { const x = K.EJEMPLOS.find(q => q[0] === k); if (x) cambia(() => { pon(x[2]()); }); }
  $('#labEjemplo').addEventListener('change', e => { const k = e.target.value; e.target.value = ''; ejemplo(k); avisa('Ejemplo cargado. Con Deshacer vuelve lo que tenías.'); });
  $('#btnCopiaCod').addEventListener('click', () => App.copiar($('#codArd').textContent, 'Código copiado. Pégalo en el Arduino IDE.')); // CAMBIO v5
  $('#btnMedir').addEventListener('click', () => { midiendo = !midiendo; puntas = []; pendiente = null; sel = null; refresca(); });
  $('#btnDeshacer').addEventListener('click', deshace);
  $('#btnVaciar').addEventListener('click', () => { if (L().piezas.length || L().cables.length || L().arduino) { cambia(() => pon({})); avisa('Placa vacía. Con Deshacer la recuperas.'); } });
  $('#labReto').addEventListener('click', e => { if (e.target.id === 'otroReto') { reto = (reto + 1) % K.RETOS.length; estado(); } });
  $('#btnLabPre').addEventListener('click', () => {
    if (!L().piezas.length && !L().arduino) return avisa('Primero arma algo en la placa.');
    const n = {}, suma = (d, c) => { n[d] = (n[d] || 0) + c; };
    L().piezas.forEach(p => suma({ resistencia: () => 'Resistencia ' + b(p.ohm, 'Ω') + ' 1/4 W', led: () => 'LED ' + p.color, bateria: () => (p.v === 5 ? 'Fuente 5 V' : 'Pila o batería ' + b(p.v, 'V')), potenciometro: () => 'Potenciómetro ' + b(p.ohm, 'Ω'), capacitor: () => 'Capacitor ' + corto(p.uf) + ' µF', diodo: () => 'Diodo 1N4007', transistor: () => (p.canal === 'NPN' ? 'Transistor NPN BC337' : 'Transistor PNP BC327'), fusible: () => 'Fusible ' + b(p.ma / 1000, 'A') }[p.tipo]?.() || K.TIPOS[p.tipo].n, 1));
    if (L().arduino) suma('Arduino Uno', 1);
    suma('Protoboard', 1); if (L().cables.length) suma('Cables Dupont', L().cables.length);
    App.alPresupuesto(Object.entries(n).map(([desc, cant]) => ({ desc, unidad: 'pza', cant })));
  });
  const corto = x => String(C.redondea(x, 3)).replace('.', ',');

  // Circuitos guardados
  const dlg = $('#dlgCircuitos');
  function pintaGuardados() {
    const l = L().guardados;
    $('#cirLista').innerHTML = l.length ? l.map((x, i) => '<div class="cir"><span>' + esc(x.nombre) + '<small>' + x.piezas.length + ' piezas</small></span><button type="button" class="chip" data-abrir="' + i + '">Abrir</button><button type="button" class="quitar" data-borrar="' + i + '" aria-label="Borrar ' + esc(x.nombre) + '">×</button></div>').join('') : '<p class="suave" style="margin:0 0 12px">Todavía no guardaste circuitos.</p>';
  }
  $('#btnCircuitos').addEventListener('click', () => { pintaGuardados(); $('#cirNombre').value = ''; dlg.showModal(); });
  function guarda() {
    const nombre = $('#cirNombre').value.trim().slice(0, 60); if (!L().piezas.length && !L().arduino) return avisa('La placa está vacía.');
    if (!nombre) { $('#cirNombre').focus(); return; }
    const l = L().guardados, c = Object.assign({ nombre }, clon({ piezas: L().piezas, cables: L().cables, arduino: L().arduino || null })), i = l.findIndex(x => x.nombre === nombre);
    if (i >= 0) l[i] = c; else l.unshift(c);
    l.splice(100); persiste(); pintaGuardados(); $('#cirNombre').value = '';
  }
  $('#cirGuardar').addEventListener('click', guarda);
  $('#cirNombre').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); guarda(); } });
  $('#cirLista').addEventListener('click', e => {
    const a = e.target.closest('[data-abrir]'), q = e.target.closest('[data-borrar]');
    if (a) { const c = L().guardados[+a.dataset.abrir]; cambia(() => pon(clon(c))); dlg.close(); }
    if (q) { L().guardados.splice(+q.dataset.borrar, 1); persiste(); pintaGuardados(); }
  });

  // ───────── Componentes y teoría ─────────
  $('#lab-componentes').innerHTML = '<div class="tarjetas">' + DAT.componentes.map(c => '<article class="panel comp"><div class="simbolo">' + DAT.iconos[c[0]] + '</div><div class="panel-cuerpo"><h3>' + c[1] + '</h3><p class="polo">' + c[2] + '</p><p>' + c[3] + '</p><p class="prueba"><b>Con el tester:</b> ' + c[4] + '</p>' + (K.TIPOS[c[0]] || c[0] === 'microcontrolador' ? '<button type="button" class="enlace" data-poner="' + c[0] + '">Poner en la protoboard</button>' : '') + '</div></article>').join('') + '</div>';
  $('#lab-componentes').addEventListener('click', e => { const x = e.target.dataset.poner; if (x) { location.hash = '#laboratorio/protoboard'; setTimeout(() => (x === 'microcontrolador' ? ponArduino() : agrega(x)), 60); } });
  $('#lab-teoria').innerHTML = '<div class="tarjetas anchas">' + DAT.teoria.map(t => '<article class="panel"><div class="esquema">' + t[5] + '</div><div class="panel-cuerpo"><h2>' + t[0] + '</h2><p>' + t[1] + '</p><p class="nota" style="margin:12px 0">' + t[2] + '</p><div class="enlaces"><button type="button" class="enlace" data-ejemplo="' + t[3] + '">Verlo en la protoboard</button><a class="enlace" href="https://www.youtube.com/watch?v=' + t[4] + '" target="_blank" rel="noopener">Video (con internet)</a></div></div></article>').join('') + '</div>';
  $('#lab-teoria').addEventListener('click', e => { const x = e.target.dataset.ejemplo; if (x) { ejemplo(x); location.hash = '#laboratorio/protoboard'; } });

  // ───────── Quiz ─────────
  let quiz = null;
  function pintaQuiz() {
    if (!quiz) quiz = { i: 0, bien: 0, r: null, orden: DAT.quiz.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 10) };
    const caja = $('#lab-quiz'), n = quiz.orden.length;
    if (quiz.i >= n) {
      const mejor = quiz.bien > L().quiz; if (mejor) { L().quiz = quiz.bien; persiste(); }
      caja.innerHTML = '<section class="panel quiz"><div class="panel-cuerpo"><p class="etq">Resultado</p><p class="grande">' + quiz.bien + ' de ' + n + '</p><p style="margin:10px 0 16px">' + (quiz.bien === n ? 'Perfecto, sin fallas.' : quiz.bien >= 7 ? 'Muy bien. Repasa las que fallaste en Teoría.' : 'Dale una vuelta a Teoría y vuelve a intentar.') + ' Tu mejor marca: ' + L().quiz + '.</p><button type="button" class="btn principal" data-otra>Jugar otra vez</button></div></section>';
      return;
    }
    const q = DAT.quiz[quiz.orden[quiz.i]], r = quiz.r;
    caja.innerHTML = '<section class="panel quiz"><div class="panel-cab"><h2>Pregunta ' + (quiz.i + 1) + ' de ' + n + '</h2><span class="suave">' + quiz.bien + ' buenas</span></div><div class="panel-cuerpo"><h3>' + q[0] + '</h3><div class="resp">' +
      q[1].map((o, i) => '<button type="button" class="btn' + (r != null && i === q[2] ? ' bien' : r === i ? ' fallo' : '') + '" data-r="' + i + '"' + (r != null ? ' disabled' : '') + '>' + o + '</button>').join('') + '</div>' + (r != null ? '<p class="nota ' + (r === q[2] ? 'ok' : 'ojo') + '" role="status"><b>' + (r === q[2] ? 'Correcto.' : 'No era esa.') + '</b> ' + q[3] + '</p><button type="button" class="btn principal" data-sigue style="margin-top:14px">' + (quiz.i + 1 < n ? 'Siguiente' : 'Ver resultado') + '</button>' : '') + '</div></section>';
  }
  $('#lab-quiz').addEventListener('click', e => {
    const d = e.target.dataset;
    if ('r' in d && quiz.r == null) { quiz.r = +d.r; if (quiz.r === DAT.quiz[quiz.orden[quiz.i]][2]) quiz.bien++; pintaQuiz(); $('#lab-quiz [data-sigue]').focus(); }
    if ('sigue' in d) { quiz.i++; quiz.r = null; pintaQuiz(); }
    if ('otra' in d) { quiz = null; pintaQuiz(); }
  });

  // ───────── Entrada ─────────
  return function pinta(sub) {
    const v = ['protoboard', 'componentes', 'teoria', 'quiz'].includes(sub) ? sub : 'protoboard';
    document.querySelectorAll('.sub-vista').forEach(x => { x.hidden = x.id !== 'lab-' + v; });
    document.querySelectorAll('#labTabs a').forEach(a => { if (a.hash === '#laboratorio/' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (v === 'protoboard') refresca();
    if (v === 'quiz') pintaQuiz();
  };
};
