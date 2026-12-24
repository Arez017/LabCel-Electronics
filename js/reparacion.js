/* LabCel Electronics — pantalla de reparación de celulares (nueva en v5). Las reglas están en diagnostico.js. */
window.Reparacion = function (App) {
  'use strict';
  const G = window.Diagnostico, { $, esc, avisa, persiste } = App, V = () => App.datos().rep;
  const num = t => { const s = String(t == null ? '' : t).trim().replace(',', '.'); return s === '' ? NaN : Number(s); };
  const diodo = t => (/^(ol|0l|inf|1\.?)$/i.test(String(t || '').trim()) ? Infinity : num(t));
  const TITULO = { ok: 'ok', ojo: 'ojo', mal: 'mal' };
  const f = (k, label, uni, ayuda) => ({ k, label, uni, ayuda }), sel = (k, label, op) => ({ k, label, op });
  const FORMAS = {
    consumo: { t: 'Por consumo', titulo: 'Diagnóstico por consumo', intro: ['Batería afuera. Conecta la fuente al conector de batería: 4,0 V y límite de 2 A. Revisa dos veces cuál es + y cuál es −.', 'Mira cuánto marca antes de tocar nada. Después aprieta encendido y anota el máximo.'],
      campos: [f('antes', 'Consumo antes de apretar', 'mA'), f('pico', 'Máximo al apretar encendido', 'mA'), sel('forma', '¿Cómo se mueve?', [['normal', 'Sube y varía, como arrancando'], ['fijo', 'Sube y se queda clavado'], ['bucle', 'Sube, cae a cero y repite'], ['nada', 'No se mueve']])], calc: v => G.consumo({ antes: num(v.antes), pico: num(v.pico), forma: v.forma }) },
    carga: { t: 'No carga', titulo: 'Medidor USB', intro: ['Pon el medidor entre el cargador y el cable, con el celular conectado y prendido.'], campos: [f('cv', 'Voltaje', 'V'), f('ca', 'Corriente', 'A')], calc: v => G.carga({ v: num(v.cv), a: num(v.ca) }) },
    conector: { sub: 'carga', titulo: 'Conector en modo diodo', intro: ['Equipo sin batería. Tester en modo diodo, punta roja en GND y negra en cada pin. Si no marca nada, escribe OL.'], campos: [f('vbus', 'VBUS', 'V'), f('dp', 'D+', 'V'), f('dm', 'D−', 'V'), f('cc1', 'CC1', 'V'), f('cc2', 'CC2', 'V')], calc: v => G.conector({ vbus: diodo(v.vbus), dp: diodo(v.dp), dm: diodo(v.dm), cc1: diodo(v.cc1), cc2: diodo(v.cc2) }) },
    corto: { t: 'Buscar un corto', titulo: '¿Esta línea está en corto?', intro: ['Placa sin energía. Tester en ohmios: negra en GND y roja en un capacitor de la línea.', 'Si no sabes cuál es, míralo en el esquema del modelo.'], campos: [sel('linea', 'Línea', Object.entries(G.LINEAS).map(([k, l]) => [k, l[0]])), f('ohm', 'Marca', 'Ω')], calc: v => G.linea({ linea: v.linea, ohm: num(v.ohm) }) },
    bateria: { t: 'Batería', titulo: 'Estado de la batería', intro: ['Llena solo lo que puedas medir. La capacidad sale con un medidor USB haciendo una carga completa.'], campos: [sel('hinchada', '¿Está hinchada?', [['no', 'No'], ['si', 'Sí']]), f('bv', 'Voltaje en reposo', 'V'), f('disenio', 'Capacidad de fábrica', 'mAh'), f('medido', 'Capacidad medida', 'mAh'), f('mohm', 'Resistencia interna', 'mΩ')], calc: v => G.bateria({ v: num(v.bv), disenio: num(v.disenio), medido: num(v.medido), mohm: num(v.mohm), hinchada: v.hinchada === 'si' }) }
  };
  const TODOS = Object.values(FORMAS).flatMap(x => x.campos);
  App.limpiaRep = o => { const r = { equipo: '' }; o = o && typeof o === 'object' ? o : {}; TODOS.forEach(c => { r[c.k] = c.op ? (c.op.some(x => x[0] === o[c.k]) ? o[c.k] : c.op[0][0]) : typeof o[c.k] === 'string' ? o[c.k].slice(0, 12) : ''; }); if (typeof o.equipo === 'string') r.equipo = o.equipo.slice(0, 60); return r; };

  let pinSel = 'CC1';
  function usbc() {
    const color = s => (s === 'GND' ? '#39434c' : s === 'VBUS' ? '#c22f25' : s.startsWith('CC') ? '#3f8f16' : s[0] === 'D' ? '#0b78b8' : '#8a97a0');
    const fila = (l, y) => l.map((s, i) => '<g class="usb-pin" data-usb="' + s + '" tabindex="0" role="button" aria-label="' + s + '"><rect x="' + (34 + i * 46) + '" y="' + y + '" width="40" height="34" rx="5" fill="' + color(s) + '" stroke="' + (s === pinSel ? '#0d2230' : 'none') + '" stroke-width="3"/><text x="' + (54 + i * 46) + '" y="' + (y + 21) + '">' + s + '</text></g>').join('');
    return '<div class="usb-caja"><svg viewBox="0 0 620 128" class="usbc"><rect x="8" y="6" width="604" height="116" rx="56" fill="#cfd8de" stroke="#7d8c96" stroke-width="3"/><rect x="28" y="18" width="564" height="92" rx="14" fill="#eef4f7"/>' + fila(G.USBC.a, 24) + fila(G.USBC.b, 70) + '</svg></div><p class="nota" id="usbInfo"><b>' + pinSel + ':</b> ' + G.info(pinSel) + '</p>';
  }
  const campo = (c, v) => '<div class="campo"><label for="r-' + c.k + '">' + c.label + '</label>' + (c.op ? '<select id="r-' + c.k + '" data-r="' + c.k + '">' + c.op.map(o => '<option value="' + o[0] + '"' + (o[0] === v[c.k] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' : '<div class="con-unidad"><input id="r-' + c.k + '" data-r="' + c.k + '" inputmode="decimal" autocomplete="off" value="' + esc(v[c.k]) + '"><i>' + c.uni + '</i></div>') + '</div>';
  function resultado(k) {
    const r = FORMAS[k].calc(V());
    if (r.error) return '<p class="nota">' + esc(r.error) + '</p>';
    return '<div class="veredicto ' + TITULO[r.nivel] + '"><p class="grande">' + esc(r.titulo) + '</p></div>' + (r.filas.length ? '<dl class="filas">' + r.filas.map(x => '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>').join('') + '</dl>' : '') +
      '<div><h3>' + (r.nivel === 'ok' ? 'Lo que se ve' : 'Por dónde buscar') + '</h3><ul class="ayuda">' + r.causas.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div><div><h3>Qué hacer ahora</h3><ol class="ayuda">' + r.pasos.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div>' +
      '<div class="chips" style="margin-bottom:0"><button type="button" class="chip" data-copiar="' + k + '">Copiar diagnóstico</button>' + (r.nivel === 'ok' ? '' : '<button type="button" class="chip" data-cotizar="' + k + '">Cotizar reparación</button>') + '</div>';
  }
  const bloque = k => { const F = FORMAS[k], v = V(); return '<section class="panel" data-forma="' + k + '"><div class="panel-cab"><h2>' + F.titulo + '</h2></div><div class="herr"><div><ol class="ayuda" style="margin-bottom:16px">' + F.intro.map(x => '<li>' + x + '</li>').join('') + '</ol>' + F.campos.map(c => campo(c, v)).join('') + '</div><div class="herr-res" data-res="' + k + '" aria-live="polite">' + resultado(k) + '</div></div></section>'; };

  const caja = $('#repCaja');
  caja.addEventListener('input', e => { const k = e.target.dataset.r; if (!k) return; V()[k] = e.target.value.slice(0, 12); persiste(); const x = e.target.closest('[data-forma]').dataset.forma; caja.querySelector('[data-res="' + x + '"]').innerHTML = resultado(x); });
  const eligePin = s => { pinSel = s; $('#usbZona').innerHTML = usbc(); };
  caja.addEventListener('keydown', e => { const p = e.target.closest && e.target.closest('[data-usb]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const s = p.dataset.usb; eligePin(s); caja.querySelector('[data-usb="' + s + '"]').focus(); } });
  caja.addEventListener('click', e => {
    const p = e.target.closest('[data-usb]'), c = e.target.dataset.copiar, q = e.target.dataset.cotizar;
    if (p) eligePin(p.dataset.usb);
    if (c) { const F = FORMAS[c], r = F.calc(V()), v = V(); App.copiar([V().equipo && 'Equipo: ' + V().equipo, F.titulo, ...F.campos.filter(x => v[x.k]).map(x => '- ' + x.label + ': ' + (x.op ? x.op.find(o => o[0] === v[x.k])[1] : v[x.k] + ' ' + x.uni)), '', 'Resultado: ' + r.titulo, ...r.causas.map(x => '- ' + x), '', 'Siguiente paso:', ...r.pasos.map((x, i) => (i + 1) + '. ' + x)].join('\n').trim(), 'Diagnóstico copiado.'); }
    if (q) { const r = FORMAS[q].calc(V()); App.alPresupuesto([{ desc: ('Reparación' + (V().equipo ? ' ' + V().equipo : '') + ': ' + r.titulo.toLowerCase()).slice(0, 160), unidad: 'glb', cant: 1 }]); }
  });
  $('#repEquipo').addEventListener('input', e => { V().equipo = e.target.value.slice(0, 60); persiste(); });
  $('#btnRepNuevo').addEventListener('click', () => { App.datos().rep = App.limpiaRep(null); persiste(); pinta(actual); avisa('Listo para otro equipo.'); });

  let actual = 'consumo';
  function pinta(sub) {
    actual = FORMAS[sub] && FORMAS[sub].t ? sub : 'consumo';
    $('#repEquipo').value = V().equipo;
    document.querySelectorAll('#repTabs a').forEach(a => { if (a.hash === '#reparacion/' + actual) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    caja.innerHTML = bloque(actual) + (actual === 'carga' ? '<section class="panel"><div class="panel-cab"><h2>Conector USB-C, visto de frente</h2><span class="suave">Toca un pin</span></div><div class="panel-cuerpo" id="usbZona">' + usbc() + '</div></section>' + bloque('conector') : '') +
      (actual === 'corto' ? '<section class="panel"><div class="panel-cab"><h2>Reglas para no empeorarlo</h2></div><div class="panel-cuerpo"><ul class="ayuda"><li>Nunca inyectes más voltaje que el normal de esa línea: quemas el CPU o la memoria.</li><li>Inyecta siempre sin batería y con límite de corriente.</li><li>El isopropílico prende fácil: ventila y nada de llama ni aire caliente con la placa mojada.</li><li>CPU, GPU y memoria marcan pocos ohmios estando sanos. Compara antes de culparlos.</li><li>Si hay datos importantes, avisa al cliente antes de tocar la placa.</li></ul></div></section>' : '');
  }
  return pinta;
};
