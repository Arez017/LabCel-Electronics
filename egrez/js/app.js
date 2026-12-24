/* Egrez — pantalla, guardado y cotizaciones. Todo queda en este navegador. */
(function () {
  'use strict';
  const C = window.Calc;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const fijo = (n, d) => { const [e, f] = Math.abs(C.redondea(n, d)).toFixed(d).split('.'); return (n < 0 ? '-' : '') + e.replace(/\B(?=(\d{3})+$)/g, '.') + (f ? ',' + f : ''); };
  const corto = n => String(C.redondea(n, 2)).replace('.', ',');
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ───────── Datos guardados ─────────
  const LLAVE = 'electrotaller.v1';
  // CAMBIO v2: la llave no cambia para no perder lo guardado en la v1
  // CAMBIO v8: la app siempre es APP. Los ajustes son del negocio de cada quien y solo salen en lo que recibe el cliente.
  const APP = { nombre: 'Egrez', lema: 'Entiende la corriente' }, AJUSTES = { nombre: '', lema: '', tel: '', logo: '', tc: 6.96 };
  const txt = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').slice(0, n);
  const pos = (v, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max || 1e9, Math.max(0, n)) : 0; };
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const limpiaPrecios = o => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => k !== '__proto__' && Number.isFinite(v) && v >= 0).slice(0, 3000));
  const limpiaItems = l => (Array.isArray(l) ? l : []).slice(0, 300).map(x => ({ desc: txt(obj(x).desc, 160), unidad: txt(obj(x).unidad, 12), cant: pos(obj(x).cant), precio: pos(obj(x).precio) }));
  // CAMBIO v5: datos de la proforma. Las condiciones nuevas copian las últimas que usaste.
  const ESTADOS = { pendiente: 'Pendiente', aceptada: 'Aceptada', pagada: 'Pagada', rechazada: 'Rechazada' };
  const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const condiciones = o => { o = obj(o); return { validez: Math.round(Math.min(365, pos(o.validez ?? 15))) || 15, adel: Math.min(100, pos(o.adel)), garantia: txt(o.garantia, 80) }; };
  const nuevoDoc = tipo => Object.assign({ id: null, tipo, nombre: '', cliente: '', notas: '', moneda: 'Bs', ve: C.normalizaVE(C.VE_INICIAL), precios: {}, items: [], fecha: null, num: 0, tel: '', nit: '', desc: 0, recibido: 0, estado: 'pendiente', firma: null, tc: 0 }, condiciones(D && D.ult));
  const limpiaFirma = f => { f = obj(f); const d = new Date(f.fecha); return typeof f.img === 'string' && f.img.length < 300000 && IMG.test(f.img) && f.fecha && !Number.isNaN(+d) ? { img: f.img, nombre: txt(f.nombre, 80), fecha: d.toISOString(), huella: txt(f.huella, 20) } : null; };
  function limpiaDoc(d) { // sirve para lo guardado y para respaldos de otra PC
    d = obj(d);
    const f = new Date(d.fecha);
    return Object.assign({
      num: Math.round(pos(d.num, 1e6)), tel: txt(d.tel, 30), nit: txt(d.nit, 30), desc: Math.min(100, pos(d.desc)), recibido: pos(d.recibido), estado: Object.hasOwn(ESTADOS, d.estado) ? d.estado : 'pendiente', firma: limpiaFirma(d.firma), tc: pos(d.tc, 1000), // CAMBIO v5
      id: txt(d.id, 40) || null, tipo: d.tipo === 'pre' ? 'pre' : 've', nombre: txt(d.nombre, 80), cliente: txt(d.cliente, 80), notas: txt(d.notas, 600),
      moneda: d.moneda === 'USD' ? 'USD' : 'Bs', ve: C.normalizaVE(obj(d.ve)), precios: limpiaPrecios(d.precios), items: limpiaItems(d.items),
      fecha: Number.isNaN(+f) || !d.fecha ? null : f.toISOString()
    }, condiciones(d));
  }
  function limpiaAjustes(a) {
    a = Object.assign({}, obj(a));
    if (['ElectroTaller', 'LabCel Electronics'].includes(a.nombre)) { a.nombre = ''; if (['Electricidad y electrónica', 'Lo complicado también tiene solución'].includes(a.lema)) a.lema = ''; } // CAMBIO v8: eran nombres de la app, no de un negocio
    return {
      nombre: txt(a.nombre, 60), lema: txt(a.lema, 90), tel: txt(a.tel, 120),
      logo: IMG.test(a.logo) ? a.logo : '', tc: pos(a.tc, 1000) >= 1 ? pos(a.tc, 1000) : AJUSTES.tc
    };
  }
  // CAMBIO v2: también se recuerdan las listas y lo último que escribiste en cada herramienta
  const limpiaListas = o => Object.fromEntries(Object.entries(window.Listas).map(([k, L]) => [k, Array.isArray(obj(o)[k])
    ? obj(o)[k].slice(0, 200).map(x => Object.fromEntries(L.cols.map(([c], i) => [c, i ? pos(obj(x)[c]) : txt(obj(x)[c], 60)]))) : structuredClone(L.inicio)]));
  const limpiaValores = o => Object.fromEntries(HERR().map(h => { const v = obj(obj(o)[h.id]); return [h.id, Object.fromEntries(h.campos.map(c => [c.k, typeof v[c.k] === 'string' && (!c.opciones || c.opciones.some(x => x[0] === v[c.k])) ? v[c.k].slice(0, 80) : c.def]))]; }));
  function HERR() { return window.Electricidad.concat(window.Herramientas); }
  // CAMBIO v3: circuito en la placa, circuitos guardados y mejor puntaje del quiz
  function limpiaLab(o) {
    const vacio = o == null; o = obj(o);
    const placa = window.Circuito.limpiaCircuito(vacio ? window.Circuito.EJEMPLOS[0][2]() : o);
    return Object.assign(placa, { quiz: Math.round(pos(o.quiz, 10)), guardados: (Array.isArray(o.guardados) ? o.guardados : []).slice(0, 100).map(c => Object.assign({ nombre: txt(obj(c).nombre, 60) || 'Sin nombre' }, window.Circuito.limpiaCircuito(c))) });
  }
  function limpiaTodo(t) {
    t = obj(t);
    return {
      proyectos: (Array.isArray(t.proyectos) ? t.proyectos : []).map(limpiaDoc).filter(p => p.id), precios: limpiaPrecios(t.precios), ajustes: limpiaAjustes(t.ajustes),
      listas: limpiaListas(t.listas), valores: limpiaValores(t.valores), lab: limpiaLab(t.lab), // CAMBIO v3
      // CAMBIO v5
      folio: Math.round(pos(t.folio, 1e6)), ult: condiciones(t.ult), rep: App.limpiaRep(t.rep), fis: App.limpiaFis(t.fis), logica: window.LogicaLimpia(t.logica), plano: window.Plano.limpia(t.plano),
      planos: (Array.isArray(t.planos) ? t.planos : []).slice(0, 100).map(window.Plano.limpia).filter(p => p.nombre),
      clientes: (Array.isArray(t.clientes) ? t.clientes : []).slice(0, 2000).map(c => ({ nombre: txt(obj(c).nombre, 80).trim(), tel: txt(obj(c).tel, 30), nit: txt(obj(c).nit, 30) })).filter(c => c.nombre),
      ve: Object.assign(limpiaDoc(obj(t.ve)), { tipo: 've' }), pre: Object.assign(limpiaDoc(obj(t.pre)), { tipo: 'pre' })
    };
  }
  let D, guardadoOk = true;
  // CAMBIO v5: lo que comparten las pantallas que viven en su propio archivo
  const App = { $, esc, avisa: t => avisa(t), persiste: () => persiste(), datos: () => D, alPresupuesto: l => alPresupuesto(l), copiar: (t, m) => copiar(t, m), cabeza: t => cabeza(t) };
  const pintaRep = window.Reparacion(App), pintaFis = window.FisicaPantalla(App); // CAMBIO v7: física
  try { D = limpiaTodo(JSON.parse(localStorage.getItem(LLAVE))); } catch (e) { D = limpiaTodo(null); }
  { // Lo guardado antes de la v5 recibe su número, en orden de fecha
    const sin = D.proyectos.filter(p => !p.num).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    D.folio = Math.max(D.folio, ...D.proyectos.map(p => p.num)); sin.forEach(p => { p.num = ++D.folio; });
    for (const k of ['ve', 'pre']) { const p = D.proyectos.find(x => x.id && x.id === D[k].id); if (p && !D[k].num) D[k].num = p.num; }
    D.proyectos.forEach(p => anotaCliente(p));
  }
  function persiste() {
    try { localStorage.setItem(LLAVE, JSON.stringify(D)); guardadoOk = true; }
    catch (e) { if (guardadoOk) avisa('El navegador no deja guardar aquí. Baja un respaldo para no perder tus datos.'); guardadoOk = false; }
    return guardadoOk;
  }

  let relojAviso;
  function avisa(t) { const a = $('#aviso'); if (a.showPopover) { if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } /* CAMBIO v5: se ve también encima de las ventanas */ a.textContent = t; a.classList.add('ver'); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ver'), 3600); }

  // ───────── Dinero ─────────
  // CAMBIO v5: `m` lleva la moneda y el tipo de cambio con que se guardó la proforma, para que un dólar nuevo no cambie lo ya cotizado
  const mon = d => ({ k: d.moneda, tc: d.tc || D.ajustes.tc });
  const simbolo = m => (m.k === 'USD' ? '$us' : 'Bs.');
  const aMoneda = (bs, m) => (m.k === 'USD' ? bs / m.tc : bs);
  const aBs = (v, m) => (m.k === 'USD' ? v * m.tc : v);
  const plata = (bs, m) => simbolo(m) + ' ' + fijo(aMoneda(bs, m), 2);
  const subtotal = x => C.redondea((Number(x.cant) || 0) * (Number(x.precio) || 0), 2);

  // ───────── Cotización (sirve para cargador y presupuesto) ─────────
  const autosDe = doc => (doc.tipo === 've' ? C.materialesVE(C.dimensionarVE(doc.ve), k => doc.precios[k] ?? D.precios[k] ?? C.precioBase(k)) : []);
  function totales(doc, autos) { const a = C.suma(autos || autosDe(doc)), e = C.suma(doc.items); const c = window.Proforma.cuentas(a + e, doc); return Object.assign(c, { a, e, t: c.total }); }

  function filaHTML(x, i, m, auto) {
    const p = C.redondea(aMoneda(x.precio, m), 2), quien = auto ? 'data-auto="' + esc(x.clave) + '"' : 'data-item="' + i + '"';
    return '<tr ' + quien + '>' + (auto
      ? '<td>' + esc(x.desc) + '</td><td class="c-uni">' + x.unidad + '</td><td class="der c-cant">' + x.cant + '</td>'
      : '<td><input class="in-desc" data-c="desc" aria-label="Descripción" maxlength="160" value="' + esc(x.desc) + '" placeholder="Descripción"></td>' +
        '<td class="c-uni"><input class="in-uni" data-c="unidad" aria-label="Unidad" maxlength="12" value="' + esc(x.unidad) + '"></td>' +
        '<td class="der c-cant"><input class="in-cant" data-c="cant" type="number" inputmode="decimal" min="0" step="any" aria-label="Cantidad" value="' + x.cant + '"></td>') +
      '<td class="der c-pre"><input class="in-num' + (p === 0 ? ' cero' : '') + '" data-c="precio" type="number" inputmode="decimal" min="0" step="any" aria-label="Precio unitario" value="' + p + '"></td>' +
      '<td class="der c-sub">' + fijo(aMoneda(subtotal(x), m), 2) + '</td>' +
      '<td class="c-x">' + (auto ? '' : '<button type="button" class="quitar" data-quitar="' + i + '" aria-label="Quitar ' + esc(x.desc || 'ítem') + '">×</button>') + '</td></tr>';
  }
  function totalesHTML(doc, autos, impreso) {
    const t = totales(doc, autos), m = mon(doc), fila = (a, b, c) => '<div' + (c || '') + '><span>' + a + '</span><span>' + (b < 0 ? '− ' : '') + plata(Math.abs(b), m) + '</span></div>', ve = doc.tipo === 've', pct = n => String(n).replace('.', ',') + ' %';
    return (ve && doc.items.length ? fila('Materiales', t.a) + fila('Mano de obra y otros', t.e) : '') + (t.descuento ? fila('Subtotal', t.bruto) + fila('Descuento ' + pct(doc.desc), -t.descuento) : '') +
      fila(ve && !doc.items.length ? 'Total materiales' : 'Total', t.t, ' class="gran"') + (impreso && doc.adel && !t.recibido ? fila('Adelanto para empezar (' + pct(doc.adel) + ')', t.adelanto) + fila('Saldo al entregar', t.t - t.adelanto) : '') + (t.recibido ? fila('A cuenta', t.recibido) + fila('Saldo', t.saldo) : '');
  }
  function tablaHTML(doc, autos) {
    const m = mon(doc);
    return '<div class="tabla-caja"><table><thead><tr><th>Descripción</th><th>Unidad</th><th class="der">Cantidad</th><th class="der">Precio unit. (' + simbolo(m) + ')</th><th class="der">Subtotal (' + simbolo(m) + ')</th><th></th></tr></thead><tbody>' +
      autos.map((x, i) => filaHTML(x, i, m, true)).join('') + doc.items.map((x, i) => filaHTML(x, i, m, false)).join('') +
      '</tbody></table></div><div class="totales">' + totalesHTML(doc, autos) + '</div>';
  }
  const monedaHTML = m => '<label>Moneda <select data-moneda><option value="Bs"' + (m === 'Bs' ? ' selected' : '') + '>Bolivianos</option><option value="USD"' + (m === 'USD' ? ' selected' : '') + '>Dólares</option></select></label>';

  /** Conecta una caja con tabla: editar, quitar, agregar, cambiar moneda. */
  function conectaTabla(caja, doc, pinta) {
    // Al entrar a un número se marca todo: escribir reemplaza el 0 en vez de pegarse a él.
    caja.addEventListener('focusin', e => { if (e.target.type === 'number') e.target.select(); });
    caja.addEventListener('input', e => {
      const campo = e.target.dataset.c, tr = e.target.closest('tr'), d = doc();
      if (!campo || !tr) return;
      let sub;
      if (tr.dataset.auto) {
        const k = tr.dataset.auto, v = C.redondea(aBs(pos(e.target.value), mon(d)), 4);
        d.precios[k] = v; D.precios[k] = v;
        const autos = autosDe(d);
        // Fase y tierra pueden usar el mismo cable: se actualizan las dos filas.
        caja.querySelectorAll('tr[data-auto]').forEach((f, i) => { f.querySelector('.c-sub').textContent = fijo(aMoneda(subtotal(autos[i]), mon(d)), 2); if (f !== tr && f.dataset.auto === k) f.querySelector('input').value = e.target.value; });
      } else {
        const x = d.items[+tr.dataset.item];
        if (campo === 'precio') x.precio = C.redondea(aBs(pos(e.target.value), mon(d)), 4);
        else if (campo === 'cant') x.cant = pos(e.target.value);
        else x[campo] = e.target.value;
        if (campo === 'precio' && x.desc.trim()) D.precios['libre|' + x.desc.trim().toLowerCase()] = x.precio;
        sub = subtotal(x);
        tr.querySelector('.c-sub').textContent = fijo(aMoneda(sub, mon(d)), 2);
      }
      if (campo === 'precio') e.target.classList.toggle('cero', !pos(e.target.value));
      caja.querySelector('.totales').innerHTML = totalesHTML(d);
      persiste();
    });
    caja.addEventListener('change', e => { if ('moneda' in e.target.dataset) { doc().moneda = e.target.value; persiste(); pinta(); } });
    caja.addEventListener('click', e => {
      const q = e.target.closest('[data-quitar]'), a = e.target.closest('[data-agregar]'), d = doc();
      if (q) { d.items.splice(+q.dataset.quitar, 1); persiste(); pinta(); }
      if (a) {
        const desc = a.dataset.agregar;
        d.items.push({ desc, unidad: a.dataset.unidad || 'pza', cant: 1, precio: D.precios['libre|' + desc.toLowerCase()] ?? 0 });
        persiste(); pinta();
        const f = caja.querySelectorAll('tr[data-item]'), u = f[f.length - 1];
        u.querySelector(desc ? '[data-c=precio]' : '[data-c=desc]').focus();
      }
    });
  }

  // ───────── Cargador VE ─────────
  const form = $('#veForm'), AMPS = [16, 32, 40, 50, 63];
  $('#veAmps').innerHTML = AMPS.map(a => '<button type="button" class="chip" data-amp="' + a + '">' + a + ' A</button>').join('');

  function llenaForm() {
    const v = D.ve.ve;
    for (const k of ['corriente', 'tension', 'distancia', 'material', 'caidaMax', 'fp', 'tempAmb', 'tempCable']) form.elements[k].value = v[k];
    form.elements.tipo.value = v.tipo; form.elements.holgura.checked = v.holgura; $('#distanciaR').value = v.distancia;
  }
  function leeForm() {
    const o = {};
    for (const k of ['tipo', 'corriente', 'tension', 'distancia', 'material', 'caidaMax', 'fp', 'tempAmb', 'tempCable']) o[k] = form.elements[k].value;
    o.holgura = form.elements.holgura.checked;
    D.ve.ve = C.normalizaVE(o);
  }

  /** Corte del tubo a escala, con los cables adentro. */
  function dibujaTubo(r) {
    const n = r.hilos, R = r.tubo.d / 2, rf = Math.sqrt(r.cable.area / Math.PI), rt = Math.sqrt(r.pe.area / Math.PI);
    const aro = rf / Math.sin(Math.PI / n), baja = Math.max(0, R - aro - rf) * 0.85, esc1 = 66 / R;
    const color = { mono: ['#8a4a1f', '#2f6fd0'], bi: ['#8a4a1f', '#22272c'], tri: ['#8a4a1f', '#22272c', '#8b9299', '#2f6fd0'] }[r.p.tipo];
    const metal = r.p.material === 'cu' ? '#d98a4a' : '#d5dade';
    let s = '<svg viewBox="0 0 150 150" role="img" aria-label="Corte del tubo con ' + n + ' cables"><defs><pattern id="pe" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#17823b"/><rect width="3" height="7" fill="#f2c500"/></pattern></defs><circle cx="75" cy="75" r="70" fill="#fff" stroke="#9aa5af" stroke-width="8"/>';
    for (let i = 0; i < n; i++) {
      const tierra = i === n - 1, a = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n, rr = (tierra ? rt : rf) * esc1;
      const x = 75 + aro * esc1 * Math.cos(a), y = 75 + (aro * Math.sin(a) + baja) * esc1;
      const cob = Math.sqrt((tierra ? r.pe : r.cable).mm2 / Math.PI) * esc1;
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + (tierra ? 'url(#pe)' : color[i]) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + cob.toFixed(1) + '" fill="' + metal + '"/>';
    }
    return s + '</svg>';
  }

  const mm = c => String(c.com).replace('.', ',') + ' mm²';
  function cotizaVE(autos) {
    return '<section class="panel" id="veCot"><div class="panel-cab"><h2>Cotización de materiales</h2><span class="suave">No incluye el cargador</span></div>' + tablaHTML(D.ve, autos) +
      '<div class="pie-tabla"><div class="chips" style="margin:0"><button type="button" class="chip" data-agregar="Mano de obra: instalación y pruebas" data-unidad="glb">+ Mano de obra</button><button type="button" class="chip" data-agregar="Jabalina de cobre + conector + tierra" data-unidad="pza">+ Jabalina</button><button type="button" class="chip" data-agregar="">+ Otro ítem</button></div>' + monedaHTML(D.ve.moneda) + '</div></section>';
  }
  function pintaVE() {
    const r = C.dimensionarVE(D.ve.ve), v = r.p;
    $('#veKw').textContent = '≈ ' + fijo(r.kW, 1) + ' kW';
    $('#veEstado').textContent = D.ve.id ? 'Editando: ' + D.ve.nombre : 'Cable, protecciones y cotización';
    document.querySelectorAll('[data-amp]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.amp === v.corriente)));
    if (!r.ok) { $('#veRes').innerHTML = '<div class="nota mal"><b>No sale con estos datos.</b> ' + esc(r.error) + '</div>'; return; }
    const pct = Math.min(100, r.dvPct / v.caidaMax * 100);
    $('#veRes').innerHTML =
      '<section class="panel"><div class="panel-cab"><h2>Cable y caída de tensión</h2></div><div class="panel-cuerpo"><div class="cable-res"><div>' +
      '<p class="etq">Cable que necesitas</p><p class="calibre">' + r.cable.awg + ' AWG <small>o ' + mm(r.cable) + '</small></p>' +
      '<dl class="datos"><div><dt>Tierra (PE)</dt><dd>' + r.pe.awg + ' AWG o ' + mm(r.pe) + '</dd></div><div><dt>Conductores</dt><dd>' + r.hilos + ' (' + r.alim.detalle + ')</dd></div>' +
      '<div><dt>Corriente de diseño (125 %)</dt><dd>' + fijo(r.disenio, 1) + ' A</dd></div><div><dt>El cable soporta</dt><dd>' + fijo(r.soporta, 0) + ' A</dd></div></dl></div>' +
      '<div class="tubo">' + dibujaTubo(r) + 'Tubo de <b>' + r.tubo.t + '</b>, lleno al ' + fijo(r.tubo.llenado, 0) + ' % <br>(máximo 40 %)</div></div>' +
      '<div class="caida"><div class="caida-cab"><span>Caída de tensión</span><span><b>' + fijo(r.dvPct, 2) + ' %</b> (' + fijo(r.dv, 2) + ' V) de ' + v.caidaMax + ' % permitido</span></div>' +
      '<div class="medidor' + (pct > 75 ? ' alto' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
      (r.escalado ? '<p class="nota ojo">Por corriente bastaba ' + r.minimo.awg + ' AWG, pero la distancia hacía caer ' + fijo(r.dvPctMinimo, 2) + ' %. Subí el calibre a ' + r.cable.awg + ' AWG.</p>' : '<p class="nota">Cumple con el calibre mínimo por corriente.</p>') + '</div></div></section>' +
      '<section class="panel"><div class="panel-cab"><h2>Protecciones</h2><span class="suave">Tablero solo para el cargador</span></div><div class="linea">' +
      '<article><h3>Termomagnético</h3><strong>' + r.alim.polos + 'P × ' + r.breaker + ' A</strong><p>Curva C, corte de 6 kA o 10 kA.</p><p>Corta si hay sobrecarga o cortocircuito.</p></article>' +
      '<article><h3>Diferencial</h3><strong>' + r.alim.polos + 'P × ' + r.diferencial + ' A</strong><p>30 mA, Tipo B (o Tipo A si el cargador ya detecta 6 mA DC).</p><p>Protege a las personas de una descarga.</p></article>' +
      '<article><h3>Supresor (DPS)</h3><strong>' + r.alim.dps + '</strong><p>Tipo 2, 20 kA / 40 kA, 275 V.</p><p>Protege al vehículo de picos y rayos.</p></article></div>' +
      '<div class="pie-tabla"><span>En La Paz y El Alto (más de 2.000 m), pide al fabricante la corrección por altitud de las protecciones.</span></div></section>' + cotizaVE(autosDe(D.ve));
  }
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    if (e.target.id === 'distanciaR') form.elements.distancia.value = e.target.value;
    if (e.target.name === 'tipo') form.elements.tension.value = C.ALIMENTACION[e.target.value].v;
    leeForm();
    if (e.target.name === 'distancia') $('#distanciaR').value = D.ve.ve.distancia;
    persiste(); pintaVE();
  });
  form.addEventListener('change', e => { if (e.target.type === 'number') llenaForm(); }); // muestra el valor ya corregido
  $('#veAmps').addEventListener('click', e => { const a = e.target.dataset.amp; if (a) { form.elements.corriente.value = a; leeForm(); persiste(); pintaVE(); } });
  $('#veReiniciar').addEventListener('click', () => { D.ve = nuevoDoc('ve'); persiste(); llenaForm(); pintaVE(); avisa('Calculadora reiniciada. Tus precios se mantienen.'); });
  conectaTabla($('#veRes'), () => D.ve, pintaVE);

  // CAMBIO v3: lo usan Electricidad y Laboratorio
  function alPresupuesto(l) {
    l.forEach(x => D.pre.items.push({ desc: x.desc, unidad: x.unidad, cant: x.cant, precio: D.precios['libre|' + x.desc.toLowerCase()] ?? D.precios[x.clave] ?? C.precioBase(x.clave) }));
    persiste(); avisa('Listo: ' + l.length + ' ítems agregados en Presupuesto.');
  }

  // ───────── Presupuesto libre ─────────
  const RAPIDOS = ['Arduino Uno', 'Arduino Mega', 'ESP32', 'Módulo HC-05', 'Módulo relé', 'Sensor ultrasónico HC-SR04', 'LED', 'Resistencia 1/4 W', 'Protoboard', 'Cables Dupont', 'Fuente 5 V', 'Fuente 12 V'];
  function pintaPre() {
    $('#preEstado').textContent = D.pre.id ? 'Editando: ' + D.pre.nombre : 'Para maquetas, circuitos, reparaciones e instalaciones';
    $('#preRes').innerHTML = '<section class="panel"><div class="agregar"><h2>Agregar</h2><div class="chips">' +
      RAPIDOS.map(x => '<button type="button" class="chip" data-agregar="' + esc(x) + '">' + esc(x) + '</button>').join('') +
      '<button type="button" class="chip" data-agregar="Mano de obra" data-unidad="glb">Mano de obra</button><button type="button" class="chip" data-agregar="">+ Otro ítem</button></div></div>' +
      (D.pre.items.length ? tablaHTML(D.pre, []) : '<div class="panel-cuerpo"><div class="vacio"><h3>Todavía no hay ítems</h3><p>Toca un componente. Escribes su precio una vez y queda recordado.</p></div></div>') +
      '<div class="pie-tabla"><span class="suave">Los precios los pones tú.</span>' + monedaHTML(D.pre.moneda) + '</div></section>';
  }
  conectaTabla($('#preRes'), () => D.pre, pintaPre);

  // ───────── Electricidad y electrónica (CAMBIO v2: una sola pantalla para las dos cajas de herramientas) ─────────
  const CAJAS = {
    electricidad: { lista: window.Electricidad, titulo: 'Electricidad', uso: 'Para casas, locales y motores. Son cálculos de apoyo: verifica en sitio antes de instalar.' },
    electronica: { lista: window.Herramientas, titulo: 'Electrónica', uso: 'Escribe los valores como en el laboratorio: 4k7, 220, 100nF, 20mA.' }
  };
  const ultima = {};
  let actual = null, materiales = [];
  function pintaHerr(caja, idH) {
    const K = CAJAS[caja], h = actual = K.lista.find(x => x.id === (idH || ultima[caja])) || K.lista[0], v = D.valores[h.id];
    ultima[caja] = h.id;
    $('#herrTitulo').textContent = K.titulo; $('#herrUso').textContent = K.uso;
    $('#herrLista').innerHTML = K.lista.map(x => '<a href="#' + caja + '/' + x.id + '"' + (x === h ? ' aria-current="page"' : '') + '>' + x.titulo + '</a>').join('');
    const centra = () => { const l = $('#herrLista'), a = l.querySelector('[aria-current]'); l.scrollLeft = a.offsetLeft - l.offsetLeft - 12; };
    if (h.monta) { // CAMBIO v5: herramientas con pantalla propia
      $('#herrPanel').innerHTML = '<section class="panel"><div class="panel-cab"><h2>' + h.titulo + '</h2><span class="suave">' + h.uso + '</span></div><div class="panel-cuerpo libre"></div></section>';
      centra(); return h.monta($('#herrPanel .libre'), App);
    }
    const L = window.Listas[h.lista];
    $('#herrPanel').innerHTML = '<section class="panel"><div class="panel-cab"><h2>' + h.titulo + '</h2><span class="suave">' + h.uso + '</span></div><div class="herr"><div>' +
      (L ? '<div class="consumos" id="consumos"></div><div class="chips" style="margin:0 0 16px">' + L.rapidos.map((x, i) => '<button type="button" class="chip" data-consumo="' + i + '">+ ' + x[0] + '</button>').join('') + '<button type="button" class="chip" data-consumo="-1">+ Otro</button></div>' : '') +
      h.campos.map(c => '<div class="campo" data-campo="' + c.k + '"><label for="h-' + c.k + '">' + c.label + '</label>' + (c.opciones
        ? '<select id="h-' + c.k + '" data-k="' + c.k + '">' + c.opciones.map(o => '<option value="' + o[0] + '"' + (o[0] === v[c.k] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>'
        : '<input id="h-' + c.k + '" data-k="' + c.k + '" value="' + esc(v[c.k]) + '" autocomplete="off" spellcheck="false">') + '</div>').join('') +
      '</div><div class="herr-res" id="herrRes" aria-live="polite"></div></div></section>';
    centra(); // en el celular, deja a la vista la elegida
    if (L) pintaLista();
    calculaHerr();
  }
  function pintaLista() {
    const cols = window.Listas[actual.lista].cols, molde = 'style="grid-template-columns:minmax(0,1fr) ' + (cols.length > 3 ? '54px ' : '62px ').repeat(cols.length - 1) + '32px"';
    $('#consumos').innerHTML = '<div class="consumo cab" ' + molde + '>' + cols.map(c => '<span>' + c[1] + '</span>').join('') + '<span></span></div>' + D.listas[actual.lista].map((x, i) =>
      '<div class="consumo" data-i="' + i + '" ' + molde + '>' + cols.map(([k, t], n) => '<input data-f="' + k + '" aria-label="' + t + '"' + (n ? ' type="number" min="0" step="any" inputmode="decimal"' : ' maxlength="60"') + ' value="' + esc(x[k]) + '">').join('') +
      '<button type="button" class="quitar" data-q="' + i + '" aria-label="Quitar ' + esc(x.n) + '">×</button></div>').join('');
  }
  function calculaHerr() {
    const h = actual, v = D.valores[h.id];
    h.campos.forEach(c => { if (c.si) $('[data-campo="' + c.k + '"]').hidden = !c.si(v); });
    const r = h.calc(Object.assign({ lista: D.listas[h.lista] }, v));
    materiales = r.materiales || [];
    $('#herrRes').innerHTML = r.error ? '<p class="nota ojo">' + esc(r.error) + '</p>'
      : '<div><p class="etq">' + esc(r.etq) + '</p><p class="grande">' + esc(r.grande) + '</p></div>' + (r.svg || '') +
        '<dl class="filas">' + r.filas.filter(Boolean).map(f => '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('') + '</dl>' +
        (r.nota ? '<p class="nota ' + (r.notaTipo == null ? 'ojo' : r.notaTipo) + '">' + esc(r.nota) + '</p>' : '') +
        (materiales.length ? '<button type="button" class="btn principal" id="aPresupuesto">Pasar materiales al presupuesto</button>' : '');
  }
  $('#herrPanel').addEventListener('input', e => {
    if (actual.monta) return;
    const k = e.target.dataset.k, f = e.target.dataset.f;
    if (k) {
      const v = D.valores[actual.id], c = actual.campos.find(x => x.k === k);
      v[k] = e.target.value;
      if (c.cambia) { // por ejemplo: elegir «Ducha» llena los vatios
        const n = c.cambia(v[k]) || {};
        for (const q in n) { v[q] = n[q]; $('#h-' + q).value = n[q]; }
      }
    } else if (f) D.listas[actual.lista][+e.target.closest('[data-i]').dataset.i][f] = f === 'n' ? e.target.value : pos(e.target.value);
    persiste(); calculaHerr();
  });
  $('#herrPanel').addEventListener('click', e => {
    if (actual.monta) return;
    const a = e.target.closest('[data-consumo]'), q = e.target.closest('[data-q]');
    if (e.target.id === 'aPresupuesto') {
      return alPresupuesto(materiales);
    }
    if (!a && !q) return;
    const L = window.Listas[actual.lista], l = D.listas[actual.lista];
    if (a) {
      const x = L.rapidos[+a.dataset.consumo], ya = x && l.find(c => c.n === x[0]);
      if (ya) ya.cant++; else l.push(Object.fromEntries(L.cols.map(([k], i) => [k, i === 0 ? (x ? x[0] : '') : i === 1 ? 1 : x ? x[i - 1] : 0])));
    } else l.splice(+q.dataset.q, 1);
    persiste(); pintaLista(); calculaHerr();
    if (a && a.dataset.consumo === '-1') { const n = document.querySelectorAll('#consumos [data-f=n]'); n[n.length - 1].focus(); }
  });
  // CAMBIO v2: la ruedita del mouse sobre un número marcado no debe cambiarlo
  document.addEventListener('wheel', e => { if (e.target.type === 'number' && e.target === document.activeElement) e.target.blur(); }, { passive: true });

  // ───────── Guardar, copiar, imprimir ─────────
  let vista = 'cargador';
  const docActual = () => (vista === 'presupuesto' ? D.pre : D.ve);
  const listo = d => { if (d.tipo === 've' ? C.dimensionarVE(d.ve).ok : d.items.length) return true; avisa(d.tipo === 've' ? 'Primero corrige los datos del circuito.' : 'Primero agrega al menos un ítem.'); return false; };
  const fecha = f => new Date(f || Date.now()).toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' });

  function resumen(d) {
    const m = mon(d), autos = autosDe(d), T = totales(d, autos), l = [...(D.ajustes.nombre ? ['*' + D.ajustes.nombre + '*'] : []), (d.num ? 'Proforma ' + window.Proforma.folio(d.num) + ': ' : '') + (d.nombre || (d.tipo === 've' ? 'Instalación de cargador para vehículo eléctrico' : 'Presupuesto'))];
    if (d.cliente) l.push('Cliente: ' + d.cliente);
    l.push('');
    if (d.tipo === 've') {
      const r = C.dimensionarVE(d.ve);
      l.push('Cargador: ' + r.alim.nombre + ' ' + corto(r.p.tension) + ' V, ' + corto(r.p.corriente) + ' A (' + fijo(r.kW, 1) + ' kW)', 'Distancia: ' + corto(r.p.distancia) + ' m',
        'Cable: ' + r.mat.nombre + ' ' + r.cable.awg + ' AWG (' + mm(r.cable) + '), tierra ' + r.pe.awg + ' AWG', 'Caída de tensión: ' + fijo(r.dvPct, 2) + ' %',
        'Protecciones: termomagnético ' + r.alim.polos + 'P ' + r.breaker + ' A, diferencial ' + r.alim.polos + 'P ' + r.diferencial + ' A 30 mA, DPS ' + r.alim.dps, '');
    }
    autos.concat(d.items).forEach(x => l.push('• ' + (x.desc || 'Ítem') + ': ' + corto(x.cant) + ' ' + x.unidad + ' = ' + plata(subtotal(x), m)));
    l.push('');
    if (T.descuento) l.push('Subtotal: ' + plata(T.bruto, m), 'Descuento: ' + plata(T.descuento, m));
    l.push('*Total: ' + plata(T.t, m) + '*');
    if (T.recibido) l.push('A cuenta: ' + plata(T.recibido, m), 'Saldo: ' + plata(T.saldo, m)); else if (d.adel) l.push('Adelanto para empezar: ' + plata(T.adelanto, m));
    if (d.garantia) l.push('Garantía: ' + d.garantia);
    if (d.num) l.push('Válida hasta: ' + fecha(window.Proforma.vence(d.fecha, d.validez)));
    if (d.tipo === 've') l.push('No incluye el equipo cargador.');
    if (d.notas) l.push('', d.notas);
    if (D.ajustes.tel) l.push('', D.ajustes.tel);
    return l.join('\n');
  }
  async function copiar(t, mensaje) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return avisa('No pude copiar. Usa Imprimir / PDF.'); }
    avisa(mensaje || 'Resumen copiado.');
  }
  // CAMBIO v5: proforma con número, validez, condiciones y firmas
  const huella = d => { const s = JSON.stringify([d.tipo, d.cliente, d.moneda, d.tc, d.tipo === 've' ? d.ve : 0, autosDe(d).concat(d.items).map(x => [x.desc, x.unidad, x.cant, x.precio]), d.desc, d.adel, d.garantia, d.notas]); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
  function cabeza(titulo, der) {
    const A = D.ajustes;
    return '<div class="h-cab"><div>' + (A.logo ? '<img src="' + A.logo + '" alt="">' : '') + '<div><b>' + esc(A.nombre) + '</b><p>' + esc(A.lema) + '</p><p>' + esc(A.tel) + '</p></div></div><div class="h-der"><b>' + titulo + '</b>' + (der || '<p>' + fecha() + '</p>') + '</div></div><div class="cinta-tierra"></div>';
  }
  function hoja(d) {
    const m = mon(d), autos = autosDe(d), f = d.firma && d.firma.huella === huella(d) ? d.firma : null; let tec = '';
    if (d.tipo === 've') {
      const r = C.dimensionarVE(d.ve), dd = (a, b) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>';
      tec = '<h2>Datos técnicos</h2><dl class="datos">' + dd('Alimentación', r.alim.nombre + ', ' + corto(r.p.tension) + ' V') + dd('Cargador', corto(r.p.corriente) + ' A, ' + fijo(r.kW, 1) + ' kW') + dd('Distancia', corto(r.p.distancia) + ' m') + dd('Caída de tensión', fijo(r.dvPct, 2) + ' %') +
        dd('Cable', r.mat.nombre + ' ' + r.cable.awg + ' AWG (' + mm(r.cable) + ')') + dd('Tierra', r.pe.awg + ' AWG (' + mm(r.pe) + ')') + dd('Termomagnético', r.alim.polos + 'P ' + r.breaker + ' A, curva C') + dd('Diferencial', r.alim.polos + 'P ' + r.diferencial + ' A, 30 mA') + '</dl>';
    }
    const cond = [d.garantia && 'Garantía: ' + d.garantia.replace(/\.$/, '') + '.', d.moneda === 'USD' && 'Tipo de cambio: Bs. ' + corto(m.tc) + ' por dólar.', d.tipo === 've' ? 'No incluye el equipo cargador. Un electricista calificado debe verificar el cálculo en sitio según IEC 61851-1, NEC 625 y NB 777.' : 'Precios sujetos a disponibilidad.', 'Este documento es una proforma, no una factura.'].filter(Boolean);
    return cabeza('Proforma' + (d.num ? ' ' + window.Proforma.folio(d.num) : ''), '<p>' + fecha(d.fecha) + '</p><p>Válida hasta el ' + fecha(window.Proforma.vence(d.fecha, d.validez)) + '</p>') +
      '<h1>' + esc(d.nombre || (d.tipo === 've' ? 'Instalación de cargador para vehículo eléctrico' : 'Presupuesto')) + '</h1>' + (d.cliente ? '<p>' + esc(['Cliente: ' + d.cliente, d.nit && 'NIT o CI: ' + d.nit, d.tel && 'Cel.: ' + d.tel].filter(Boolean).join(' · ')) + '</p>' : '') + tec +
      '<h2>Detalle</h2><table><thead><tr><th>Descripción</th><th>Unidad</th><th class="der">Cant.</th><th class="der">P. unit.</th><th class="der">Subtotal</th></tr></thead><tbody>' +
      autos.concat(d.items).map(x => '<tr><td>' + esc(x.desc) + '</td><td>' + esc(x.unidad) + '</td><td class="der">' + corto(x.cant) + '</td><td class="der">' + fijo(aMoneda(x.precio, m), 2) + '</td><td class="der">' + fijo(aMoneda(subtotal(x), m), 2) + '</td></tr>').join('') +
      '</tbody></table><div class="totales">' + totalesHTML(d, autos, true) + '</div>' + (d.notas ? '<h2>Notas</h2><p class="h-notas">' + esc(d.notas) + '</p>' : '') +
      '<div class="h-firmas"><div><div class="h-img"></div><p><b>' + esc(D.ajustes.nombre || 'Quien ofrece') + '</b></p></div><div><div class="h-img">' + (f ? '<img src="' + f.img + '" alt="Firma">' : '') + '</div><p><b>' + esc(f ? f.nombre : d.cliente || 'Cliente') + '</b>' + (f ? '<br>Aceptó el ' + fecha(f.fecha) : '<br>Acepto esta proforma') + '</p></div></div><p class="h-pie">' + cond.map(esc).join(' ') + '</p>';
  }
  $('#btnLicencia').addEventListener('click', () => $('#dlgLicencia').showModal()); // CAMBIO v6
  // CAMBIO v6: crédito al pie de lo impreso. No dice «gratuito» para que el cliente no crea que el trabajo es gratis.
  const CREDITO = '<p class="h-marca">Documento hecho con Egrez, app creada por ArezDev y Chispas.</p>';
  window.addEventListener('beforeprint', () => {
    if (vista === 'electricidad' && actual && actual.hoja) { const h = actual.hoja(App); $('#hoja').innerHTML = h && h + CREDITO; return; } // plano del tablero
    const d = docActual(); $('#hoja').innerHTML = d.tipo === 've' && !C.dimensionarVE(d.ve).ok ? '' : hoja(d) + CREDITO;
  });

  const dG = $('#dlgGuardar'), CAMPOS = ['tel', 'nit', 'validez', 'adel', 'desc', 'garantia'];
  $('#gCliente').addEventListener('input', e => { const c = D.clientes.find(x => x.nombre.toLowerCase() === e.target.value.trim().toLowerCase()); if (c) { $('#g-tel').value = c.tel; $('#g-nit').value = c.nit; } });
  const acciones = {
    guardar(d) { $('#gNombre').value = d.nombre; $('#gCliente').value = d.cliente; $('#gNotas').value = d.notas; for (const k of CAMPOS) $('#g-' + k).value = d[k]; $('#gClientes').innerHTML = D.clientes.map(c => '<option value="' + esc(c.nombre) + '">').join(''); $('#gCopia').hidden = !d.id; $('#gOk').textContent = d.id ? 'Guardar cambios' : 'Guardar'; dG.returnValue = ''; dG.showModal(); },
    copiar(d) { copiar(resumen(d)); },
    whatsapp(d) { window.open('https://wa.me/' + window.Proforma.whatsapp(d.tel) + '?text=' + encodeURIComponent(resumen(d)), '_blank', 'noopener'); },
    imprimir() { window.print(); }
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-acc]');
    if (a) { if (a.dataset.acc === 'nuevo') { D.pre = nuevoDoc('pre'); persiste(); pintaPre(); } else if (listo(docActual())) acciones[a.dataset.acc](docActual()); }
    if (e.target.closest('[data-cerrar]')) e.target.closest('dialog').close('');
  });
  $('#dlgGuardar form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#gOk').click(); } });
  dG.addEventListener('close', () => {
    if (!['ok', 'copia'].includes(dG.returnValue)) return;
    const d = docActual();
    d.nombre = $('#gNombre').value.trim() || 'Sin nombre'; d.cliente = $('#gCliente').value.trim(); d.notas = $('#gNotas').value.trim();
    // CAMBIO v5: número, condiciones y cliente
    d.tel = txt($('#g-tel').value.trim(), 30); d.nit = txt($('#g-nit').value.trim(), 30); d.desc = Math.min(100, pos($('#g-desc').value));
    Object.assign(d, condiciones({ validez: $('#g-validez').value || 15, adel: $('#g-adel').value, garantia: $('#g-garantia').value.trim() })); D.ult = condiciones(d);
    if (!d.id || dG.returnValue === 'copia') { Object.assign(d, { id: id(), num: ++D.folio, estado: 'pendiente', recibido: 0, firma: null, tc: D.ajustes.tc }); }
    if (!d.tc) d.tc = D.ajustes.tc;
    d.fecha = new Date().toISOString();
    autosDe(d).forEach(x => { d.precios[x.clave] = x.precio; }); // congela los precios de esta cotización
    const sinFirma = d.firma && d.firma.huella !== huella(d); if (sinFirma) d.firma = null;
    anotaCliente(d);
    const copia = structuredClone(d), i = D.proyectos.findIndex(p => p.id === d.id);
    if (i >= 0) D.proyectos[i] = copia; else D.proyectos.unshift(copia);
    const ok = persiste(); d.tipo === 've' ? pintaVE() : pintaPre();
    if (ok) avisa('Guardada como ' + window.Proforma.folio(d.num) + '.' + (sinFirma ? ' Cambiaste la proforma: hay que firmarla otra vez.' : ''));
  });

  // ───────── CAMBIO v5: proformas, cobros, firma y clientes ─────────
  function anotaCliente(d) { // agrega al cliente o completa sus datos
    const n = (d.cliente || '').trim(); if (!n) return;
    const c = D.clientes.find(x => x.nombre.toLowerCase() === n.toLowerCase());
    if (!c) D.clientes.push({ nombre: n, tel: d.tel, nit: d.nit }); else { if (d.tel) c.tel = d.tel; if (d.nit) c.nit = d.nit; }
  }
  /** Cambia un proyecto guardado y también el borrador, si es el mismo que está abierto. */
  function toca(pid, f) { const p = D.proyectos.find(x => x.id === pid); if (p) f(p); if (p && D[p.tipo].id === pid) f(D[p.tipo]); persiste(); pintaProy(); }

  let porBorrar = null, sub = 'proformas';
  const plazo = p => p.estado === 'pendiente' && window.Proforma.vencida(p.fecha, p.validez);
  function pintaProy() {
    document.querySelectorAll('#proyTabs a').forEach(a => { if (a.hash === '#proyectos/' + sub) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#proyFormas').hidden = sub !== 'proformas'; $('#proyClientes').hidden = sub !== 'clientes';
    if (sub === 'clientes') return pintaClientes();
    const T = new Map(D.proyectos.map(p => [p.id, totales(p)])), de = e => D.proyectos.filter(p => p.estado === e), bs = n => 'Bs. ' + fijo(n, 2), sum = (l, k) => l.reduce((s, p) => s + T.get(p.id)[k], 0), ac = de('aceptada').filter(p => T.get(p.id).saldo > 0), pe = de('pendiente');
    $('#proyResumen').innerHTML = D.proyectos.length ? '<div><span>Por cobrar</span><b>' + bs(sum(ac, 'saldo')) + '</b><small>' + ac.length + (ac.length === 1 ? ' aceptada' : ' aceptadas') + '</small></div><div><span>Esperando respuesta</span><b>' + bs(sum(pe, 't')) + '</b><small>' + pe.length + (pe.length === 1 ? ' pendiente' : ' pendientes') + '</small></div><div><span>Ya cobrado</span><b>' + bs(sum(D.proyectos, 'recibido')) + '</b><small>adelantos y pagos</small></div>' : '';
    const q = $('#buscar').value.trim().toLowerCase(), l = D.proyectos.filter(p => (window.Proforma.folio(p.num) + ' ' + p.nombre + ' ' + p.cliente).toLowerCase().includes(q)).sort((a, b) => b.num - a.num);
    $('#buscar').hidden = !D.proyectos.length;
    $('#proyLista').innerHTML = !D.proyectos.length ? '<div class="vacio"><h3>Todavía no guardaste proformas</h3><p>Haz un cálculo o un presupuesto y toca «Guardar proforma».</p><a href="#cargador">Ir a la calculadora</a></div>'
      : !l.length ? '<div class="vacio"><h3>Nada con ese nombre</h3></div>'
      : l.map(p => {
        const r = p.tipo === 've' ? C.dimensionarVE(p.ve) : null, t = T.get(p.id), m = mon(p), firmada = p.firma && p.firma.huella === huella(p);
        return '<article class="proy est-' + p.estado + '" data-id="' + esc(p.id) + '"><div><h3><span class="folio">' + window.Proforma.folio(p.num) + '</span> ' + esc(p.nombre) + '</h3><p>' + esc([p.cliente, r ? 'Cargador ' + corto(r.p.corriente) + ' A, ' + (r.ok ? r.cable.awg + ' AWG' : 'por revisar') : p.items.length + (p.items.length === 1 ? ' ítem' : ' ítems'), p.fecha && fecha(p.fecha), firmada && 'Firmada'].filter(Boolean).join(' · ')) + (plazo(p) ? ' · <b class="vencida">Vencida</b>' : '') + '</p></div>' +
          '<div class="proy-plata"><span class="proy-total">' + plata(t.t, m) + '</span>' + (t.recibido ? '<small>' + (t.saldo ? 'Saldo ' + plata(t.saldo, m) : 'Pagado') + '</small>' : '') + '</div><select data-estado aria-label="Estado">' + Object.entries(ESTADOS).map(([k, x]) => '<option value="' + k + '"' + (k === p.estado ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
          '<div class="acciones"><button class="btn" data-p="abrir">Abrir</button><button class="btn" data-p="pago">Cobro</button><button class="btn" data-p="firmar">' + (firmada ? 'Firmar de nuevo' : 'Firmar') + '</button><button class="btn" data-p="duplicar">Duplicar</button><button class="btn' + (porBorrar === p.id ? ' peligro' : '') + '" data-p="borrar">' + (porBorrar === p.id ? '¿Seguro? Borrar' : 'Borrar') + '</button></div></article>';
      }).join('');
  }
  $('#buscar').addEventListener('input', pintaProy);
  $('#proyLista').addEventListener('change', e => {
    if (!('estado' in e.target.dataset)) return;
    const v = e.target.value; toca(e.target.closest('[data-id]').dataset.id, p => { p.estado = v; if (v === 'pagada') p.recibido = totales(p).t; });
  });
  let elegido = null;
  $('#proyLista').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const pid = b.closest('[data-id]').dataset.id, p = D.proyectos.find(x => x.id === pid), k = b.dataset.p;
    if (k === 'abrir') { D[p.tipo] = structuredClone(p); persiste(); llenaForm(); location.hash = p.tipo === 've' ? '#cargador' : '#presupuesto'; return; }
    if (k === 'pago') { elegido = pid; const t = totales(p), m = mon(p); $('#pagoTxt').textContent = window.Proforma.folio(p.num) + ': total ' + plata(t.t, m) + (p.adel ? ', adelanto pedido ' + plata(t.adelanto, m) : '') + '.'; $('#pagoUni').textContent = 'Pagó en total hasta ahora (' + simbolo(m) + ')'; $('#pagoMonto').value = t.recibido ? C.redondea(aMoneda(t.recibido, m), 2) : ''; $('#dlgPago').returnValue = ''; $('#dlgPago').showModal(); return; }
    if (k === 'firmar') { elegido = pid; $('#firmaTxt').textContent = 'Acepta la proforma ' + window.Proforma.folio(p.num) + ' por ' + plata(totales(p).t, mon(p)) + '.'; $('#firmaNombre').value = p.cliente; $('#dlgFirma').returnValue = ''; $('#dlgFirma').showModal(); limpiaLienzo(); return; }
    if (k === 'duplicar') { D.proyectos.unshift(Object.assign(structuredClone(p), { id: id(), num: ++D.folio, estado: 'pendiente', recibido: 0, firma: null, tc: D.ajustes.tc, nombre: (p.nombre + ' (copia)').slice(0, 80), fecha: new Date().toISOString() })); }
    if (k === 'borrar') {
      if (porBorrar !== pid) { porBorrar = pid; return pintaProy(); }
      D.proyectos = D.proyectos.filter(x => x.id !== pid); porBorrar = null; if (D[p.tipo].id === pid) Object.assign(D[p.tipo], { id: null, num: 0, recibido: 0, firma: null, estado: 'pendiente' }); avisa('Proforma borrada.');
    }
    persiste(); pintaProy();
  });
  $('#dlgPago').addEventListener('close', () => {
    if ($('#dlgPago').returnValue !== 'ok') return;
    toca(elegido, p => { const t = totales(p).t, m = mon(p); p.recibido = Math.min(t, C.redondea(aBs(pos($('#pagoMonto').value), m), 2)); if (Math.abs(t - p.recibido) < 0.05) p.recibido = t; p.estado = t > 0 && p.recibido >= t ? 'pagada' : p.recibido > 0 || p.estado === 'pagada' ? 'aceptada' : p.estado; });
    avisa('Cobro anotado.');
  });

  // Firma con el dedo o el mouse
  const lienzo = $('#firmaLienzo'), pincel = lienzo.getContext('2d'); let trazo = false, firmo = false;
  function limpiaLienzo() { pincel.clearRect(0, 0, lienzo.width, lienzo.height); firmo = false; }
  const punto = e => { const r = lienzo.getBoundingClientRect(); return [(e.clientX - r.left) * lienzo.width / r.width, (e.clientY - r.top) * lienzo.height / r.height]; };
  lienzo.addEventListener('pointerdown', e => { trazo = true; lienzo.setPointerCapture(e.pointerId); Object.assign(pincel, { lineWidth: 3.5, lineCap: 'round', lineJoin: 'round', strokeStyle: '#0b2a4a' }); pincel.beginPath(); pincel.moveTo(...punto(e)); });
  lienzo.addEventListener('pointermove', e => { if (!trazo) return; pincel.lineTo(...punto(e)); pincel.stroke(); firmo = true; });
  for (const x of ['pointerup', 'pointercancel']) lienzo.addEventListener(x, () => { trazo = false; });
  $('#firmaLimpiar').addEventListener('click', limpiaLienzo);
  $('#firmaOk').addEventListener('click', () => {
    if (!firmo) return avisa('Falta la firma en el recuadro.');
    if (!$('#firmaNombre').value.trim()) { $('#firmaNombre').focus(); return avisa('Escribe quién firma.'); }
    const img = lienzo.toDataURL('image/png'), nombre = $('#firmaNombre').value.trim(), f = new Date().toISOString();
    toca(elegido, p => { p.firma = { img, nombre, fecha: f, huella: huella(p) }; if (p.estado === 'pendiente') p.estado = 'aceptada'; }); $('#dlgFirma').close(''); avisa('Proforma firmada.');
  });

  // Clientes
  let cliBorrar = null;
  function pintaClientes() {
    const l = D.clientes.map((c, i) => ({ c, i, p: D.proyectos.filter(p => p.cliente.trim().toLowerCase() === c.nombre.toLowerCase()) })).sort((a, b) => a.c.nombre.localeCompare(b.c.nombre, 'es'));
    $('#proyClientes').innerHTML = l.length ? l.map(({ c, i, p }) => { const debe = p.filter(x => x.estado === 'aceptada').reduce((s, x) => s + totales(x).saldo, 0), w = window.Proforma.whatsapp(c.tel); return '<article class="proy" data-cli="' + i + '"><div><h3>' + esc(c.nombre) + '</h3><p>' + p.length + (p.length === 1 ? ' proforma' : ' proformas') + (debe ? ' · <b class="vencida">Debe Bs. ' + fijo(debe, 2) + '</b>' : '') + '</p></div><label>Celular <input data-cd="tel" inputmode="tel" maxlength="30" value="' + esc(c.tel) + '"></label><label>NIT o CI <input data-cd="nit" maxlength="30" value="' + esc(c.nit) + '"></label><div class="acciones">' + (p.length ? '<button class="btn" data-k="ver">Ver proformas</button>' : '') + (w ? '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + w + '">WhatsApp</a>' : '') + '<button class="btn' + (cliBorrar === i ? ' peligro' : '') + '" data-k="borrar">' + (cliBorrar === i ? '¿Seguro? Borrar' : 'Borrar') + '</button></div></article>'; }).join('') : '<div class="vacio"><h3>Todavía no hay clientes</h3><p>Se agregan solos cuando guardas una proforma con su nombre.</p></div>';
  }
  $('#proyClientes').addEventListener('input', e => { const k = e.target.dataset.cd; if (k) { D.clientes[+e.target.closest('[data-cli]').dataset.cli][k] = e.target.value.trim(); persiste(); } });
  $('#proyClientes').addEventListener('change', e => { if (e.target.dataset.cd) pintaClientes(); });
  $('#proyClientes').addEventListener('click', e => {
    const k = e.target.dataset.k; if (!k) return; const i = +e.target.closest('[data-cli]').dataset.cli;
    if (k === 'ver') { $('#buscar').value = D.clientes[i].nombre; location.hash = '#proyectos/proformas'; }
    if (k === 'borrar') { if (cliBorrar !== i) cliBorrar = i; else { D.clientes.splice(i, 1); cliBorrar = null; persiste(); avisa('Cliente borrado. Sus proformas siguen guardadas.'); } pintaClientes(); }
  });
  $('#btnExportar').addEventListener('click', () => {
    const a = document.createElement('a'), f = new Date();
    a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' }));
    a.download = 'egrez-respaldo-' + f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0') + '.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  $('#btnImportar').addEventListener('click', () => $('#archivoRespaldo').click());
  $('#archivoRespaldo').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const crudo = JSON.parse(await f.text());
      if (!crudo || !Array.isArray(crudo.proyectos)) throw 0;
      const n = limpiaTodo(crudo); let nuevos = 0, act = 0;
      n.proyectos.forEach(p => { // suma lo que falta y se queda con la versión más nueva
        const i = D.proyectos.findIndex(x => x.id === p.id);
        if (i < 0) { if (!p.num || D.proyectos.some(x => x.num === p.num)) p.num = Math.max(D.folio, n.folio, ...D.proyectos.map(x => x.num), ...n.proyectos.map(x => x.num)) + 1; D.folio = Math.max(D.folio, p.num); D.proyectos.push(p); nuevos++; } // CAMBIO v5: un número repetido recibe otro
        else if (String(p.fecha) > String(D.proyectos[i].fecha)) { p.num = D.proyectos[i].num; D.proyectos[i] = p; act++; }
        anotaCliente(p);
      });
      n.lab.guardados.forEach(c => { if (!D.lab.guardados.some(x => x.nombre === c.nombre)) D.lab.guardados.push(c); }); // CAMBIO v3
      n.planos.forEach(c => { if (!D.planos.some(x => x.nombre === c.nombre)) D.planos.push(c); }); n.clientes.forEach(c => anotaCliente({ cliente: c.nombre, tel: c.tel, nit: c.nit }));
      D.precios = Object.assign({}, n.precios, D.precios);
      if (!D.ajustes.nombre && !D.ajustes.logo) { D.ajustes = n.ajustes; pintaMarca(); }
      persiste(); pintaProy(); avisa('Respaldo cargado. Nuevos: ' + nuevos + '. Actualizados: ' + act + '.');
    } catch (x) { avisa('Ese archivo no es un respaldo de Egrez.'); }
  });

  // ───────── Mi negocio ─────────
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#16222d"/><path d="M31 8.5H10v23h21" fill="none" stroke="#0bb4e4" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M15.5 20 L23.5 20 L20.5 25.5 L34 18.5 L26 18.5 L28.5 13.5 Z" fill="#84e03c" stroke="#84e03c" stroke-width="1" stroke-linejoin="round"/></svg>'; // CAMBIO v8: E con un rayo, igual que img/egrez.svg
  function pintaMarca() {
    $('#marcaNombre').textContent = document.title = APP.nombre; $('#marcaLema').textContent = APP.lema; $('#marcaLogo').innerHTML = LOGO;
    $('#faltaNegocio').hidden = !!D.ajustes.nombre;
  }
  const dA = $('#dlgAjustes'); let logoNuevo = '';
  document.querySelectorAll('[data-negocio]').forEach(b => b.addEventListener('click', () => { const A = D.ajustes; $('#aNombre').value = A.nombre; $('#aLema').value = A.lema; $('#aTel').value = A.tel; $('#aTc').value = A.tc; $('#aLogo').value = ''; logoNuevo = A.logo; dA.returnValue = ''; dA.showModal(); }));
  $('#aLogo').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const im = await createImageBitmap(f), k = Math.min(1, 320 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); logoNuevo = c.toDataURL('image/png');
    } catch (x) { e.target.value = ''; avisa('No pude leer esa imagen. Usa PNG o JPG.'); }
  });
  $('#aQuitarLogo').addEventListener('click', () => { logoNuevo = ''; $('#aLogo').value = ''; avisa('Logo quitado. Toca Guardar.'); });
  $('#aPrecios').addEventListener('click', () => {
    for (const o of [D.precios, D.ve.precios]) Object.keys(o).filter(k => !k.startsWith('libre|')).forEach(k => delete o[k]);
    persiste(); pintaVE(); avisa('Volvieron los precios referenciales del cargador.');
  });
  dA.addEventListener('close', () => {
    if (dA.returnValue !== 'ok') return;
    D.ajustes = limpiaAjustes({ nombre: $('#aNombre').value.trim(), lema: $('#aLema').value.trim(), tel: $('#aTel').value.trim(), tc: $('#aTc').value, logo: logoNuevo });
    persiste(); pintaMarca(); pintaVE(); pintaPre();
  });

  // CAMBIO v3: el laboratorio vive en su propio archivo
  const pintaLab = window.Laboratorio(App);

  // ───────── Navegación ─────────
  function navega() {
    const [v, parte, extra] = location.hash.slice(1).split('/');
    vista = ['cargador', 'electricidad', 'reparacion', 'electronica', 'fisica', 'laboratorio', 'presupuesto', 'proyectos'].includes(v) ? v : 'cargador';
    document.querySelectorAll('.vista').forEach(x => x.classList.toggle('activa', x.id === 'v-' + (vista === 'electricidad' ? 'electronica' : vista)));
    document.querySelectorAll('.pestanas a').forEach(a => { if (a.hash === '#' + vista) { a.setAttribute('aria-current', 'page'); const n = a.parentNode; n.scrollLeft = a.offsetLeft - n.offsetLeft - 40; } else a.removeAttribute('aria-current'); });
    porBorrar = null; cliBorrar = null; sub = parte === 'clientes' ? 'clientes' : 'proformas';
    if (vista !== 'fisica') pintaFis('fuera');
    ({ cargador: pintaVE, fisica: () => pintaFis(parte, extra), electricidad: () => pintaHerr('electricidad', parte), reparacion: () => pintaRep(parte), electronica: () => pintaHerr('electronica', parte), laboratorio: () => pintaLab(parte), presupuesto: pintaPre, proyectos: pintaProy })[vista]();
  }
  let vistaPrev;
  window.addEventListener('hashchange', () => { navega(); if (vista !== vistaPrev) scrollTo(0, 0); vistaPrev = vista; });
  pintaMarca(); llenaForm(); navega(); vistaPrev = vista;
})();
