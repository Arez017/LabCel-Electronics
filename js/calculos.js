/* LabCel Electronics — motor de cálculo (sin pantalla, sin internet).
   Funciona en el navegador (window.Calc) y en Node (para las pruebas). */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Calc = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ───────────────────────── TABLAS DE CABLES ─────────────────────────
  // awg, mm2: sección real · com: sección métrica comercial (hacia arriba)
  // r: resistencia DC a 75 °C en Ω/km · iz: amperios a 75 °C, ambiente 30 °C
  // lim: breaker máximo en cables finos · area: sección con aislante (mm²)
  const CABLES = {
    cu: {
      nombre: 'Cobre', tipo: 'THHN', beta: 234.5,
      lista: [
        { awg: '14',  mm2: 2.08,  com: 2.5, r: 10.3,   iz: 20,  lim: 15, area: 6.26 },
        { awg: '12',  mm2: 3.31,  com: 4,   r: 6.50,   iz: 25,  lim: 20, area: 8.58 },
        { awg: '10',  mm2: 5.26,  com: 6,   r: 4.070,  iz: 35,  lim: 30, area: 13.61 },
        { awg: '8',   mm2: 8.37,  com: 10,  r: 2.551,  iz: 50,  area: 23.61 },
        { awg: '6',   mm2: 13.3,  com: 16,  r: 1.608,  iz: 65,  area: 32.71 },
        { awg: '4',   mm2: 21.2,  com: 25,  r: 1.010,  iz: 85,  area: 53.16 },
        { awg: '2',   mm2: 33.6,  com: 35,  r: 0.634,  iz: 115, area: 74.71 },
        { awg: '1',   mm2: 42.4,  com: 50,  r: 0.505,  iz: 130, area: 100.8 },
        { awg: '1/0', mm2: 53.5,  com: 70,  r: 0.399,  iz: 150, area: 119.7 },
        { awg: '2/0', mm2: 67.4,  com: 70,  r: 0.3170, iz: 175, area: 143.4 },
        { awg: '3/0', mm2: 85.0,  com: 95,  r: 0.2512, iz: 200, area: 172.8 },
        { awg: '4/0', mm2: 107,   com: 120, r: 0.1996, iz: 230, area: 208.8 }
      ]
    },
    al: {
      nombre: 'Aluminio', tipo: 'XHHW', beta: 228,
      lista: [
        { awg: '12',  mm2: 3.31,  com: 4,   r: 10.69,  iz: 20,  lim: 15, area: 11.68 },
        { awg: '10',  mm2: 5.26,  com: 6,   r: 6.679,  iz: 30,  lim: 25, area: 15.68 },
        { awg: '8',   mm2: 8.37,  com: 10,  r: 4.204,  iz: 40,  area: 28.19 },
        { awg: '6',   mm2: 13.3,  com: 16,  r: 2.652,  iz: 50,  area: 38.06 },
        { awg: '4',   mm2: 21.2,  com: 25,  r: 1.666,  iz: 65,  area: 52.52 },
        { awg: '2',   mm2: 33.6,  com: 35,  r: 1.045,  iz: 90,  area: 73.94 },
        { awg: '1',   mm2: 42.4,  com: 50,  r: 0.829,  iz: 100, area: 98.97 },
        { awg: '1/0', mm2: 53.5,  com: 70,  r: 0.660,  iz: 120, area: 117.7 },
        { awg: '2/0', mm2: 67.4,  com: 70,  r: 0.523,  iz: 135, area: 141.3 },
        { awg: '3/0', mm2: 85.0,  com: 95,  r: 0.413,  iz: 155, area: 170.5 },
        { awg: '4/0', mm2: 107,   com: 120, r: 0.328,  iz: 180, area: 206.3 }
      ]
    }
  };
  const REACTANCIA = 0.16; // Ω/km, cables juntos en tubo no metálico

  // Calibre de tierra según el calibre de fase
  const TIERRA = { '4': '6', '2': '4', '1': '4', '1/0': '2', '2/0': '1', '3/0': '1/0', '4/0': '2/0' };

  // Tubo PVC pesado: diámetro interior en mm. Se llena como máximo al 40 %.
  // Se empieza en 3/4": en 1/2" los cables de cargador entran, pero a la fuerza.
  const TUBOS = [
    { t: '3/4"', d: 20.4 }, { t: '1"', d: 26.1 }, { t: '1 1/4"', d: 34.5 },
    { t: '1 1/2"', d: 40.4 }, { t: '2"', d: 52.0 }, { t: '2 1/2"', d: 62.1 }, { t: '3"', d: 77.3 }
  ];

  // CAMBIO v2: tamaños hasta 200 A para circuitos y tableros generales
  const BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200];
  const DIFERENCIALES = [25, 40, 63, 80, 100, 125];
  const AMBIENTE = { 30: 1, 35: 0.94, 40: 0.88, 45: 0.82, 50: 0.75 };

  const ALIMENTACION = {
    mono: { nombre: 'Monofásico', v: 220, activos: 2, polos: 2, detalle: '1 Fase + 1 Neutro + 1 Tierra (PE)', cables: 'Fase y Neutro', dps: '1P+N (2P)', dpsPolos: '1P+N', tablero: 8 },
    bi:   { nombre: 'Bifásico',   v: 230, activos: 2, polos: 2, detalle: '2 Fases + 1 Tierra (PE)', cables: '2 Fases', dps: '2P', dpsPolos: '2P', tablero: 8 },
    tri:  { nombre: 'Trifásico + N', v: 380, activos: 4, polos: 4, detalle: '3 Fases + 1 Neutro + 1 Tierra (PE)', cables: '3 Fases y Neutro', dps: '3P+N (4P)', dpsPolos: '3P+N', tablero: 12 }
  };

  const VE_INICIAL = {
    tipo: 'mono', tension: 220, corriente: 32, distancia: 25, material: 'cu', fp: 0.98,
    holgura: true, caidaMax: 4, tempCable: 75, tempAmb: 30
  };

  const num = (v, min, max, def) => {
    const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v;
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  const redondea = (n, d) => { const k = 10 ** d; return Math.round((n + Number.EPSILON) * k) / k; };

  function normalizaVE(p) {
    p = p || {};
    const tipo = Object.hasOwn(ALIMENTACION, p.tipo) ? p.tipo : 'mono';
    const deLista = (v, lista, def) => (lista.includes(Number(v)) ? Number(v) : def);
    return {
      tipo,
      tension: num(p.tension, 100, 480, ALIMENTACION[tipo].v),
      corriente: num(p.corriente, 6, 80, 32),
      distancia: num(p.distancia, 1, 500, 25),
      material: p.material === 'al' ? 'al' : 'cu',
      fp: num(p.fp, 0.5, 1, 0.98),
      holgura: p.holgura !== false,
      caidaMax: deLista(p.caidaMax, [2, 3, 4, 5], 4),
      tempCable: deLista(p.tempCable, [30, 50, 75], 75),
      tempAmb: deLista(p.tempAmb, [30, 35, 40, 45, 50], 30)
    };
  }

  /** Caída de tensión en voltios. Mono/bi: ida y vuelta (2). Trifásico: √3. */
  function caidaTension(p, cable) {
    const beta = CABLES[p.material].beta;
    const r = cable.r * (beta + p.tempCable) / (beta + 75);
    const sen = Math.sqrt(1 - p.fp * p.fp);
    const k = p.tipo === 'tri' ? Math.sqrt(3) : 2;
    return k * (p.distancia / 1000) * p.corriente * (r * p.fp + REACTANCIA * sen);
  }

  function eligeTubo(area) {
    for (const x of TUBOS) {
      const interior = Math.PI * x.d * x.d / 4;
      if (area <= interior * 0.4) return { t: x.t, d: x.d, llenado: area / interior * 100 };
    }
    return null;
  }

  // CAMBIO v2: el mismo motor sirve para el cargador y para cualquier circuito
  /** p: circuito ya limpio · factor: 1,25 si la carga es continua · minimos: {awg, breaker} */
  function dimensiona(p, factor, minimos) {
    minimos = minimos || {};
    const al = ALIMENTACION[p.tipo];
    const mat = CABLES[p.material];
    const k = p.tipo === 'tri' ? Math.sqrt(3) : 1;
    const kW = k * p.tension * p.corriente * p.fp / 1000;
    const disenio = p.corriente * factor;
    const breaker = BREAKERS.find(b => b >= Math.max(disenio, minimos.breaker || 0) - 1e-9);
    const diferencial = DIFERENCIALES.find(b => b >= breaker);
    const fT = AMBIENTE[p.tempAmb];

    // El cable debe aguantar AL MENOS lo que deja pasar el breaker.
    const soporta = c => Math.min(c.iz * fT, c.lim || Infinity);
    const piso = Math.max(0, mat.lista.findIndex(c => c.awg === minimos.awg));
    const iMin = breaker ? mat.lista.findIndex((c, n) => n >= piso && soporta(c) >= breaker - 1e-9) : -1;
    const base = { p, kW, disenio, breaker, diferencial, alim: al, mat, minimo: mat.lista[iMin] };
    if (iMin < 0) return Object.assign(base, { ok: false, error: 'Es demasiada corriente (' + Math.round(disenio) + ' A) para un solo cable. Reparte la carga en varios circuitos.' });
    let i = iMin;
    while (i < mat.lista.length && caidaTension(p, mat.lista[i]) / p.tension * 100 > p.caidaMax) i++;
    if (i >= mat.lista.length) {
      return Object.assign(base, {
        ok: false,
        error: 'Ni con 4/0 AWG se cumple la caída de ' + p.caidaMax + ' %. Acerca el tablero, sube la tensión (trifásico) o usa cables en paralelo.'
      });
    }
    const cable = mat.lista[i];
    const pe = mat.lista.find(c => c.awg === (TIERRA[cable.awg] || cable.awg));
    const dv = caidaTension(p, cable);
    const tubo = eligeTubo(al.activos * cable.area + pe.area);
    return Object.assign(base, {
      ok: true, cable, pe, dv, dvPct: dv / p.tension * 100,
      dvPctMinimo: caidaTension(p, mat.lista[iMin]) / p.tension * 100,
      escalado: i > iMin, soporta: soporta(cable), hilos: al.activos + 1, tubo
    });
  }
  /** Dimensiona todo el circuito del cargador. */
  const dimensionarVE = entrada => dimensiona(normalizaVE(entrada), 1.25);

  // ───────────────────────── PRECIOS (Bs., referenciales) ─────────────────────────
  const PRECIO_CABLE = {
    cu: { '14': 4.5, '12': 7, '10': 10.5, '8': 17.5, '6': 27, '4': 42, '2': 66, '1': 84, '1/0': 105, '2/0': 132, '3/0': 166, '4/0': 210 },
    al: { '12': 4.5, '10': 6.5, '8': 10.5, '6': 15, '4': 22, '2': 32, '1': 39, '1/0': 46, '2/0': 58, '3/0': 73, '4/0': 92 }
  };
  const PRECIO_TUBO = { '3/4"': 14, '1"': 22, '1 1/4"': 30, '1 1/2"': 38, '2"': 52, '2 1/2"': 78, '3"': 105 };

  function precioBase(clave) {
    const [t, a, b] = String(clave).split('|');
    if ((t === 'tm' || t === 'rcd') && Number(b) > 100) return 0; // CAMBIO v2: sin referencia, se llena a mano
    const tam = Number(b) > 40 ? 1.35 : 1;
    const polos = Number(a) === 4 ? 2.1 : 1;
    if (t === 'cable') return (PRECIO_CABLE[a] || {})[b] || 0;
    if (t === 'tm') return redondea(95 * polos * tam, 2);
    if (t === 'rcd') return redondea(480 * polos * tam, 2);
    if (t === 'dps') return a === 'tri' ? 592 : 320;
    if (t === 'tablero') return { 8: 185, 12: 290 }[a] || 0; // CAMBIO v5: los más grandes se llenan a mano
    if (t === 'tubo') return PRECIO_TUBO[a] || 0;
    return 0;
  }

  /** Lista de materiales. `precio(clave)` permite usar tus propios precios. */
  function materialesVE(r, precio) {
    if (!r.ok) return [];
    precio = precio || precioBase;
    const { p, alim, mat, cable, pe, tubo } = r;
    const metros = Math.ceil(redondea(p.distancia * (p.holgura ? 1.1 : 1), 6));
    const f = c => c.awg + ' AWG (' + String(c.com).replace('.', ',') + ' mm²)';
    const it = (clave, desc, unidad, cant) => ({ clave, desc, unidad, cant, precio: precio(clave) });
    const lista = [
      it('cable|' + p.material + '|' + cable.awg, 'Conductor ' + mat.nombre + ' ' + mat.tipo + ' ' + f(cable) + ' - ' + alim.cables, 'm', metros * alim.activos),
      it('cable|' + p.material + '|' + pe.awg, 'Conductor ' + mat.nombre + ' ' + mat.tipo + ' ' + f(pe) + ' - Tierra (PE verde/amarillo)', 'm', metros),
      it('tm|' + alim.polos + '|' + r.breaker, 'Disyuntor Termomagnético ' + alim.polos + 'P ' + r.breaker + 'A - Curva C (6kA/10kA)', 'pza', 1),
      it('rcd|' + alim.polos + '|' + r.diferencial, 'Interruptor Diferencial ' + alim.polos + 'P ' + r.diferencial + 'A - 30mA Tipo B', 'pza', 1),
      it('dps|' + p.tipo, 'Protector contra Sobretensiones (DPS) ' + alim.dpsPolos + ' Tipo 2 (20kA/40kA, 275V)', 'pza', 1),
      it('tablero|' + alim.tablero, 'Tablero estanco IP65 sobreponer (' + alim.tablero + ' polos) + riel DIN y borneras', 'pza', 1)
    ];
    if (tubo) lista.push(it('tubo|' + tubo.t, 'Tubería PVC pesado (' + tubo.t + ') + curvas, coplas y abrazaderas', 'm', Math.ceil(p.distancia)));
    return lista;
  }

  const suma = items => redondea(items.reduce((s, x) => s + redondea((Number(x.cant) || 0) * (Number(x.precio) || 0), 2), 0), 2);

  // ───────────────────────── CAMBIO v2: ELECTRICIDAD ─────────────────────────
  const RAIZ3 = Math.sqrt(3);
  const fase = tipo => (tipo === 'tri' ? RAIZ3 : 1);
  const positivos = (...l) => l.every(x => Number.isFinite(x) && x > 0);
  const FALTA = { error: 'Revisa los datos: todos deben ser números mayores a cero.' };
  const fpMalo = fp => !(fp > 0 && fp <= 1);

  // CAMBIO v5: lo comparten «Cable y breaker» y el plano del tablero
  // uso: [nombre, vatios, factor de potencia, ¿más de 3 horas seguidas?, calibre mínimo, breaker mínimo, ¿diferencial?]
  const USOS = {
    ducha: ['Ducha eléctrica', '5400', '1', 'no', '10', 16, 1], cocina: ['Cocina u horno eléctrico', '6000', '1', 'no', '10', 16, 1],
    tomas: ['Tomacorrientes', '2500', '0.95', 'no', '12', 16, 1], luces: ['Iluminación', '600', '0.95', 'si', '14', 10, 0],
    termo: ['Termotanque', '2000', '1', 'si', '12', 16, 1], estufa: ['Estufa eléctrica', '2000', '1', 'si', '12', 16, 1], otro: ['Otra carga', '1000', '0.95', 'si', '12', 10, 1]
  };

  /** Cualquier circuito: ducha, cocina, tomas, luces… */
  function circuito({ tipo, tension, w, fp, distancia, material, caidaMax, continua, minimos }) {
    if (!positivos(w, tension, distancia, caidaMax)) return FALTA;
    if (fpMalo(fp)) return { error: 'El factor de potencia va de 0,1 a 1.' };
    const corriente = w / (fase(tipo) * tension * fp);
    const r = dimensiona({ tipo, tension, corriente, distancia, material, fp, caidaMax, tempCable: 75, tempAmb: 30 }, continua ? 1.25 : 1, minimos);
    return r.ok ? r : { error: r.error };
  }
  function materialesCircuito(r, conDiferencial) {
    const { p, alim, mat, cable, pe, tubo } = r, m = Math.ceil(redondea(p.distancia * 1.1, 6));
    const f = c => c.awg + ' AWG (' + String(c.com).replace('.', ',') + ' mm²)';
    const l = [
      { clave: 'cable|' + p.material + '|' + cable.awg, desc: 'Cable ' + mat.nombre + ' ' + f(cable) + ' - ' + alim.cables, unidad: 'm', cant: m * alim.activos },
      { clave: 'cable|' + p.material + '|' + pe.awg, desc: 'Cable ' + mat.nombre + ' ' + f(pe) + ' - Tierra', unidad: 'm', cant: m },
      { clave: 'tm|' + alim.polos + '|' + r.breaker, desc: 'Termomagnético ' + alim.polos + 'P ' + r.breaker + ' A', unidad: 'pza', cant: 1 }
    ];
    if (conDiferencial && r.diferencial) l.push({ clave: 'rcd|' + alim.polos + '|' + r.diferencial, desc: 'Diferencial ' + alim.polos + 'P ' + r.diferencial + ' A 30 mA', unidad: 'pza', cant: 1 });
    if (tubo) l.push({ clave: 'tubo|' + tubo.t, desc: 'Tubo PVC ' + tubo.t, unidad: 'm', cant: Math.ceil(p.distancia) });
    return l;
  }

  function convierte({ tipo, v, fp, dato, unidad }) {
    if (!positivos(v, dato)) return FALTA;
    if (fpMalo(fp)) return { error: 'El factor de potencia va de 0,1 a 1.' };
    const k = fase(tipo) * v;
    const w = unidad === 'A' ? dato * k * fp : unidad === 'HP' ? dato * 746 : unidad === 'VA' ? dato * fp : dato;
    return { w, a: w / (k * fp), va: w / fp, hp: w / 746 };
  }

  const CONTACTORES = [9, 12, 18, 25, 32, 40, 50, 65, 80, 95, 115, 150];
  function motor({ tipo, v, hp, efi, fp, distancia }) {
    if (!positivos(v, hp, efi, distancia) || efi > 100) return FALTA;
    if (fpMalo(fp)) return { error: 'El factor de potencia va de 0,1 a 1.' };
    const i = hp * 746 / (fase(tipo) * v * (efi / 100) * fp);
    const r = dimensiona({ tipo, tension: v, corriente: i, distancia, material: 'cu', fp, caidaMax: 3, tempCable: 75, tempAmb: 30 }, 1.25, { awg: '12', breaker: 6 });
    if (!r.ok) return { error: r.error };
    return { i, arranque: i * 6, contactor: CONTACTORES.find(c => c >= i) || null, r };
  }

  function corrigeFP({ tipo, v, kw, fp1, fp2, hz }) {
    if (!positivos(v, kw, hz)) return FALTA;
    if (fpMalo(fp1) || fpMalo(fp2) || fp2 <= fp1) return { error: 'El factor deseado debe ser mayor al actual, y ninguno pasa de 1.' };
    const tan = x => Math.sqrt(1 - x * x) / x, kvar = kw * (tan(fp1) - tan(fp2)), k = fase(tipo) * v;
    return { kvar, c: kvar * 1000 / ((tipo === 'tri' ? 3 : 1) * 2 * Math.PI * hz * v * v), i1: kw * 1000 / (k * fp1), i2: kw * 1000 / (k * fp2) };
  }

  /** Cable que ya está puesto: ¿aguanta? */
  function revisaCable({ tipo, v, material, awg, a, distancia, caidaMax }) {
    if (!positivos(v, a, distancia, caidaMax)) return FALTA;
    const c = CABLES[material].lista.find(x => x.awg === awg);
    if (!c) return { error: 'Ese calibre no se usa en aluminio. Elige 12 AWG o más grueso.' };
    const iMax = Math.min(c.iz, c.lim || Infinity), p = { tipo, corriente: a, distancia, material, fp: 0.95, tempCable: 75 };
    const dv = caidaTension(p, c), pct = dv / v * 100;
    return { iMax, breaker: BREAKERS.filter(b => b <= iMax).pop(), dv, pct, dMax: distancia * caidaMax / pct, okA: a <= iMax, okV: pct <= caidaMax };
  }

  function llenaTubo(grupos) { // [[awg, cantidad], …] en cobre
    const l = grupos.filter(g => g[1] > 0);
    if (!l.length) return { error: 'Pon al menos un cable.' };
    const area = l.reduce((s, [awg, n]) => s + CABLES.cu.lista.find(c => c.awg === awg).area * Math.round(n), 0);
    const t = eligeTubo(area);
    return t ? Object.assign({ area, n: l.reduce((s, g) => s + Math.round(g[1]), 0) }, t) : { error: 'No entran ni en 3". Repártelos en dos tubos o usa bandeja.' };
  }

  function consumo(items, tarifa) {
    const n = x => Number(x) || 0;
    const filas = items.map(x => ({ n: x.n, kwh: n(x.cant) * n(x.w) * Math.min(24, n(x.h)) * 30 / 1000 }));
    const kwh = filas.reduce((s, x) => s + x.kwh, 0);
    return { kwh, costo: tarifa > 0 ? kwh * tarifa : null, top: filas.filter(x => x.kwh > 0).sort((a, b) => b.kwh - a.kwh).slice(0, 3) };
  }
  function tableroGeneral(items, { tipo, v, fs, fp }) {
    const w = items.map(x => (Number(x.cant) || 0) * (Number(x.w) || 0)), total = w.reduce((a, b) => a + b, 0);
    if (!(total > 0) || !positivos(v)) return { error: 'Agrega al menos un equipo con sus vatios.' };
    const mayor = Math.max(...items.map(x => (Number(x.cant) > 0 ? Number(x.w) || 0 : 0)));
    const demanda = Math.max(total * fs / 100, mayor); // nunca menos que el equipo más grande
    const i = demanda / (fase(tipo) * v * fp);
    return { total, demanda, i, breaker: BREAKERS.find(b => b >= i * 1.25) || null };
  }

  function iluminacion({ largo, ancho, lux, lm, w }) {
    if (!positivos(largo, ancho, lux, lm, w)) return FALTA;
    const area = largo * ancho, n = Math.ceil(area * lux / (lm * 0.6 * 0.8) - 1e-9); // 60 % llega a la mesa, 80 % por polvo y uso
    return { area, n, w: n * w, luxReal: n * lm * 0.6 * 0.8 / area };
  }

  function tierra({ rho, l, d, n }) { // Dwight; factor por varias jabalinas separadas su propio largo
    if (!positivos(rho, l, d, n)) return FALTA;
    const una = rho / (2 * Math.PI * l) * (Math.log(8 * l / d) - 1);
    return { una, r: una / n * ({ 1: 1, 2: 1.16, 3: 1.29, 4: 1.36 }[n] || 1.36) };
  }

  /** Corriente de cortocircuito al final del cable, con red de alta infinita (lo más exigente). */
  function cortocircuito({ tipo, v, kva, z, awg, distancia }) {
    if (!positivos(v, kva, z) || !(distancia >= 0)) return FALTA;
    const c = CABLES.cu.lista.find(x => x.awg === awg), frio = (234.5 + 20) / (234.5 + 75);
    const ida = tipo === 'tri' ? 1 : 2, xt = v * v / (kva * 1000) * z / 100;
    const r = ida * c.r * frio * distancia / 1000, x = xt + ida * REACTANCIA * distancia / 1000;
    const icc = v / (tipo === 'tri' ? RAIZ3 : 1) / Math.hypot(r, x), bornes = v / (tipo === 'tri' ? RAIZ3 : 1) / xt;
    return { icc, bornes, corte: [6, 10, 15, 25, 36, 50].find(k => k * 1000 >= icc) || null };
  }

  function solar({ kwh, hsp, panel, vb, dias, dod }) {
    if (!positivos(kwh, hsp, panel, vb, dias, dod)) return FALTA;
    const n = Math.ceil(kwh * 1000 / (hsp * 0.75 * panel) - 1e-9), wp = n * panel;
    return { n, wp, ah: kwh * 1000 * dias / (vb * dod / 100 * 0.9), ctrl: wp / vb * 1.25 };
  }

  // ───────────────────────── ELECTRÓNICA ─────────────────────────
  const PREFIJO = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, '': 1, R: 1, r: 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };

  /** Lee "4k7", "10k", "2,2M", "100nF", "220 ohm"… Devuelve NaN si no se entiende. */
  function leeValor(txt) {
    if (typeof txt === 'number') return txt;
    const s = String(txt == null ? '' : txt).trim().replace(/\s+/g, '').replace(',', '.')
      .replace(/(ohmios|ohms|ohm|Ω|Ω|Hz|F|H|V|A|W)$/i, '');
    const m = /^(\d+(?:\.\d+)?|\.\d+)([pnuµμmkKMGRr]?)(\d*)$/.exec(s);
    if (!m) return NaN;
    if (m[3] && (!m[2] || m[1].includes('.'))) return NaN;
    return parseFloat(m[3] ? m[1] + '.' + m[3] : m[1]) * PREFIJO[m[2]];
  }

  /** 4700 → "4,7 kΩ" */
  function bonito(n, unidad) {
    unidad = unidad || '';
    if (!Number.isFinite(n)) return '—';
    if (n === 0) return ('0 ' + unidad).trim();
    const esc = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
    const a = Math.abs(n) * (1 + 1e-9);
    const [f, pre] = esc.find(e => a >= e[0]) || esc[esc.length - 1];
    const v = String(parseFloat((n / f).toPrecision(4))).replace('.', ',');
    return (v + ' ' + pre + unidad).trim();
  }

  const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
  const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
  /** Valor comercial: 'arriba' (primero ≥ v) o 'cerca'. */
  function comercial(v, serie, modo) {
    if (!(v > 0)) return NaN;
    serie = serie || E12;
    const d = Math.floor(Math.log10(v)) - 1;
    const cand = [];
    for (let e = d - 1; e <= d + 1; e++) serie.forEach(x => cand.push(parseFloat((x * 10 ** e).toPrecision(3))));
    if (modo === 'arriba') return cand.find(x => x >= v * (1 - 1e-9));
    return cand.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  }
  const vatios = p => [0.25, 0.5, 1, 2, 3, 5, 10].find(w => w >= p * 2) || null;

  function ohm(d) { // exactamente dos de {v,i,r,p}
    let { v, i, r, p } = d;
    const hay = x => Number.isFinite(x) && x > 0;
    const n = [v, i, r, p].filter(hay).length;
    if (n !== 2) return { error: n < 2 ? 'Llena dos casillas.' : 'Deja llenas solo dos casillas; las otras las calculo yo.' };
    if (hay(v) && hay(i)) { r = v / i; p = v * i; }
    else if (hay(v) && hay(r)) { i = v / r; p = v * i; }
    else if (hay(v) && hay(p)) { i = p / v; r = v / i; }
    else if (hay(i) && hay(r)) { v = i * r; p = v * i; }
    else if (hay(i) && hay(p)) { v = p / i; r = v / i; }
    else { v = Math.sqrt(p * r); i = v / r; }
    return { v, i, r, p };
  }

  function led({ vs, vf, i, serie }) {
    serie = Math.round(serie);
    if (![vs, vf, i, serie].every(x => x > 0)) return { error: 'Revisa los datos: todos deben ser mayores a cero.' };
    const resto = vs - vf * serie;
    if (resto <= 0) return { error: 'La fuente no alcanza: ' + serie + ' LED en serie piden ' + bonito(vf * serie, 'V') + '. Pon menos en serie o sube el voltaje.' };
    const ideal = resto / i, r = comercial(ideal, E12, 'arriba');
    const iReal = resto / r, p = iReal * iReal * r;
    return { ideal, r, iReal, p, w: vatios(p) };
  }

  function divisor({ vin, r1, r2, carga }) {
    if (!(vin > 0 && r1 > 0 && r2 > 0)) return { error: 'Llena Vin, R1 y R2.' };
    const abajo = carga > 0 ? r2 * carga / (r2 + carga) : r2;
    return { vout: vin * abajo / (r1 + abajo), sinCarga: vin * r2 / (r1 + r2), i: vin / (r1 + abajo) };
  }
  const divisorR2 = (vin, r1, vout) => (vin > vout && vout > 0 && r1 > 0 ? r1 * vout / (vin - vout) : NaN);

  const paralelo = l => 1 / l.reduce((s, x) => s + 1 / x, 0);
  const serie = l => l.reduce((s, x) => s + x, 0);

  function astable555({ r1, r2, c }) {
    if (!(r1 > 0 && r2 > 0 && c > 0)) return { error: 'Llena R1, R2 y C.' };
    const alto = Math.LN2 * (r1 + r2) * c, bajo = Math.LN2 * r2 * c;
    return { alto, bajo, f: 1 / (alto + bajo), duty: alto / (alto + bajo) * 100 };
  }
  const mono555 = (r, c) => Math.log(3) * r * c;
  const rc = (r, c) => ({ tau: r * c, fc: 1 / (2 * Math.PI * r * c), lleno: 5 * r * c });

  const bateria = ({ mah, ma, util }) => mah * (util / 100) / ma;

  function regulador({ vin, vout, i, ta }) {
    if (!(vin > 0 && vout > 0 && i > 0)) return { error: 'Llena voltajes y corriente.' };
    if (vin < vout + 2) return { error: 'Un 78xx necesita al menos ' + bonito(vout + 2, 'V') + ' de entrada (2 V más que la salida).' };
    const p = (vin - vout) * i, tj = ta + p * 65; // TO-220 al aire ≈ 65 °C/W
    return { p, tj, efi: vout / vin * 100, iMax: Math.min(1, (125 - ta) / 65 / (vin - vout)) };
  }

  // Cable para baja tensión DC: Ω/km a 20 °C y corriente conservadora
  const CABLE_DC = [
    ['26', 133.9, 1], ['24', 84.2, 2], ['22', 52.96, 3], ['20', 33.31, 5], ['18', 20.95, 7], ['16', 13.17, 10],
    ['14', 8.286, 15], ['12', 5.211, 20], ['10', 3.277, 30], ['8', 2.061, 40], ['6', 1.296, 55]
  ];
  function cableDC({ v, i, l, max }) {
    if (!(v > 0 && i > 0 && l > 0 && max > 0)) return { error: 'Llena todos los datos.' };
    for (const [awg, r, amp] of CABLE_DC) {
      const dv = 2 * l / 1000 * r * i;
      if (i <= amp && dv / v * 100 <= max) return { awg, dv, pct: dv / v * 100, llega: v - dv };
    }
    return { error: 'Ni con 6 AWG alcanza. Sube el voltaje de la fuente y baja con un step-down al final.' };
  }

  function fuente(items) {
    const ma = items.reduce((s, x) => s + (Number(x.cant) || 0) * (Number(x.ma) || 0), 0);
    const conMargen = ma * 1.3 / 1000;
    return { ma, conMargen, a: [0.5, 1, 2, 3, 5, 10, 15, 20, 30, 40].find(x => x >= conMargen - 1e-9) || null };
  }

  const COLORES = ['negro', 'marrón', 'rojo', 'naranja', 'amarillo', 'verde', 'azul', 'violeta', 'gris', 'blanco'];
  const MULT = Object.assign({ dorado: 0.1, plateado: 0.01 }, Object.fromEntries(COLORES.map((c, i) => [c, 10 ** i])));
  const TOL = { dorado: 5, plateado: 10, 'marrón': 1, rojo: 2, verde: 0.5, azul: 0.25, violeta: 0.1 };

  function leeBandas(digitos, mult, tol) {
    const v = Number(digitos.map(c => COLORES.indexOf(c)).join('')) * MULT[mult];
    const t = TOL[tol];
    return { v, tol: t, min: v * (1 - t / 100), max: v * (1 + t / 100) };
  }
  function aBandas(v, n) {
    if (!(v >= 0.1 && v <= 99e9)) return null;
    const sig = n === 5 ? 3 : 2;
    let e = Math.floor(Math.log10(v) + 1e-9) - (sig - 1), d = Math.round(v / 10 ** e);
    if (d >= 10 ** sig) { d /= 10; e++; }
    const mult = e === -1 ? 'dorado' : e === -2 ? 'plateado' : COLORES[e];
    if (!mult) return null;
    return { bandas: [...String(d)].map(x => COLORES[x]).concat(mult, n === 5 ? 'marrón' : 'dorado'), v: d * 10 ** e };
  }

  const EIA96 = [100,102,105,107,110,113,115,118,121,124,127,130,133,137,140,143,147,150,154,158,162,165,169,174,178,182,187,191,196,200,205,210,215,221,226,232,237,243,249,255,261,267,274,280,287,294,301,309,316,324,332,340,348,357,365,374,383,392,402,412,422,432,442,453,464,475,487,499,511,523,536,549,562,576,590,604,619,634,649,665,681,698,715,732,750,768,787,806,825,845,866,887,909,931,953,976];
  const EIA_MULT = { Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1000, E: 10000, F: 100000 };
  function smd(cod) {
    const s = String(cod || '').trim().toUpperCase();
    if (/^0+$/.test(s)) return { v: 0, tipo: 'Puente (0 Ω): funciona como un cablecito' };
    if (/^\d*R\d*$/.test(s) && /\d/.test(s)) return { v: parseFloat(s.replace('R', '.')), tipo: 'La R hace de coma decimal' };
    if (/^\d{3,4}$/.test(s)) return { v: Number(s.slice(0, -1)) * 10 ** Number(s.slice(-1)), tipo: s.length === 3 ? '3 dígitos (normalmente 5 %)' : '4 dígitos (normalmente 1 %)' };
    if (/^\d{2}[A-Z]$/.test(s) && EIA_MULT[s[2]] && EIA96[+s.slice(0, 2) - 1]) return { v: EIA96[+s.slice(0, 2) - 1] * EIA_MULT[s[2]], tipo: 'EIA-96 (1 %)' };
    return { error: 'No reconozco ese código. Prueba con 103, 4702, 4R7 o 01C.' };
  }

  return {
    CABLES, TUBOS, ALIMENTACION, VE_INICIAL, E12, E24, COLORES, MULT, TOL, normalizaVE, caidaTension, eligeTubo,
    dimensionarVE, materialesVE, precioBase, suma, redondea, leeValor, bonito, comercial, ohm, led, divisor, divisorR2,
    USOS, circuito, materialesCircuito, convierte, motor, corrigeFP, revisaCable, llenaTubo, consumo, tableroGeneral, iluminacion, tierra, cortocircuito, solar, BREAKERS,
    paralelo, serie, astable555, mono555, rc, bateria, regulador, cableDC, fuente, leeBandas, aBandas, smd, vatios
  };
});
