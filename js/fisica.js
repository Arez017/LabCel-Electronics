/* Egrez — física: unidades y fórmulas que se despejan solas (nuevo en v7).
   Casi todas las fórmulas son productos: E = P·t se guarda como E¹·P⁻¹·t⁻¹ = 1 y de ahí sale cualquier despeje.
   Las demás llevan sus despejes escritos en `r`. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Fisica = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PI = Math.PI;
  // tipo: [nombre, dimensiones [kg, m, s, A, K, mol], unidades [símbolo, valor en unidad base, desplazamiento]]
  const UNIDADES = {
    energia: ['Energía', [1, 2, -2], [['J', 1], ['kJ', 1e3], ['MJ', 1e6], ['Wh', 3600], ['kWh', 3.6e6], ['cal', 4.184], ['kcal', 4184], ['eV', 1.602176634e-19]]],
    potencia: ['Potencia', [1, 2, -3], [['W', 1], ['mW', 1e-3], ['kW', 1e3], ['MW', 1e6], ['HP', 745.7]]],
    tiempo: ['Tiempo', [0, 0, 1], [['s', 1], ['ms', 1e-3], ['min', 60], ['h', 3600], ['días', 86400]]],
    longitud: ['Longitud', [0, 1], [['m', 1], ['mm', 1e-3], ['cm', 1e-2], ['km', 1e3], ['pulg', 0.0254], ['nm', 1e-9]]],
    masa: ['Masa', [1], [['kg', 1], ['g', 1e-3], ['t', 1e3], ['lb', 0.45359237]]],
    fuerza: ['Fuerza', [1, 1, -2], [['N', 1], ['kN', 1e3], ['kgf', 9.80665]]],
    velocidad: ['Velocidad', [0, 1, -1], [['m/s', 1], ['km/h', 1 / 3.6]]],
    aceleracion: ['Aceleración', [0, 1, -2], [['m/s²', 1]]],
    area: ['Área', [0, 2], [['m²', 1], ['cm²', 1e-4], ['mm²', 1e-6]]],
    volumen: ['Volumen', [0, 3], [['m³', 1], ['L', 1e-3], ['mL', 1e-6]]],
    densidad: ['Densidad', [1, -3], [['kg/m³', 1], ['g/cm³', 1e3]]],
    presion: ['Presión', [1, -1, -2], [['Pa', 1], ['kPa', 1e3], ['bar', 1e5], ['atm', 101325], ['psi', 6894.757]]],
    caudal: ['Caudal', [0, 3, -1], [['m³/s', 1], ['L/s', 1e-3], ['L/min', 1e-3 / 60]]],
    torque: ['Torque', [1, 2, -2], [['N·m', 1], ['kgf·cm', 0.0980665]]],
    giro: ['Velocidad de giro', [0, 0, -1], [['rad/s', 1], ['rpm', 2 * PI / 60]]],
    voltaje: ['Voltaje', [1, 2, -3, -1], [['V', 1], ['mV', 1e-3], ['kV', 1e3]]],
    corriente: ['Corriente', [0, 0, 0, 1], [['A', 1], ['mA', 1e-3], ['µA', 1e-6]]],
    resistencia: ['Resistencia', [1, 2, -3, -2], [['Ω', 1], ['kΩ', 1e3], ['MΩ', 1e6], ['mΩ', 1e-3]]],
    carga: ['Carga eléctrica', [0, 0, 1, 1], [['C', 1], ['µC', 1e-6], ['nC', 1e-9], ['mAh', 3.6], ['Ah', 3600]]],
    capacidad: ['Capacitancia', [-1, -2, 4, 2], [['F', 1], ['µF', 1e-6], ['nF', 1e-9], ['pF', 1e-12]]],
    inductancia: ['Inductancia', [1, 2, -2, -2], [['H', 1], ['mH', 1e-3], ['µH', 1e-6]]],
    frecuencia: ['Frecuencia', [0, 0, -1], [['Hz', 1], ['kHz', 1e3], ['MHz', 1e6], ['GHz', 1e9], ['THz', 1e12]]],
    iman: ['Campo magnético', [1, 0, -2, -1], [['T', 1], ['mT', 1e-3], ['µT', 1e-6], ['G', 1e-4]]],
    campo: ['Campo eléctrico', [1, 1, -3, -1], [['N/C', 1], ['kV/m', 1e3]]],
    temp: ['Temperatura', [0, 0, 0, 0, 1], [['°C', 1], ['°F', 5 / 9, -160 / 9], ['K', 1, -273.15]]],
    dt: ['Cambio de temperatura', [0, 0, 0, 0, 1], [['°C', 1], ['°F', 5 / 9]]],
    kelvin: ['Temperatura absoluta', [0, 0, 0, 0, 1], [['K', 1], ['°C', 1, 273.15]]],
    calorEsp: ['Calor específico', [0, 2, -2, 0, -1], [['J/(kg·°C)', 1]]], latente: ['Calor latente', [0, 2, -2], [['kJ/kg', 1e3]]], conduc: ['Conductividad térmica', [1, 1, -3, 0, -1], [['W/(m·°C)', 1]]],
    alfa: ['Coeficiente', [0, 0, 0, 0, -1], [['1/°C', 1]]], resistividad: ['Resistividad', [1, 3, -3, -2], [['Ω·mm²/m', 1e-6], ['Ω·m', 1]]], resorte: ['Rigidez', [1, 0, -2], [['N/m', 1]]],
    impulso: ['Cantidad de movimiento', [1, 1, -1], [['kg·m/s', 1]]], intensidad: ['Intensidad', [1, 0, -3], [['W/m²', 1]]], moles: ['Cantidad de gas', [0, 0, 0, 0, 0, 1], [['mol', 1]]],
    precio: ['Precio de la energía', [-1, -2, 2], [['Bs/kWh', 1 / 3.6e6]]], dinero: ['Dinero', [], [['Bs', 1]]], angulo: ['Ángulo', [], [['°', 1]]], pct: ['Porcentaje', [], [['%', 0.01]]], num: ['Número', [], [['', 1]]], db: ['Nivel de sonido', [], [['dB', 1]]], va: ['Potencia aparente', [1, 2, -3], [['VA', 1], ['kVA', 1e3]]]
  };
  const base = (x, tipo, u) => { const q = UNIDADES[tipo][2][u]; return x * q[1] + (q[2] || 0); };
  const desde = (x, tipo, u) => { const q = UNIDADES[tipo][2][u]; return (x - (q[2] || 0)) / q[1]; };

  const GRUPOS = { energia: 'Energía y potencia', electricidad: 'Electricidad', alterna: 'Corriente alterna', campos: 'Carga, imanes y bobinas', movimiento: 'Movimiento', fuerza: 'Fuerza y máquinas', calor: 'Calor', fluidos: 'Líquidos y gases', ondas: 'Ondas, sonido y luz' };
  const G = ['g', 'Gravedad', 'aceleracion', 9.81], RAD = PI / 180;
  // e: exponentes · n y d: constante arriba y abajo [valor, texto] · dim: dimensiones de la constante · v: [símbolo, nombre, tipo, ejemplo, unidad]
  const f = (id, g, nombre, ver, idea, v, x) => Object.assign({ id, g, nombre, ver, idea, v: v.map(q => ({ k: q[0], n: q[1], t: q[2], x: q[3], u: q[4] || 0, max: q[5] })) }, x);
  const FORMULAS = [
    // ── Energía y potencia
    f('energia', 'energia', 'Energía que se gasta', 'E = P · t', 'Los watts son qué tan rápido gastas; los joules, cuánto gastaste en total. Es como el caño: watts es el chorro, joules el agua que juntaste en el balde.', [['E', 'Energía', 'energia', 216000], ['P', 'Potencia', 'potencia', 60], ['t', 'Tiempo', 'tiempo', 1, 3]], { e: { E: 1, P: -1, t: -1 } }),
    f('trabajo', 'energia', 'Trabajo de una fuerza', 'W = F · d · cos θ', 'Empujar algo gasta energía solo si se mueve. Empujar una pared cansa, pero su trabajo es cero.', [['W', 'Trabajo', 'energia', 100], ['F', 'Fuerza', 'fuerza', 50], ['d', 'Distancia', 'longitud', 2], ['θ', 'Ángulo con el movimiento', 'angulo', 0, 0, 89.9]], {
      r: { W: ['{F} · {d} · cos {θ}', o => o.F * o.d * Math.cos(o.θ * RAD)], F: ['{W} ÷ ({d} · cos {θ})', o => o.W / (o.d * Math.cos(o.θ * RAD))], d: ['{W} ÷ ({F} · cos {θ})', o => o.W / (o.F * Math.cos(o.θ * RAD))], θ: ['arccos({W} ÷ ({F} · {d}))', o => Math.acos(o.W / (o.F * o.d)) / RAD] } }),
    f('cinetica', 'energia', 'Energía cinética', 'Ec = ½ · m · v²', 'La energía de lo que se mueve. Si vas al doble de velocidad, el golpe tiene cuatro veces más energía.', [['Ec', 'Energía cinética', 'energia', 100], ['m', 'Masa', 'masa', 70], ['v', 'Velocidad', 'velocidad', 36, 1]], { e: { Ec: 1, m: -1, v: -2 }, d: [2, '2'] }),
    f('potencial', 'energia', 'Energía potencial', 'Ep = m · g · h', 'La energía guardada por estar alto. Una maceta en el balcón ya la tiene; si cae, la suelta.', [['Ep', 'Energía potencial', 'energia', 100], ['m', 'Masa', 'masa', 70], G, ['h', 'Altura', 'longitud', 10]], { e: { Ep: 1, m: -1, g: -1, h: -1 } }),
    f('elastica', 'energia', 'Energía de un resorte', 'E = ½ · k · x²', 'Lo que guarda una liga estirada antes de soltarla.', [['E', 'Energía', 'energia', 1], ['k', 'Rigidez', 'resorte', 200], ['x', 'Cuánto se estira', 'longitud', 10, 2]], { e: { E: 1, k: -1, x: -2 }, d: [2, '2'] }),
    f('potmec', 'energia', 'Potencia con fuerza y velocidad', 'P = F · v', 'Subir un gas al tercer piso cansa igual en joules; subirlo corriendo pide más watts.', [['P', 'Potencia', 'potencia', 500], ['F', 'Fuerza', 'fuerza', 250], ['v', 'Velocidad', 'velocidad', 2]], { e: { P: 1, F: -1, v: -1 } }),
    f('eficiencia', 'energia', 'Eficiencia', 'η = Psale ÷ Pentra', 'De lo que pagas, cuánto se vuelve útil. El resto casi siempre se va en calor.', [['η', 'Eficiencia', 'pct', 85, 0, 100], ['Psale', 'Potencia útil', 'potencia', 850], ['Pentra', 'Potencia que consume', 'potencia', 1000]], { e: { η: 1, Psale: -1, Pentra: 1 } }),
    f('costo', 'energia', 'Cuánto cuesta', 'Costo = E × precio', 'La factura cobra kWh, que son joules en paquetes grandes: 1 kWh = 3.600.000 J.', [['Costo', 'Costo', 'dinero', 10], ['E', 'Energía', 'energia', 50, 4], ['precio', 'Precio por kWh', 'precio', 0.9]], { e: { Costo: 1, E: -1, precio: -1 } }),
    f('masaenergia', 'energia', 'Masa y energía', 'E = m · c²', 'La materia es energía guardada, y muchísima: un gramo daría 25 millones de kWh.', [['E', 'Energía', 'energia', 9e13], ['m', 'Masa', 'masa', 1, 1]], { e: { E: 1, m: -1 }, n: [299792458 ** 2, 'c²'], cte: 'c es la velocidad de la luz: 299.792.458 m/s', dim: [0, 2, -2] }),
    // ── Electricidad
    f('ohm', 'electricidad', 'Ley de Ohm', 'V = I · R', 'El voltaje empuja, la resistencia frena y la corriente es lo que logra pasar.', [['V', 'Voltaje', 'voltaje', 12], ['I', 'Corriente', 'corriente', 0.5], ['R', 'Resistencia', 'resistencia', 24]], { e: { V: 1, I: -1, R: -1 } }),
    f('potencia', 'electricidad', 'Potencia eléctrica', 'P = V · I', 'Watts es empuje por caudal. Con más voltaje necesitas menos corriente para el mismo trabajo.', [['P', 'Potencia', 'potencia', 1100], ['V', 'Voltaje', 'voltaje', 220], ['I', 'Corriente', 'corriente', 5]], { e: { P: 1, V: -1, I: -1 } }),
    f('potir', 'electricidad', 'Calor en un cable', 'P = I² · R', 'Con el doble de corriente, el cable se calienta cuatro veces más. Por eso se queman los cables delgados.', [['P', 'Potencia en calor', 'potencia', 40], ['I', 'Corriente', 'corriente', 20], ['R', 'Resistencia', 'resistencia', 0.1]], { e: { P: 1, I: -2, R: -1 } }),
    f('potvr', 'electricidad', 'Potencia de una resistencia', 'P = V² ÷ R', 'Una hornilla de 220 V enchufada a 110 V no calienta la mitad, sino la cuarta parte.', [['P', 'Potencia', 'potencia', 1000], ['V', 'Voltaje', 'voltaje', 220], ['R', 'Resistencia', 'resistencia', 48.4]], { e: { P: 1, V: -2, R: 1 } }),
    f('joule', 'electricidad', 'Efecto Joule', 'E = I² · R · t', 'La energía que se vuelve calor cuando pasa corriente. Así funcionan la ducha, la plancha y el cautín.', [['E', 'Calor producido', 'energia', 100], ['I', 'Corriente', 'corriente', 2], ['R', 'Resistencia', 'resistencia', 10], ['t', 'Tiempo', 'tiempo', 5, 2]], { e: { E: 1, I: -2, R: -1, t: -1 } }),
    f('carga', 'electricidad', 'Carga eléctrica', 'Q = I · t', 'Cuánta electricidad pasó. Los mAh de una batería son esto mismo.', [['Q', 'Carga', 'carga', 2000, 3], ['I', 'Corriente', 'corriente', 500, 1], ['t', 'Tiempo', 'tiempo', 4, 3]], { e: { Q: 1, I: -1, t: -1 } }),
    f('volt', 'electricidad', 'Qué es un volt', 'V = E ÷ Q', 'Un volt es un joule por cada coulomb: cuánta energía lleva cada paquete de carga.', [['V', 'Voltaje', 'voltaje', 12], ['E', 'Energía', 'energia', 120], ['Q', 'Carga', 'carga', 10]], { e: { V: 1, E: -1, Q: 1 } }),
    f('bateria', 'electricidad', 'Energía de una batería', 'E = V · Q', 'Los mAh solos engañan: 5.000 mAh a 3,85 V guardan más que 5.000 mAh a 1,2 V.', [['E', 'Energía', 'energia', 19.25, 3], ['V', 'Voltaje', 'voltaje', 3.85], ['Q', 'Capacidad', 'carga', 5000, 3]], { e: { E: 1, V: -1, Q: -1 } }),
    f('resistividad', 'electricidad', 'Resistencia de un cable', 'R = ρ · L ÷ A', 'Cable largo y delgado, más resistencia. Como tomar jugo con una bombilla larga y finita.', [['R', 'Resistencia', 'resistencia', 0.344], ['ρ', 'Resistividad (cobre 0,0172)', 'resistividad', 0.0172], ['L', 'Largo', 'longitud', 50], ['A', 'Sección', 'area', 2.5, 2]], { e: { R: 1, ρ: -1, L: -1, A: 1 } }),
    f('serie', 'electricidad', 'Dos resistencias en serie', 'Rt = R₁ + R₂', 'Un solo camino: los frenos se suman.', [['Rt', 'Total', 'resistencia', 320], ['R₁', 'Resistencia 1', 'resistencia', 100], ['R₂', 'Resistencia 2', 'resistencia', 220]], { r: { Rt: ['{R₁} + {R₂}', o => o['R₁'] + o['R₂']], 'R₁': ['{Rt} − {R₂}', o => o.Rt - o['R₂']], 'R₂': ['{Rt} − {R₁}', o => o.Rt - o['R₁']] } }),
    f('paralelo', 'electricidad', 'Dos resistencias en paralelo', 'Rt = (R₁ · R₂) ÷ (R₁ + R₂)', 'Dos caminos: pasa más corriente y el total siempre es menor que la más chica.', [['Rt', 'Total', 'resistencia', 110], ['R₁', 'Resistencia 1', 'resistencia', 220], ['R₂', 'Resistencia 2', 'resistencia', 220]], { r: { Rt: ['({R₁} · {R₂}) ÷ ({R₁} + {R₂})', o => o['R₁'] * o['R₂'] / (o['R₁'] + o['R₂'])], 'R₁': ['({Rt} · {R₂}) ÷ ({R₂} − {Rt})', o => o.Rt * o['R₂'] / (o['R₂'] - o.Rt)], 'R₂': ['({Rt} · {R₁}) ÷ ({R₁} − {Rt})', o => o.Rt * o['R₁'] / (o['R₁'] - o.Rt)] } }),
    f('rtemp', 'electricidad', 'Resistencia con el calor', 'R = R₀ · (1 + α · ΔT)', 'Los metales calientes frenan más. El cobre sube cerca de 0,4 % por cada grado.', [['R', 'Resistencia caliente', 'resistencia', 12], ['R₀', 'Resistencia en frío', 'resistencia', 10], ['α', 'Coeficiente (cobre 0,00393)', 'alfa', 0.00393], ['ΔT', 'Cuánto subió', 'dt', 50]], { r: { R: ['{R₀} · (1 + {α} · {ΔT})', o => o['R₀'] * (1 + o.α * o.ΔT)], 'R₀': ['{R} ÷ (1 + {α} · {ΔT})', o => o.R / (1 + o.α * o.ΔT)], α: ['({R} ÷ {R₀} − 1) ÷ {ΔT}', o => (o.R / o['R₀'] - 1) / o.ΔT], ΔT: ['({R} ÷ {R₀} − 1) ÷ {α}', o => (o.R / o['R₀'] - 1) / o.α] } }),
    // ── Alterna
    f('aparente', 'alterna', 'Potencia aparente', 'S = V · I', 'Lo que tiene que aguantar el cable, aunque no todo se aproveche. La espuma también ocupa vaso.', [['S', 'Potencia aparente', 'va', 1100], ['V', 'Voltaje', 'voltaje', 220], ['I', 'Corriente', 'corriente', 5]], { e: { S: 1, V: -1, I: -1 } }),
    f('activa', 'alterna', 'Potencia real, monofásica', 'P = V · I · cos φ', 'La parte que sí trabaja: la cerveza sin la espuma. El cos φ dice qué tan lleno está el vaso.', [['P', 'Potencia real', 'potencia', 935], ['V', 'Voltaje', 'voltaje', 220], ['I', 'Corriente', 'corriente', 5], ['cosφ', 'Factor de potencia', 'num', 0.85, 0, 1]], { e: { P: 1, V: -1, I: -1, cosφ: -1 } }),
    f('trifasica', 'alterna', 'Potencia trifásica', 'P = √3 · V · I · cos φ', 'Tres fases empujan por turnos, como tres personas en una bici: más fuerza y más pareja.', [['P', 'Potencia real', 'potencia', 5.6, 2], ['V', 'Voltaje entre fases', 'voltaje', 380], ['I', 'Corriente por fase', 'corriente', 10], ['cosφ', 'Factor de potencia', 'num', 0.85, 0, 1]], { e: { P: 1, V: -1, I: -1, cosφ: -1 }, n: [Math.sqrt(3), '√3'] }),
    f('pico', 'alterna', 'Voltaje pico', 'Vp = √2 · Vrms', 'Tu enchufe dice 220 V, pero en cada onda llega a 311 V. Los componentes deben aguantar el pico.', [['Vp', 'Voltaje pico', 'voltaje', 311], ['Vrms', 'Voltaje eficaz (tester)', 'voltaje', 220]], { e: { Vp: 1, Vrms: -1 }, n: [Math.SQRT2, '√2'] }),
    f('trafo', 'alterna', 'Transformador', 'V₁ ÷ V₂ = N₁ ÷ N₂', 'Más vueltas de un lado, más voltaje de ese lado.', [['V₁', 'Voltaje de entrada', 'voltaje', 220], ['V₂', 'Voltaje de salida', 'voltaje', 12], ['N₁', 'Vueltas de entrada', 'num', 1100], ['N₂', 'Vueltas de salida', 'num', 60]], { e: { 'V₁': 1, 'V₂': -1, 'N₁': -1, 'N₂': 1 } }),
    f('xc', 'alterna', 'Freno de un capacitor', 'Xc = 1 ÷ (2π · f · C)', 'El capacitor deja pasar fácil lo rápido y frena lo lento.', [['Xc', 'Reactancia', 'resistencia', 318], ['f', 'Frecuencia', 'frecuencia', 50], ['C', 'Capacitancia', 'capacidad', 10, 1]], { e: { Xc: 1, f: 1, C: 1 }, d: [2 * PI, '2π'] }),
    f('xl', 'alterna', 'Freno de una bobina', 'XL = 2π · f · L', 'La bobina hace lo contrario: frena lo rápido y deja pasar lo lento.', [['XL', 'Reactancia', 'resistencia', 31.4], ['f', 'Frecuencia', 'frecuencia', 50], ['L', 'Inductancia', 'inductancia', 100, 1]], { e: { XL: 1, f: -1, L: -1 }, n: [2 * PI, '2π'] }),
    f('resonancia', 'alterna', 'Resonancia LC', 'f = 1 ÷ (2π · √(L · C))', 'La frecuencia preferida del circuito, como el columpio que se mueve solo si empujas a tiempo. Así se sintoniza una radio.', [['f', 'Frecuencia', 'frecuencia', 1.6, 2], ['L', 'Inductancia', 'inductancia', 100, 2], ['C', 'Capacitancia', 'capacidad', 100, 3]], { e: { f: 2, L: 1, C: 1 }, d: [4 * PI * PI, '4π²'] }),
    // ── Carga, imanes y bobinas
    f('capacitor', 'campos', 'Carga de un capacitor', 'Q = C · V', 'Un tanquecito: cuánta carga entra depende del tamaño y de la presión.', [['Q', 'Carga', 'carga', 12000, 1], ['C', 'Capacitancia', 'capacidad', 1000, 1], ['V', 'Voltaje', 'voltaje', 12]], { e: { Q: 1, C: -1, V: -1 } }),
    f('ecap', 'campos', 'Energía de un capacitor', 'E = ½ · C · V²', 'Pocos joules, pero salen de golpe. Por eso el flash de una cámara patea aunque esté apagada.', [['E', 'Energía', 'energia', 5.4], ['C', 'Capacitancia', 'capacidad', 120, 1], ['V', 'Voltaje', 'voltaje', 300]], { e: { E: 1, C: -1, V: -2 }, d: [2, '2'] }),
    f('tau', 'campos', 'Constante de tiempo RC', 'τ = R · C', 'Lo que tarda en cargarse al 63 %. En 5 τ ya está lleno.', [['τ', 'Constante de tiempo', 'tiempo', 1], ['R', 'Resistencia', 'resistencia', 10, 1], ['C', 'Capacitancia', 'capacidad', 100, 1]], { e: { τ: 1, R: -1, C: -1 } }),
    f('ebobina', 'campos', 'Energía de una bobina', 'E = ½ · L · I²', 'Lo que suelta un relé al apagarse. De esto protege el diodo en paralelo.', [['E', 'Energía', 'energia', 0.05], ['L', 'Inductancia', 'inductancia', 100, 1], ['I', 'Corriente', 'corriente', 1]], { e: { E: 1, L: -1, I: -2 }, d: [2, '2'] }),
    f('coulomb', 'campos', 'Ley de Coulomb', 'F = k · q₁ · q₂ ÷ d²', 'Cargas iguales se empujan y distintas se jalan. Al doble de distancia, la cuarta parte de fuerza.', [['F', 'Fuerza', 'fuerza', 0.9], ['q₁', 'Carga 1', 'carga', 1, 1], ['q₂', 'Carga 2', 'carga', 1, 1], ['d', 'Distancia', 'longitud', 10, 2]], { e: { F: 1, 'q₁': -1, 'q₂': -1, d: 2 }, n: [8.9875517923e9, 'k'], cte: 'k vale 8,9876 × 10⁹ N·m²/C²', dim: [1, 3, -4, -2] }),
    f('campoe', 'campos', 'Campo eléctrico', 'E = F ÷ q', 'Cuánta fuerza sentiría una carga puesta en ese lugar.', [['E', 'Campo', 'campo', 1000], ['F', 'Fuerza', 'fuerza', 0.002], ['q', 'Carga', 'carga', 2, 1]], { e: { E: 1, F: -1, q: 1 } }),
    f('hilo', 'campos', 'Imán de un cable', 'B = μ₀ · I ÷ (2π · r)', 'Todo cable con corriente es un imán débil. La pinza amperimétrica mide esto.', [['B', 'Campo magnético', 'iman', 40, 2], ['I', 'Corriente', 'corriente', 10], ['r', 'Distancia al cable', 'longitud', 5, 2]], { e: { B: 1, I: -1, r: 1 }, n: [4e-7 * PI, 'μ₀'], cte: 'μ₀ vale 4π × 10⁻⁷ T·m/A', d: [2 * PI, '2π'], dim: [1, 1, -2, -2] }),
    f('motor', 'campos', 'Fuerza en un motor', 'F = B · I · L', 'Un cable con corriente dentro de un imán recibe un empujón. Eso hace girar a los motores.', [['F', 'Fuerza', 'fuerza', 0.5], ['B', 'Campo magnético', 'iman', 0.5], ['I', 'Corriente', 'corriente', 10], ['L', 'Largo del cable', 'longitud', 10, 2]], { e: { F: 1, B: -1, I: -1, L: -1 } }),
    // ── Movimiento
    f('velocidad', 'movimiento', 'Velocidad', 'v = d ÷ t', 'Cuánto avanzas en cada segundo.', [['v', 'Velocidad', 'velocidad', 60, 1], ['d', 'Distancia', 'longitud', 120, 3], ['t', 'Tiempo', 'tiempo', 2, 3]], { e: { v: 1, d: -1, t: 1 } }),
    f('mruv1', 'movimiento', 'Velocidad final', 'v = v₀ + a · t', 'Empiezas a una velocidad y cada segundo sumas un poco.', [['v', 'Velocidad final', 'velocidad', 20], ['v₀', 'Velocidad inicial', 'velocidad', 0], ['a', 'Aceleración', 'aceleracion', 2], ['t', 'Tiempo', 'tiempo', 10]], { r: { v: ['{v₀} + {a} · {t}', o => o['v₀'] + o.a * o.t], 'v₀': ['{v} − {a} · {t}', o => o.v - o.a * o.t], a: ['({v} − {v₀}) ÷ {t}', o => (o.v - o['v₀']) / o.t], t: ['({v} − {v₀}) ÷ {a}', o => (o.v - o['v₀']) / o.a] } }),
    f('mruv2', 'movimiento', 'Distancia acelerando', 'd = v₀ · t + ½ · a · t²', 'Al acelerar, cada segundo avanzas más que en el anterior.', [['d', 'Distancia', 'longitud', 100], ['v₀', 'Velocidad inicial', 'velocidad', 0], ['a', 'Aceleración', 'aceleracion', 2], ['t', 'Tiempo', 'tiempo', 10]], { r: { d: ['{v₀} · {t} + ½ · {a} · {t}²', o => o['v₀'] * o.t + o.a * o.t * o.t / 2], 'v₀': ['({d} − ½ · {a} · {t}²) ÷ {t}', o => (o.d - o.a * o.t * o.t / 2) / o.t], a: ['2 · ({d} − {v₀} · {t}) ÷ {t}²', o => 2 * (o.d - o['v₀'] * o.t) / (o.t * o.t)], t: ['(√({v₀}² + 2 · {a} · {d}) − {v₀}) ÷ {a}', o => (Math.abs(o.a) < 1e-12 ? o.d / o['v₀'] : (Math.sqrt(o['v₀'] ** 2 + 2 * o.a * o.d) - o['v₀']) / o.a)] } }),
    f('mruv3', 'movimiento', 'Velocidad sin saber el tiempo', 'v² = v₀² + 2 · a · d', 'Sirve para frenadas: al doble de velocidad necesitas cuatro veces más pista.', [['v', 'Velocidad final', 'velocidad', 20], ['v₀', 'Velocidad inicial', 'velocidad', 0], ['a', 'Aceleración', 'aceleracion', 2], ['d', 'Distancia', 'longitud', 100]], { r: { v: ['√({v₀}² + 2 · {a} · {d})', o => Math.sqrt(o['v₀'] ** 2 + 2 * o.a * o.d)], 'v₀': ['√({v}² − 2 · {a} · {d})', o => Math.sqrt(o.v ** 2 - 2 * o.a * o.d)], a: ['({v}² − {v₀}²) ÷ (2 · {d})', o => (o.v ** 2 - o['v₀'] ** 2) / (2 * o.d)], d: ['({v}² − {v₀}²) ÷ (2 · {a})', o => (o.v ** 2 - o['v₀'] ** 2) / (2 * o.a)] } }),
    f('caida', 'movimiento', 'Caída libre', 'h = ½ · g · t²', 'Sin aire, una pluma y un martillo caen juntos.', [['h', 'Altura', 'longitud', 20], G, ['t', 'Tiempo de caída', 'tiempo', 2]], { e: { h: 1, g: -1, t: -2 }, d: [2, '2'] }),
    f('momento', 'movimiento', 'Cantidad de movimiento', 'p = m · v', 'Qué tan difícil es frenar algo. Un camión lento puede tener más que una moto rápida.', [['p', 'Cantidad de movimiento', 'impulso', 700], ['m', 'Masa', 'masa', 70], ['v', 'Velocidad', 'velocidad', 10]], { e: { p: 1, m: -1, v: -1 } }),
    f('giro', 'movimiento', 'Velocidad en el borde', 'v = ω · r', 'En una rueda, el borde va más rápido que el centro.', [['v', 'Velocidad del borde', 'velocidad', 18], ['ω', 'Giro', 'giro', 3000, 1], ['r', 'Radio', 'longitud', 57, 1]], { e: { v: 1, ω: -1, r: -1 } }),
    // ── Fuerza
    f('newton', 'fuerza', 'Segunda ley de Newton', 'F = m · a', 'Para mover algo más pesado, o más rápido, hay que empujar más.', [['F', 'Fuerza', 'fuerza', 140], ['m', 'Masa', 'masa', 70], ['a', 'Aceleración', 'aceleracion', 2]], { e: { F: 1, m: -1, a: -1 } }),
    f('peso', 'fuerza', 'Peso', 'P = m · g', 'Tu masa es la misma en la Luna; tu peso no.', [['P', 'Peso', 'fuerza', 687], ['m', 'Masa', 'masa', 70], G], { e: { P: 1, m: -1, g: -1 } }),
    f('roce', 'fuerza', 'Rozamiento', 'Fr = μ · N', 'Lo que se resiste a deslizar. El hielo tiene μ chico; la lija, grande.', [['Fr', 'Fuerza de roce', 'fuerza', 200], ['μ', 'Coeficiente', 'num', 0.4], ['N', 'Fuerza de apoyo', 'fuerza', 500]], { e: { Fr: 1, μ: -1, N: -1 } }),
    f('hooke', 'fuerza', 'Ley de Hooke', 'F = k · x', 'El doble de fuerza estira el doble. Así funciona una balanza de resorte.', [['F', 'Fuerza', 'fuerza', 20], ['k', 'Rigidez', 'resorte', 200], ['x', 'Cuánto se estira', 'longitud', 10, 2]], { e: { F: 1, k: -1, x: -1 } }),
    f('torque', 'fuerza', 'Torque', 'τ = F · r', 'Con una llave más larga aflojas el mismo perno con menos fuerza.', [['τ', 'Torque', 'torque', 25], ['F', 'Fuerza', 'fuerza', 100], ['r', 'Largo del brazo', 'longitud', 25, 2]], { e: { τ: 1, F: -1, r: -1 } }),
    f('potgiro', 'fuerza', 'Potencia de un motor', 'P = τ · ω', 'Con los mismos watts eliges: mucha fuerza girando lento o poca fuerza girando rápido. Eso hace una caja de cambios.', [['P', 'Potencia', 'potencia', 746], ['τ', 'Torque', 'torque', 5], ['ω', 'Giro', 'giro', 1450, 1]], { e: { P: 1, τ: -1, ω: -1 } }),
    f('centripeta', 'fuerza', 'Fuerza en una curva', 'F = m · v² ÷ r', 'Lo que te jala hacia adentro al doblar. Curva cerrada y rápida, mucha fuerza.', [['F', 'Fuerza', 'fuerza', 2000], ['m', 'Masa', 'masa', 1000], ['v', 'Velocidad', 'velocidad', 36, 1], ['r', 'Radio de la curva', 'longitud', 50]], { e: { F: 1, m: -1, v: -2, r: 1 } }),
    f('impulso', 'fuerza', 'Impulso', 'F · t = m · Δv', 'Frenar en más tiempo golpea menos. Por eso existen el airbag y las fundas de celular.', [['F', 'Fuerza', 'fuerza', 7000], ['t', 'Tiempo del golpe', 'tiempo', 100, 1], ['m', 'Masa', 'masa', 70], ['Δv', 'Cambio de velocidad', 'velocidad', 10]], { e: { F: 1, t: 1, m: -1, Δv: -1 } }),
    // ── Calor
    f('calor', 'calor', 'Calentar algo', 'Q = m · c · ΔT', 'El agua es dura de calentar: cada litro pide 4.186 J por grado. Por eso la ducha gasta tanto.', [['Q', 'Calor', 'energia', 293, 1], ['m', 'Masa (1 L de agua = 1 kg)', 'masa', 1], ['c', 'Calor específico (agua 4.186)', 'calorEsp', 4186], ['ΔT', 'Cuánto sube', 'dt', 70]], { e: { Q: 1, m: -1, c: -1, ΔT: -1 } }),
    f('latente', 'calor', 'Derretir o evaporar', 'Q = m · L', 'Mientras el hielo se derrite, el calor entra pero la temperatura no sube.', [['Q', 'Calor', 'energia', 334, 1], ['m', 'Masa', 'masa', 1], ['L', 'Calor latente (hielo 334, vapor 2.257)', 'latente', 334]], { e: { Q: 1, m: -1, L: -1 } }),
    f('conduccion', 'calor', 'Calor que cruza una pared', 'P = k · A · ΔT ÷ L', 'Una frazada no da calor: frena el que ya tienes. Más gruesa, frena más.', [['P', 'Calor por segundo', 'potencia', 800], ['k', 'Conductividad (ladrillo 0,6)', 'conduc', 0.6], ['A', 'Área', 'area', 10], ['ΔT', 'Diferencia de temperatura', 'dt', 20], ['L', 'Grosor', 'longitud', 15, 2]], { e: { P: 1, k: -1, A: -1, ΔT: -1, L: 1 } }),
    f('dilatacion', 'calor', 'Dilatación', 'ΔL = α · L₀ · ΔT', 'Los metales crecen con el calor. Por eso las rieles y los puentes dejan un espacio.', [['ΔL', 'Cuánto crece', 'longitud', 4.8, 1], ['α', 'Coeficiente (acero 0,000012)', 'alfa', 0.000012], ['L₀', 'Largo inicial', 'longitud', 10], ['ΔT', 'Cuánto sube', 'dt', 40]], { e: { ΔL: 1, α: -1, 'L₀': -1, ΔT: -1 } }),
    f('fahrenheit', 'calor', 'Celsius y Fahrenheit', '°F = 1,8 · °C + 32', 'Dos reglas distintas para medir lo mismo. Solo coinciden en −40.', [['°F', 'Fahrenheit', 'num', 77], ['°C', 'Celsius', 'num', 25]], { r: { '°F': ['1,8 · {°C} + 32', o => 1.8 * o['°C'] + 32], '°C': ['({°F} − 32) ÷ 1,8', o => (o['°F'] - 32) / 1.8] } }),
    f('gas', 'calor', 'Gas ideal', 'p · V = n · R · T', 'Aire encerrado que se calienta empuja más. Por eso no se echa un aerosol al fuego.', [['p', 'Presión', 'presion', 1, 3], ['V', 'Volumen', 'volumen', 24, 1], ['n', 'Cantidad de gas', 'moles', 1], ['T', 'Temperatura', 'kelvin', 20, 1]], { e: { p: 1, V: 1, n: -1, T: -1 }, n: [8.314462618, 'R'], cte: 'R vale 8,3145 J/(mol·K). No es una resistencia', dim: [1, 2, -2, 0, -1, -1] }),
    // ── Fluidos
    f('densidad', 'fluidos', 'Densidad', 'ρ = m ÷ V', 'Qué tan apretada está la materia. Lo menos denso flota.', [['ρ', 'Densidad', 'densidad', 1000], ['m', 'Masa', 'masa', 1], ['V', 'Volumen', 'volumen', 1, 1]], { e: { ρ: 1, m: -1, V: 1 } }),
    f('presion', 'fluidos', 'Presión', 'p = F ÷ A', 'La misma fuerza en menos espacio pincha más: por eso corta el cuchillo afilado.', [['p', 'Presión', 'presion', 100, 1], ['F', 'Fuerza', 'fuerza', 100], ['A', 'Área', 'area', 10, 1]], { e: { p: 1, F: -1, A: 1 } }),
    f('hidro', 'fluidos', 'Presión del agua', 'p = ρ · g · h', 'Cada 10 m de altura del tanque dan cerca de 1 bar en el caño.', [['p', 'Presión', 'presion', 1, 2], ['ρ', 'Densidad (agua 1.000)', 'densidad', 1000], G, ['h', 'Altura', 'longitud', 10]], { e: { p: 1, ρ: -1, g: -1, h: -1 } }),
    f('caudal', 'fluidos', 'Caudal', 'C = V ÷ t', 'Los litros que salen por minuto. Es el primo del amperio, pero con agua.', [['C', 'Caudal', 'caudal', 10, 2], ['V', 'Volumen', 'volumen', 20, 1], ['t', 'Tiempo', 'tiempo', 2, 2]], { e: { C: 1, V: -1, t: 1 } }),
    f('tubo', 'fluidos', 'Agua en un tubo', 'C = A · v', 'Si tapas media manguera, el agua sale más rápido.', [['C', 'Caudal', 'caudal', 0.5, 1], ['A', 'Sección del tubo', 'area', 5, 1], ['v', 'Velocidad del agua', 'velocidad', 1]], { e: { C: 1, A: -1, v: -1 } }),
    f('bomba', 'fluidos', 'Potencia de una bomba', 'P = ρ · g · C · h ÷ η', 'Subir agua es levantar peso todo el tiempo. La eficiencia dice cuánto se pierde.', [['P', 'Potencia', 'potencia', 500], ['ρ', 'Densidad (agua 1.000)', 'densidad', 1000], G, ['C', 'Caudal', 'caudal', 60, 2], ['h', 'Altura', 'longitud', 20], ['η', 'Eficiencia', 'pct', 50, 0, 100]], { e: { P: 1, ρ: -1, g: -1, C: -1, h: -1, η: 1 } }),
    f('prensa', 'fluidos', 'Prensa hidráulica', 'F₁ ÷ A₁ = F₂ ÷ A₂', 'Empujas poco en un pistón chico y levantas un auto en el grande.', [['F₁', 'Fuerza que haces', 'fuerza', 100], ['A₁', 'Pistón chico', 'area', 2, 1], ['F₂', 'Fuerza que sale', 'fuerza', 5000], ['A₂', 'Pistón grande', 'area', 100, 1]], { e: { 'F₁': 1, 'A₁': -1, 'F₂': -1, 'A₂': 1 } }),
    f('empuje', 'fluidos', 'Empuje (Arquímedes)', 'E = ρ · g · V', 'El agua te empuja hacia arriba con el peso del agua que desplazaste.', [['E', 'Empuje', 'fuerza', 9.81], ['ρ', 'Densidad del líquido', 'densidad', 1000], G, ['V', 'Volumen hundido', 'volumen', 1, 1]], { e: { E: 1, ρ: -1, g: -1, V: -1 } }),
    // ── Ondas
    f('onda', 'ondas', 'Velocidad de una onda', 'v = λ · f', 'Pasos largos o pasos seguidos: la velocidad es el largo por la cantidad.', [['v', 'Velocidad', 'velocidad', 340], ['λ', 'Longitud de onda', 'longitud', 0.34], ['f', 'Frecuencia', 'frecuencia', 1000]], { e: { v: 1, λ: -1, f: -1 } }),
    f('antena', 'ondas', 'Onda de radio y antenas', 'λ = c ÷ f', 'Una antena común mide un cuarto de esta onda. A 2,4 GHz (WiFi) son unos 3 cm.', [['λ', 'Longitud de onda', 'longitud', 12.5, 2], ['f', 'Frecuencia', 'frecuencia', 2.4, 3]], { e: { λ: 1, f: 1 }, n: [299792458, 'c'], cte: 'c es la velocidad de la luz: 299.792.458 m/s', dim: [0, 1, -1] }),
    f('periodo', 'ondas', 'Periodo', 'T = 1 ÷ f', 'Lo que tarda una vuelta. La red de 50 Hz repite cada 20 ms.', [['T', 'Periodo', 'tiempo', 20, 1], ['f', 'Frecuencia', 'frecuencia', 50]], { e: { T: 1, f: 1 } }),
    f('foton', 'ondas', 'Energía de la luz', 'E = h · f', 'La luz viaja en paquetitos. El azul trae más energía que el rojo: por eso el LED azul pide más voltaje.', [['E', 'Energía de un fotón', 'energia', 2.6, 7], ['f', 'Frecuencia', 'frecuencia', 630, 4]], { e: { E: 1, f: -1 }, n: [6.62607015e-34, 'h'], cte: 'h es la constante de Planck: 6,6261 × 10⁻³⁴ J·s', dim: [1, 2, -1] }),
    f('decibel', 'ondas', 'Decibeles', 'L = 10 · log(I ÷ I₀)', 'Cada 10 dB es diez veces más energía. Desde 85 dB por horas, el oído se daña.', [['L', 'Nivel', 'db', 60], ['I', 'Intensidad', 'intensidad', 0.000001]], { cte: 'I₀ es lo más débil que oímos: 10⁻¹² W/m²', r: { L: ['10 · log({I} ÷ 10⁻¹²)', o => 10 * Math.log10(o.I / 1e-12)], I: ['10⁻¹² · 10^({L} ÷ 10)', o => 1e-12 * 10 ** (o.L / 10)] } }),
    f('snell', 'ondas', 'Refracción (Snell)', 'n₁ · sen θ₁ = n₂ · sen θ₂', 'La luz se dobla al entrar al agua. Por eso la bombilla parece quebrada en el vaso.', [['n₁', 'Índice 1 (aire 1)', 'num', 1], ['θ₁', 'Ángulo de entrada', 'angulo', 30, 0, 89.9], ['n₂', 'Índice 2 (agua 1,33)', 'num', 1.33], ['θ₂', 'Ángulo de salida', 'angulo', 22, 0, 89.9]], { ini: 'θ₂', r: { 'θ₂': ['arcsen({n₁} · sen {θ₁} ÷ {n₂})', o => Math.asin(o['n₁'] * Math.sin(o['θ₁'] * RAD) / o['n₂']) / RAD], 'θ₁': ['arcsen({n₂} · sen {θ₂} ÷ {n₁})', o => Math.asin(o['n₂'] * Math.sin(o['θ₂'] * RAD) / o['n₁']) / RAD], 'n₂': ['{n₁} · sen {θ₁} ÷ sen {θ₂}', o => o['n₁'] * Math.sin(o['θ₁'] * RAD) / Math.sin(o['θ₂'] * RAD)], 'n₁': ['{n₂} · sen {θ₂} ÷ sen {θ₁}', o => o['n₂'] * Math.sin(o['θ₂'] * RAD) / Math.sin(o['θ₁'] * RAD)] } })
  ];
  const busca = id => FORMULAS.find(x => x.id === id);

  /** Texto del despeje. Las letras van entre llaves para poder cambiarlas por números. */
  function despeje(F, k) {
    if (F.r) return F.r[k][0];
    const ek = F.e[k], s = Math.sign(ek), n = [], d = [], sup = e => (Math.abs(e) === 1 ? '' : '²');
    const pon = (arriba, t) => (arriba ? n : d).push(t);
    if (F.n) pon(s > 0, F.n[1]); if (F.d) pon(s < 0, F.d[1]);
    F.v.forEach(v => { if (v.k !== k) pon(-F.e[v.k] * s > 0, '{' + v.k + '}' + sup(F.e[v.k])); });
    const t = (n.join(' · ') || '1') + (d.length ? ' ÷ ' + (d.length > 1 ? '(' + d.join(' · ') + ')' : d[0]) : '');
    return Math.abs(ek) === 2 ? '√(' + t + ')' : t;
  }
  /** vals en unidades base. Devuelve {x} o {error}. */
  function resuelve(F, k, vals) {
    for (const v of F.v) {
      if (v.k === k) continue; const x = vals[v.k];
      if (!Number.isFinite(x)) return { error: 'Falta ' + v.n.replace(/ \(.*/, '').toLowerCase() + '.' };
      if (v.max != null && desde(x, v.t, 0) > v.max + 1e-9) return { error: v.n + ' no puede pasar de ' + String(v.max === 89.9 ? 90 : v.max).replace('.', ',') + (v.t === 'pct' ? ' %' : v.t === 'angulo' ? '°' : '') + '.' };
    }
    let x;
    if (F.r) x = F.r[k][1](vals);
    else {
      x = (F.n ? F.n[0] : 1) / (F.d ? F.d[0] : 1);
      for (const v of F.v) if (v.k !== k) x /= vals[v.k] ** F.e[v.k];
      const e = F.e[k]; if (Math.abs(e) === 2 && x < 0) return { error: 'Con esos signos no hay resultado: revisa los negativos.' };
      x = e === 1 ? x : e === -1 ? 1 / x : e === 2 ? Math.sqrt(x) : 1 / Math.sqrt(x);
    }
    if (!Number.isFinite(x)) return { error: 'Con esos números no hay resultado. Revisa que ninguno sea cero o imposible.' };
    const q = F.v.find(v => v.k === k); let aviso = '';
    if (q.max != null && desde(x, q.t, 0) > q.max + 1e-6) aviso = q.n + ' pasa de ' + q.max + (q.t === 'pct' ? ' %' : '') + ': eso no existe en la vida real. Revisa los datos.';
    if (x < 0 && ['resistencia', 'masa', 'tiempo'].includes(q.t)) aviso = 'Salió negativo: con esos datos no puede pasar de verdad.';
    return { x, aviso };
  }

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  /** 324000 → "324.000" · 9e13 → "9 × 10¹³" */
  function numero(x, cifras) {
    if (!Number.isFinite(x)) return '—'; if (x === 0) return '0';
    const a = Math.abs(x); let p = Number(x.toPrecision(cifras || 5));
    if (a >= 1e9 || a < 1e-4) { let [m, e] = p.toExponential().split('e'); return m.replace('.', ',') + ' × 10' + [...String(Number(e))].map(c => SUP[c]).join(''); }
    let [i, d] = Math.abs(p).toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 10 }).split('.');
    return (x < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+$)/g, '.') + (d ? ',' + d : '');
  }

  /** Para sentir cuánta energía es: [qué, joules de uno] */
  const COMPARA = [['Levantar 1 litro de agua a 1 metro', 9.81], ['Subir a una persona de 70 kg diez pisos (30 m)', 70 * 9.81 * 30], ['Cargar un celular de 5.000 mAh', 5 * 3600 * 3.85], ['Calentar una taza de agua 70 °C', 0.25 * 4186 * 70]];
  return { UNIDADES, GRUPOS, FORMULAS, COMPARA, base, desde, busca, despeje, resuelve, numero };
});
