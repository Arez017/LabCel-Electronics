/* LabCel Electronics — herramientas de electrónica.
   Para agregar otra: suma un objeto a la lista con id, titulo, campos y calc(). */
(function () {
  'use strict';
  const C = window.Calc, b = C.bonito, val = C.leeValor;
  const dec = (n, d) => (Number.isFinite(n) ? String(C.redondea(n, d == null ? 1 : d)).replace('.', ',') : '—');
  const watts = w => (w ? ({ 0.25: '1/4', 0.5: '1/2' }[w] || w) + ' W' : 'más de 10 W');
  const TINTA = { negro: '#1b1b1b', 'marrón': '#7a4420', rojo: '#cf2a27', naranja: '#ef7d1a', amarillo: '#f2cf1d', verde: '#2a9146', azul: '#2459c9', violeta: '#7f45b5', gris: '#8b9299', blanco: '#ffffff', dorado: '#c69a2e', plateado: '#c3c8cd' };

  window.TINTAS = TINTA; // CAMBIO v3: la protoboard pinta las mismas franjas

  function dibujaR(bandas) {
    const x = bandas.length === 5 ? [82, 106, 130, 154, 196] : [84, 114, 144, 192];
    return '<svg class="res-svg" viewBox="0 0 280 80" role="img" aria-label="Resistencia: ' + bandas.join(', ') + '">' +
      '<path d="M0 40H280" stroke="#9aa5af" stroke-width="5"/>' +
      '<path d="M58 40c0-18 6-24 20-24 10 0 12 5 22 5h80c10 0 12-5 22-5 14 0 20 6 20 24s-6 24-20 24c-10 0-12-5-22-5h-80c-10 0-12 5-22 5-14 0-20-6-20-24z" fill="#e5cfa4" stroke="#b79a66"/>' +
      bandas.map((c, i) => { const borde = x[i] < 98 || x[i] > 182; return '<rect x="' + x[i] + '" y="' + (borde ? 17.5 : 21.5) + '" width="13" height="' + (borde ? 45 : 37) + '" fill="' + TINTA[c] + '" stroke="#0003"/>'; }).join('') + '</svg>';
  }
  const filasBandas = v => { const x = C.aBandas(v, 4); return x ? { svg: dibujaR(x.bandas), fila: ['Colores', x.bandas.join(' · ')] } : null; };
  const err = m => ({ error: m });
  const t = (k, label, def, extra) => Object.assign({ k, label, def }, extra);
  const colores = l => l.map(c => [c, c[0].toUpperCase() + c.slice(1)]);

  window.Herramientas = [
    {
      id: 'led', titulo: 'Resistencia para LED', uso: 'Para que el LED prenda bien y no se queme.',
      campos: [
        t('vs', 'Voltaje de la fuente', '5'),
        t('vf', 'Color del LED', '2', { opciones: [['2', 'Rojo (2,0 V)'], ['2.1', 'Amarillo (2,1 V)'], ['2.2', 'Verde común (2,2 V)'], ['3.1', 'Verde brillante (3,1 V)'], ['3.2', 'Azul o blanco (3,2 V)'], ['1.2', 'Infrarrojo (1,2 V)']] }),
        t('i', 'Corriente deseada', '15mA'), t('n', 'LED en serie', '1')
      ],
      calc(d) {
        const r = C.led({ vs: val(d.vs), vf: +d.vf, i: val(d.i), serie: val(d.n) });
        if (r.error) return r;
        const x = filasBandas(r.r);
        return {
          grande: b(r.r, 'Ω'), etq: 'Resistencia comercial que debes comprar', svg: x && x.svg,
          filas: [x && x.fila, ['Valor exacto', b(r.ideal, 'Ω')], ['Corriente real', b(r.iReal, 'A')], ['Potencia mínima', watts(r.w)]],
          nota: r.iReal > 0.02 ? 'Pasa de 20 mA: es demasiado para un pin de Arduino. Usa un transistor.' : ''
        };
      }
    },
    {
      id: 'ohm', titulo: 'Ley de Ohm', uso: 'Llena dos casillas y salen las otras dos.',
      campos: [t('v', 'Voltaje (V)', '12'), t('i', 'Corriente (A)', ''), t('r', 'Resistencia (Ω)', '220'), t('p', 'Potencia (W)', '')],
      calc(d) {
        const dados = {};
        for (const k of ['v', 'i', 'r', 'p']) if (d[k].trim()) { dados[k] = val(d[k]); if (!(dados[k] > 0)) return err('No entiendo «' + d[k] + '».'); }
        const r = C.ohm(dados);
        if (r.error) return r;
        const uni = { v: ['Voltaje', 'V'], i: ['Corriente', 'A'], r: ['Resistencia', 'Ω'], p: ['Potencia', 'W'] };
        const [a, z] = ['i', 'v', 'r', 'p'].filter(k => !(k in dados));
        return { grande: b(r[a], uni[a][1]), etq: uni[a][0], filas: [[uni[z][0], b(r[z], uni[z][1])], ['Resistencia de al menos', watts(C.vatios(r.p))]] };
      }
    },
    {
      id: 'divisor', titulo: 'Divisor de voltaje', uso: 'Baja una señal, por ejemplo de 5 V a 3,3 V para el RX del HC-05.',
      campos: [t('vin', 'Voltaje de entrada', '5'), t('r1', 'R1 (de la entrada a la salida)', '1k'), t('r2', 'R2 (de la salida a GND)', '2k'), t('q', 'Voltaje que quiero (opcional)', '3.3'), t('c', 'Carga conectada en Ω (opcional)', '')],
      calc(d) {
        const vin = val(d.vin), r1 = val(d.r1), c = d.c.trim() ? val(d.c) : 0;
        if (Number.isNaN(c)) return err('No entiendo la carga «' + d.c + '».');
        const r = C.divisor({ vin, r1, r2: val(d.r2), carga: c });
        if (r.error) return r;
        const ideal = C.divisorR2(vin, r1, val(d.q)), com = C.comercial(ideal, C.E24, 'cerca');
        const filas = [['Corriente que gasta', b(r.i, 'A')]];
        if (c) filas.unshift(['Sin la carga', b(r.sinCarga, 'V')]);
        if (ideal > 0) filas.push(['Para ' + b(val(d.q), 'V') + ', usa R2 de', b(com, 'Ω') + ' → ' + b(C.divisor({ vin, r1, r2: com, carga: c }).vout, 'V')]);
        return { grande: b(r.vout, 'V'), etq: 'Voltaje de salida', filas, nota: 'Sirve para señales. Para alimentar un módulo usa un regulador.' };
      }
    },
    {
      id: 'colores', titulo: 'Leer colores de resistencia', uso: 'Elige las franjas en orden.',
      campos: [
        t('n', 'Franjas', '4', { opciones: [['4', '4 franjas'], ['5', '5 franjas']] }),
        t('a', 'Primera', 'amarillo', { opciones: colores(C.COLORES) }), t('b', 'Segunda', 'violeta', { opciones: colores(C.COLORES) }),
        t('c', 'Tercera', 'negro', { opciones: colores(C.COLORES), si: d => d.n === '5' }),
        t('m', 'Multiplicador', 'rojo', { opciones: colores(C.COLORES.concat('dorado', 'plateado')) }), t('t', 'Tolerancia', 'dorado', { opciones: Object.keys(C.TOL).map(c => [c, c[0].toUpperCase() + c.slice(1) + ' (±' + String(C.TOL[c]).replace('.', ',') + ' %)']) })
      ],
      calc(d) {
        const dig = d.n === '5' ? [d.a, d.b, d.c] : [d.a, d.b], r = C.leeBandas(dig, d.m, d.t);
        return { grande: b(r.v, 'Ω'), etq: 'Tolerancia ±' + String(r.tol).replace('.', ',') + ' %', svg: dibujaR(dig.concat(d.m, d.t)), filas: [['Mide entre', b(r.min, 'Ω') + ' y ' + b(r.max, 'Ω')]] };
      }
    },
    {
      id: 'valor-color', titulo: 'De valor a colores', uso: 'Escribe el valor y busca esas franjas en tu caja.',
      campos: [t('v', 'Resistencia', '10k')],
      calc(d) {
        const v = val(d.v), a = C.aBandas(v, 4), z = C.aBandas(v, 5);
        if (!a || !z) return err('Escribe un valor entre 0,1 Ω y 99 GΩ, por ejemplo 4k7.');
        const cerca = C.comercial(v, C.E24, 'cerca');
        return { grande: a.bandas.join(' · '), etq: '4 franjas (±5 %)', svg: dibujaR(a.bandas), filas: [['5 franjas (±1 %)', z.bandas.join(' · ')], Math.abs(cerca / v - 1) > 1e-6 && ['Comercial más cercana', b(cerca, 'Ω')]] };
      }
    },
    {
      id: 'smd', titulo: 'Código SMD', uso: 'Para las resistencias de placa de celulares y laptops.',
      campos: [t('c', 'Código impreso', '103')],
      calc(d) { const r = C.smd(d.c); return r.error ? r : { grande: b(r.v, 'Ω'), etq: r.tipo, filas: [], nota: 'Los capacitores SMD casi nunca traen código: esos hay que medirlos.' }; }
    },
    {
      id: 'sp', titulo: 'Serie y paralelo', uso: 'Separa los valores con un espacio.',
      campos: [t('q', 'Componente', 'r', { opciones: [['r', 'Resistencias'], ['c', 'Capacitores']] }), t('l', 'Valores', '1k 2k2 470')],
      calc(d) {
        const l = d.l.trim().split(/[\s;+]+/).filter(Boolean).map(val), u = d.q === 'c' ? 'F' : 'Ω';
        if (!l.length || !l.every(x => x > 0)) return err('Escribe los valores separados por espacios: 1k 2k2 470.');
        const s = C.serie(l), p = C.paralelo(l), [enS, enP] = d.q === 'c' ? [p, s] : [s, p]; // los capacitores van al revés
        return { grande: b(enP, u), etq: 'En paralelo', filas: [['En serie', b(enS, u)], ['Componentes', String(l.length)]] };
      }
    },
    {
      id: '555', titulo: 'Timer 555', uso: 'Parpadeos, pitidos y retardos.',
      campos: [t('q', 'Modo', 'a', { opciones: [['a', 'Astable (parpadea solo)'], ['m', 'Monoestable (un pulso)']] }), t('r1', 'R1', '1k'), t('r2', 'R2', '10k', { si: d => d.q === 'a' }), t('c', 'Capacitor', '10uF')],
      calc(d) {
        const r1 = val(d.r1), c = val(d.c);
        if (!(r1 > 0 && c > 0)) return err('Revisa R1 y el capacitor (ejemplo: 10uF).');
        if (d.q === 'm') return { grande: b(C.mono555(r1, c), 's'), etq: 'Duración del pulso', filas: [] };
        const r = C.astable555({ r1, r2: val(d.r2), c });
        return r.error ? r : { grande: b(r.f, 'Hz'), etq: 'Frecuencia', filas: [['Encendido', b(r.alto, 's')], ['Apagado', b(r.bajo, 's')], ['Ciclo de trabajo', dec(r.duty) + ' %']] };
      }
    },
    {
      id: 'rc', titulo: 'Filtro y retardo RC', uso: 'Antirrebote de botones, filtros y retardos.',
      campos: [t('r', 'Resistencia', '10k'), t('c', 'Capacitor', '100nF')],
      calc(d) {
        const r = C.rc(val(d.r), val(d.c));
        return r.tau > 0 ? { grande: b(r.tau, 's'), etq: 'Constante de tiempo (carga al 63 %)', filas: [['Carga casi completa', b(r.lleno, 's')], ['Frecuencia de corte', b(r.fc, 'Hz')]] } : err('Revisa los valores (ejemplo: 10k y 100nF).');
      }
    },
    {
      id: 'fuente', titulo: 'Qué fuente necesito', uso: 'Suma lo que gasta cada cosa y elige el adaptador.', lista: 'consumos', // CAMBIO v2: lista reutilizable
      campos: [],
      calc(d) {
        const r = C.fuente(d.lista);
        if (!(r.ma > 0)) return err('Agrega al menos un componente con su consumo.');
        return { grande: r.a ? b(r.a, 'A') : 'Más de 40 A', etq: 'Fuente recomendada, con 30 % de margen', filas: [['Consumo total', b(r.ma / 1000, 'A')], ['Con margen', b(r.conMargen, 'A')]], nota: 'Los consumos son aproximados: mira la hoja de datos de tu módulo. Todos deben trabajar al mismo voltaje. Servos y motores van con fuente aparte, uniendo los GND.' };
      }
    },
    {
      id: 'bateria', titulo: 'Duración de batería', uso: 'Cuántas horas aguanta tu proyecto.',
      campos: [t('mah', 'Capacidad (mAh)', '2000'), t('ma', 'Consumo (mA)', '120'), t('u', 'Parte aprovechable', '80', { opciones: [['90', '90 % (celda nueva)'], ['80', '80 % (normal)'], ['60', '60 % (con elevador o usada)']] })],
      calc(d) {
        const mah = val(d.mah), ma = val(d.ma);
        if (!(mah > 0 && ma > 0)) return err('Escribe solo números: 2000 y 120.');
        const h = C.bateria({ mah, ma, util: +d.u });
        return { grande: h >= 48 ? dec(h / 24) + ' días' : h >= 1 ? dec(h) + ' h' : dec(h * 60, 0) + ' min', etq: 'Duración aproximada', filas: [['En horas', dec(h) + ' h']] };
      }
    },
    {
      id: 'regulador', titulo: 'Calor en un 7805', uso: 'Mira si el regulador necesita disipador.',
      campos: [t('vin', 'Voltaje de entrada', '12'), t('vout', 'Salida', '5', { opciones: [['5', '7805 (5 V)'], ['9', '7809 (9 V)'], ['12', '7812 (12 V)']] }), t('i', 'Corriente', '200mA'), t('ta', 'Temperatura del ambiente (°C)', '25')],
      calc(d) {
        const ta = val(d.ta);
        if (Number.isNaN(ta)) return err('Revisa la temperatura.');
        const r = C.regulador({ vin: val(d.vin), vout: +d.vout, i: val(d.i), ta });
        if (r.error) return r;
        const nota = r.tj > 125 ? ['Sin disipador se corta por calor. Ponle disipador o usa un step-down (LM2596).', 'mal'] : r.tj > 90 ? ['Va a quemar al tocarlo. Mejor con disipador.', 'ojo'] : ['Aguanta sin disipador.', ''];
        return { grande: dec(r.tj, 0) + ' °C', etq: 'Temperatura interna, sin disipador', filas: [['Se pierde en calor', b(r.p, 'W')], ['Máximo sin disipador', b(Math.max(0, r.iMax), 'A')], ['Eficiencia', dec(r.efi, 0) + ' %']], nota: nota[0], notaTipo: nota[1] };
      }
    },
    {
      id: 'cable-dc', titulo: 'Cable para 5, 12 y 24 V', uso: 'Tiras LED, cámaras y maquetas.',
      campos: [t('v', 'Voltaje', '12'), t('i', 'Corriente', '2'), t('l', 'Distancia, solo ida (m)', '10'), t('m', 'Caída permitida', '5', { opciones: [['3', '3 %'], ['5', '5 %'], ['10', '10 %']] })],
      calc(d) {
        const r = C.cableDC({ v: val(d.v), i: val(d.i), l: val(d.l), max: +d.m });
        return r.error ? r : { grande: r.awg + ' AWG', etq: 'Cable de cobre, o más grueso', filas: [['Llega al final', b(r.llega, 'V')], ['Se pierde', b(r.dv, 'V') + ' (' + dec(r.pct) + ' %)']] };
      }
    }
  ];
  // CAMBIO v2: listas editables que comparten las herramientas. El primer campo es el nombre.
  window.Listas = {
    consumos: {
      cols: [['n', 'Componente'], ['cant', 'Cant.'], ['ma', 'mA c/u']],
      inicio: [{ n: 'Arduino Mega', cant: 1, ma: 70 }, { n: 'HC-05', cant: 1, ma: 40 }, { n: 'LED', cant: 36, ma: 15 }],
      rapidos: [['Arduino Uno', 50], ['Arduino Mega', 70], ['ESP32 con WiFi', 250], ['HC-05', 40], ['LED', 15], ['Ultrasónico HC-SR04', 15], ['Buzzer', 30], ['Relé (1 canal)', 75], ['Servo SG90', 650], ['Pantalla LCD 16x2', 30]]
    },
    aparatos: {
      cols: [['n', 'Equipo'], ['cant', 'Cant.'], ['w', 'W c/u'], ['h', 'h/día']],
      inicio: [{ n: 'Foco LED', cant: 8, w: 9, h: 5 }, { n: 'Refrigerador', cant: 1, w: 150, h: 8 }, { n: 'Ducha eléctrica', cant: 1, w: 5400, h: 0.5 }, { n: 'Televisor', cant: 1, w: 100, h: 5 }],
      rapidos: [['Foco LED', 9, 5], ['Ducha eléctrica', 5400, 0.5], ['Refrigerador', 150, 8], ['Televisor', 100, 5], ['Laptop', 65, 6], ['PC de escritorio', 300, 6], ['Cargador de celular', 20, 3], ['Microondas', 1200, 0.3], ['Hervidor', 1800, 0.3], ['Hornilla eléctrica', 1500, 1], ['Horno eléctrico', 2000, 0.5], ['Lavadora', 500, 0.7], ['Plancha', 1200, 0.3], ['Estufa eléctrica', 1500, 4], ['Cautín o estación', 60, 4], ['Router', 10, 24]]
    }
  };
})();
