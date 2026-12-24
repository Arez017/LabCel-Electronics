/* LabCel Electronics — herramientas de electricidad (nuevo en v2).
   Mismo formato que herramientas.js: id, titulo, uso, campos y calc(). */
(function () {
  'use strict';
  const C = window.Calc, b = C.bonito, val = C.leeValor;
  const dec = (n, d) => (Number.isFinite(n) ? String(C.redondea(n, d == null ? 1 : d)).replace('.', ',') : '—');
  const amp = n => dec(n, n < 10 ? 2 : 1) + ' A';
  const vat = n => (n >= 1000 ? dec(n / 1000, 2) + ' kW' : dec(n, 0) + ' W');
  const t = (k, label, def, extra) => Object.assign({ k, label, def }, extra);
  const TENSION = { mono: '220', bi: '230', tri: '380' };
  const red = def => [
    t('tipo', 'Alimentación', def, { opciones: [['mono', 'Monofásico (fase y neutro)'], ['bi', 'Bifásico (2 fases)'], ['tri', 'Trifásico']], cambia: x => ({ v: TENSION[x] }) }),
    t('v', 'Tensión (V)', TENSION[def])
  ];
  const MATERIAL = { opciones: [['cu', 'Cobre'], ['al', 'Aluminio']] };
  const CAIDA = { opciones: [['2', '2 %'], ['3', '3 %'], ['4', '4 %'], ['5', '5 %']] };
  const CALIBRE = { opciones: C.CABLES.cu.lista.map(c => [c.awg, c.awg + ' AWG (' + dec(c.com) + ' mm²)']) };
  const USOS = C.USOS; // CAMBIO v5: ahora vive en calculos.js
  const cableTxt = r => r.cable.awg + ' AWG';

  window.Electricidad = [
    {
      id: 'circuito', titulo: 'Cable y breaker', uso: 'Para ducha, cocina, tomas, luces o lo que sea.',
      campos: [
        t('uso', 'Qué vas a conectar', 'ducha', { opciones: Object.entries(USOS).map(([k, u]) => [k, u[0]]), cambia: x => ({ w: USOS[x][1], fp: USOS[x][2], cont: USOS[x][3] }) }),
        t('w', 'Potencia total (W)', '5400'), ...red('mono'), t('d', 'Distancia al tablero (m)', '15'), t('mat', 'Conductor', 'cu', MATERIAL), t('max', 'Caída permitida', '3', CAIDA),
        t('cont', '¿Trabaja más de 3 horas seguidas?', 'no', { opciones: [['no', 'No'], ['si', 'Sí (suma 25 % de margen)']] }), t('fp', 'Factor de potencia', '1')
      ],
      calc(d) {
        const u = USOS[d.uso];
        const r = C.circuito({ tipo: d.tipo, tension: val(d.v), w: val(d.w), fp: val(d.fp), distancia: val(d.d), material: d.mat, caidaMax: +d.max, continua: d.cont === 'si', minimos: { awg: u[4], breaker: u[5] } });
        if (r.error) return r;
        return {
          grande: cableTxt(r), etq: 'Cable de ' + r.mat.nombre.toLowerCase() + ', o ' + dec(r.cable.com) + ' mm²',
          filas: [['Breaker', r.alim.polos + 'P × ' + r.breaker + ' A'], ['Corriente', amp(r.p.corriente)], ['Tierra', r.pe.awg + ' AWG'], ['Caída', dec(r.dvPct, 2) + ' %'], ['Tubo', r.tubo.t], u[6] && ['Diferencial', r.diferencial ? r.alim.polos + 'P × ' + r.diferencial + ' A, 30 mA' : 'Consulta al fabricante']],
          nota: (r.escalado ? 'La distancia obligó a subir de ' + r.minimo.awg + ' a ' + r.cable.awg + ' AWG. ' : '') + (d.uso === 'ducha' ? 'La ducha va con circuito propio, tierra conectada y diferencial de 30 mA, sin excepción.' : ''),
          materiales: C.materialesCircuito(r, u[6])
        };
      }
    },
    {
      id: 'revisar', titulo: 'Revisar cable ya puesto', uso: 'Mira si la instalación que encontraste aguanta.',
      campos: [t('awg', 'Calibre que tiene', '12', CALIBRE), t('mat', 'Conductor', 'cu', MATERIAL), ...red('mono'), t('a', 'Corriente que va a pasar (A)', '20'), t('d', 'Distancia (m)', '20'), t('max', 'Caída permitida', '3', CAIDA)],
      calc(d) {
        const r = C.revisaCable({ tipo: d.tipo, v: val(d.v), material: d.mat, awg: d.awg, a: val(d.a), distancia: val(d.d), caidaMax: +d.max });
        if (r.error) return r;
        const bien = r.okA && r.okV;
        return {
          grande: bien ? 'Aguanta' : 'No aguanta', etq: 'Resultado',
          filas: [['Corriente máxima del cable', amp(r.iMax)], ['Breaker más grande que admite', r.breaker + ' A'], ['Caída', dec(r.pct, 2) + ' % (' + dec(r.dv, 2) + ' V)'], ['Distancia máxima', dec(r.dMax, 0) + ' m']],
          nota: !r.okA ? 'El cable se recalienta con esa corriente. Hay que cambiarlo por uno más grueso: poner un breaker mayor no lo arregla, es peligro de incendio.' : !r.okV ? 'No se quema, pero al final llega poco voltaje. Usa un calibre más grueso.' : 'Revisa también empalmes y borneras: ahí empiezan la mayoría de los calentones.', notaTipo: bien ? '' : !r.okA ? 'mal' : 'ojo'
        };
      }
    },
    {
      id: 'tablero', titulo: 'Breaker general', uso: 'Suma los equipos de la casa y dice cuánto pide todo junto.', lista: 'aparatos',
      campos: [...red('mono'), t('fs', 'Cuánto se usa a la vez', '60', { opciones: [['100', '100 % (todo prendido)'], ['80', '80 % (local o laboratorio)'], ['60', '60 % (casa)'], ['40', '40 % (casa grande)']] })],
      calc(d) {
        const r = C.tableroGeneral(d.lista, { tipo: d.tipo, v: val(d.v), fs: +d.fs, fp: 0.95 });
        return r.error ? r : { grande: r.breaker ? r.breaker + ' A' : 'Más de 200 A', etq: 'Breaker general, con 25 % de margen', filas: [['Potencia instalada', vat(r.total)], ['Demanda estimada', vat(r.demanda)], ['Corriente', amp(r.i)]], nota: 'El general no debe pasar de lo que aguanta el cable del medidor ni de lo contratado con la distribuidora.' };
      }
    },
    {
      id: 'factura', titulo: 'Consumo y factura', uso: 'Qué equipo se está comiendo la luz.', lista: 'aparatos',
      campos: [t('tar', 'Precio por kWh en Bs. (míralo en tu factura)', '')],
      calc(d) {
        const tar = d.tar.trim() ? val(d.tar) : 0;
        if (Number.isNaN(tar)) return { error: 'Escribe el precio solo con números, por ejemplo 0,90.' };
        const r = C.consumo(d.lista, tar);
        if (!(r.kwh > 0)) return { error: 'Agrega equipos con sus vatios y horas al día.' };
        return { grande: r.costo != null ? 'Bs. ' + r.costo.toFixed(2).replace('.', ',') : dec(r.kwh) + ' kWh', etq: r.costo != null ? 'Costo de energía al mes, sin cargos fijos ni impuestos' : 'Consumo al mes', filas: [['Consumo mensual', dec(r.kwh) + ' kWh'], ...r.top.map((x, i) => [(i + 1) + '. ' + (x.n || 'Equipo'), dec(x.kwh) + ' kWh (' + dec(x.kwh / r.kwh * 100, 0) + ' %)'])], nota: 'El refrigerador va con unas 8 h porque el motor prende y apaga.', notaTipo: '' };
      }
    },
    {
      id: 'convertir', titulo: 'W, A, HP y kVA', uso: 'Pasa de una unidad a las demás.',
      campos: [t('dato', 'Valor', '1500'), t('u', 'Unidad', 'W', { opciones: [['W', 'Vatios (W)'], ['A', 'Amperios (A)'], ['HP', 'Caballos (HP)'], ['VA', 'Voltamperios (VA)']] }), ...red('mono'), t('fp', 'Factor de potencia', '0.95')],
      calc(d) {
        const r = C.convierte({ tipo: d.tipo, v: val(d.v), fp: val(d.fp), dato: val(d.dato), unidad: d.u });
        if (r.error) return r;
        const x = { A: ['Corriente', amp(r.a)], W: ['Potencia', vat(r.w)], VA: ['Potencia aparente', dec(r.va / 1000, 2) + ' kVA'], HP: ['Caballos', dec(r.hp, 2) + ' HP'] }, pri = d.u === 'A' ? 'W' : 'A';
        return { grande: x[pri][1], etq: x[pri][0], filas: Object.keys(x).filter(k => k !== pri && k !== d.u).map(k => x[k]) };
      }
    },
    {
      id: 'motor', titulo: 'Arranque de motor', uso: 'Contactor, relé térmico, breaker y cable.',
      campos: [t('hp', 'Potencia (HP)', '3'), ...red('tri'), t('efi', 'Eficiencia (%)', '85'), t('fp', 'Factor de potencia', '0.85'), t('d', 'Distancia (m)', '15')],
      calc(d) {
        const m = C.motor({ tipo: d.tipo, v: val(d.v), hp: val(d.hp), efi: val(d.efi), fp: val(d.fp), distancia: val(d.d) });
        if (m.error) return m;
        return { grande: amp(m.i), etq: 'Corriente nominal aproximada', filas: [['Relé térmico, regulado a', amp(m.i)], ['Contactor AC-3', m.contactor ? m.contactor + ' A' : 'Más de 150 A'], ['Breaker curva D', (d.tipo === 'tri' ? 3 : 2) + 'P × ' + m.r.breaker + ' A'], ['Cable de cobre', cableTxt(m.r)], ['Pico al arrancar', '≈ ' + amp(m.arranque)]], nota: 'Si la placa del motor dice otra corriente, manda la placa.' };
      }
    },
    {
      id: 'fp', titulo: 'Factor de potencia', uso: 'Qué capacitor corrige la multa por reactiva.',
      campos: [t('kw', 'Potencia activa (kW)', '10'), t('a', 'Factor actual', '0.75'), t('q', 'Factor deseado', '0.95'), ...red('tri')],
      calc(d) {
        const r = C.corrigeFP({ tipo: d.tipo, v: val(d.v), kw: val(d.kw), fp1: val(d.a), fp2: val(d.q), hz: 50 });
        return r.error ? r : { grande: dec(r.kvar, 2) + ' kVAr', etq: 'Banco de capacitores', filas: [[d.tipo === 'tri' ? 'Por rama, en triángulo (50 Hz)' : 'Capacitor (50 Hz)', dec(r.c * 1e6, 1) + ' µF'], ['Corriente antes', amp(r.i1)], ['Corriente después', amp(r.i2)]], nota: 'Un capacitor queda cargado aunque cortes la luz. Descárgalo y mide antes de tocarlo.', notaTipo: 'mal' };
      }
    },
    {
      id: 'corto', titulo: 'Cortocircuito', uso: 'Cuántos kA debe aguantar el breaker.',
      campos: [t('kva', 'Transformador (kVA)', '100'), t('z', 'Impedancia de la placa (%)', '4'), ...red('tri'), t('awg', 'Cable de cobre hasta el tablero', '2', CALIBRE), t('d', 'Distancia al transformador (m)', '30')],
      calc(d) {
        const r = C.cortocircuito({ tipo: d.tipo, v: val(d.v), kva: val(d.kva), z: val(d.z), awg: d.awg, distancia: val(d.d) });
        return r.error ? r : { grande: dec(r.icc / 1000, 2) + ' kA', etq: 'Cortocircuito en tu tablero', filas: [['Poder de corte mínimo', r.corte ? r.corte + ' kA' : 'Más de 50 kA'], ['En bornes del transformador', dec(r.bornes / 1000, 2) + ' kA']], nota: 'Pide a la distribuidora los datos del transformador. En altura (más de 2.000 m) el breaker corta menos: consulta al fabricante.' };
      }
    },
    {
      id: 'tierra', titulo: 'Puesta a tierra', uso: 'Cuántas jabalinas hacen falta.',
      campos: [
        t('rho', 'Terreno', '100', { opciones: [['50', 'Arcilla húmeda (50 Ω·m)'], ['100', 'Tierra de cultivo (100 Ω·m)'], ['300', 'Arena húmeda (300 Ω·m)'], ['1000', 'Grava o rocoso (1.000 Ω·m)']] }),
        t('l', 'Largo de la jabalina (m)', '2.4'), t('d', 'Diámetro', '0.016', { opciones: [['0.0127', '1/2"'], ['0.016', '5/8"'], ['0.019', '3/4"']] }), t('n', 'Cantidad', '1', { opciones: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']] }), t('q', 'Resistencia que buscas (Ω)', '10')
      ],
      calc(d) {
        const q = val(d.q), datos = { rho: +d.rho, l: val(d.l), d: +d.d }, r = C.tierra(Object.assign({ n: +d.n }, datos));
        if (r.error || !(q > 0)) return { error: 'Revisa el largo y la resistencia que buscas.' };
        const n = [1, 2, 3, 4].find(x => C.tierra(Object.assign({ n: x }, datos)).r <= q);
        return { grande: b(r.r, 'Ω'), etq: 'Resistencia estimada', filas: [['Con una sola', b(r.una, 'Ω')], ['Para llegar a ' + b(q, 'Ω'), n ? n + (n === 1 ? ' jabalina' : ' jabalinas') : 'Más de 4, o tratar el terreno']], nota: 'Sepáralas al menos su propio largo. El terreno cambia mucho: el valor real se mide con telurómetro.', notaTipo: r.r <= q ? '' : 'ojo' };
      }
    },
    {
      id: 'tubo', titulo: 'Cables en un tubo', uso: 'Qué tubo comprar para que entren sin pelear.',
      campos: [t('a', 'Calibre 1', '12', CALIBRE), t('na', 'Cantidad', '3'), t('b', 'Calibre 2', '14', CALIBRE), t('nb', 'Cantidad', '4')],
      calc(d) {
        const na = val(d.na), nb = val(d.nb);
        if (Number.isNaN(na) || Number.isNaN(nb)) return { error: 'Escribe las cantidades con números (0 si no usas el segundo).' };
        const r = C.llenaTubo([[d.a, na], [d.b, nb]]);
        return r.error ? r : { grande: r.t, etq: 'Tubo PVC', filas: [['Cables', String(r.n)], ['Llenado', dec(r.llenado, 0) + ' % (máximo 40 %)']], nota: r.n > 4 ? 'Con más de 3 cables cargados en el mismo tubo se calientan entre ellos y soportan menos corriente. Reparte los circuitos.' : '' };
      }
    },
    {
      id: 'luces', titulo: 'Cuántos focos', uso: 'Para que el ambiente quede bien iluminado.',
      campos: [
        t('l', 'Largo (m)', '4'), t('a', 'Ancho (m)', '3'),
        t('lux', 'Ambiente', '200', { opciones: [['100', 'Pasillo (100 lux)'], ['150', 'Dormitorio (150 lux)'], ['200', 'Sala (200 lux)'], ['300', 'Cocina o tienda (300 lux)'], ['500', 'Oficina o aula (500 lux)'], ['1000', 'Mesa de reparación (1.000 lux)']] }),
        t('lm', 'Lúmenes de cada foco', '800'), t('w', 'Vatios de cada foco', '9')
      ],
      calc(d) {
        const r = C.iluminacion({ largo: val(d.l), ancho: val(d.a), lux: +d.lux, lm: val(d.lm), w: val(d.w) });
        return r.error ? r : { grande: r.n + (r.n === 1 ? ' foco' : ' focos'), etq: 'Para ' + dec(r.area) + ' m²', filas: [['Quedan', dec(r.luxReal, 0) + ' lux'], ['Consumo total', vat(r.w)]], nota: 'Los lúmenes salen en la caja del foco. Paredes oscuras piden un poco más.', notaTipo: '' };
      }
    },
    {
      id: 'solar', titulo: 'Panel solar con baterías', uso: 'Tamaño inicial de un sistema aislado.',
      campos: [
        t('kwh', 'Consumo al día (kWh)', '2'), t('hsp', 'Horas de sol pico', '5'), t('p', 'Panel (W)', '450'), t('vb', 'Baterías', '24', { opciones: [['12', '12 V'], ['24', '24 V'], ['48', '48 V']] }),
        t('dias', 'Días sin sol', '1'), t('dod', 'Tipo de batería', '80', { opciones: [['50', 'Plomo, gel o AGM (usa 50 %)'], ['80', 'Litio LiFePO4 (usa 80 %)']] })
      ],
      calc(d) {
        const r = C.solar({ kwh: val(d.kwh), hsp: val(d.hsp), panel: val(d.p), vb: +d.vb, dias: val(d.dias), dod: +d.dod });
        return r.error ? r : { grande: r.n + (r.n === 1 ? ' panel' : ' paneles'), etq: 'De ' + dec(val(d.p), 0) + ' W cada uno', filas: [['Potencia solar', vat(r.wp)], ['Banco de baterías', dec(r.ah, 0) + ' Ah a ' + d.vb + ' V'], ['Controlador de al menos', amp(r.ctrl)]], nota: 'Usa las horas de sol del peor mes de tu zona, no el promedio del año.' };
      }
    },
    {
      id: 'tabla', titulo: 'Tabla AWG y mm²', uso: 'Para no estar buscando en internet.',
      campos: [t('m', 'Conductor', 'cu', MATERIAL)],
      calc(d) {
        const l = C.CABLES[d.m].lista;
        return { grande: C.CABLES[d.m].nombre, etq: 'mm² comercial, corriente y breaker máximo', filas: l.map(c => [c.awg + ' AWG', dec(c.com) + ' mm² · ' + c.iz + ' A · breaker ' + C.BREAKERS.filter(x => x <= Math.min(c.iz, c.lim || 999)).pop() + ' A']), nota: 'A 75 °C, hasta 3 cables cargados por tubo y 30 °C de ambiente.', notaTipo: '' };
      }
    }
  ];
})();
