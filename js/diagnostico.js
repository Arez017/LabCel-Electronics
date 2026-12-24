/* LabCel Electronics — reparación de celulares: reglas de diagnóstico (nuevo en v5).
   Son orientaciones de banco. Los valores cambian por modelo: lo mejor siempre es comparar con una placa sana igual.
   Cada función devuelve { nivel: 'ok'|'ojo'|'mal', titulo, causas: [], pasos: [], filas: [] } o { error }. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Diagnostico = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const r = (nivel, titulo, causas, pasos, filas) => ({ nivel, titulo, causas, pasos, filas: filas || [] });
  const es = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const vale = n => Number.isFinite(n) && n >= 0;

  /** Placa alimentada con fuente en el conector de batería. Corrientes en mA. forma: nada | fijo | bucle | normal */
  function consumo({ antes, pico, forma }) {
    if (!vale(antes)) return { error: 'Escribe cuántos mA marca antes de tocar el botón (0 si no marca nada).' };
    if (antes >= 300) return r('mal', 'Corto en una línea principal', ['Un capacitor en corto en la línea de batería o en la principal', 'PMIC, IC de carga o amplificador de señal dañado', 'Líquido o golpe en la placa'],
      ['No aprietes el botón ni subas la corriente de la fuente.', 'Desconecta pantalla, cámaras y flex. Si el consumo baja, la falla está en lo que quitaste.', 'Mide en ohmios la línea de batería y la principal (pestaña «Buscar un corto»).', 'Busca qué se calienta con cámara térmica o alcohol isopropílico.']);
    if (antes >= 50) return r('mal', 'Fuga fuerte sin encender', ['Capacitor con fuga en una línea que siempre está viva', 'IC de carga, PMIC o amplificador dañado', 'Humedad o sulfato bajo un blindaje'],
      ['Revisa con lupa si hay sulfato y limpia con isopropílico.', 'Desconecta periféricos de uno en uno mirando la fuente.', 'Con cámara térmica, busca un punto tibio. Con tan poca corriente puede tardar.']);
    if (antes >= 5) return r('ojo', 'Fuga leve: descarga la batería', ['Periférico o flex con fuga', 'Capacitor que empieza a fallar', 'Suciedad en la placa'],
      ['Desconecta pantalla, puerto de carga y flex de uno en uno. Donde baje a cero, ahí está.', 'Si no baja, limpia la placa y vuelve a medir.', 'Compara con una placa sana del mismo modelo antes de cambiar piezas.']);
    if (!vale(pico)) return { error: 'Ahora aprieta encendido y escribe el máximo que marca.' };
    if (pico < 10 || forma === 'nada') return r('mal', 'No reacciona al botón', ['Botón o flex de encendido roto', 'El voltaje de batería no llega al PMIC', 'PMIC dañado o sin su señal de encendido', 'Conector de batería con un pin sin contacto'],
      ['Puentea un instante el encendido en la placa. Si arranca, es el botón o su flex.', 'Mide el voltaje de batería en el conector y luego en la entrada del PMIC.', 'Prueba encender conectando el cargador: algunos arrancan por esa vía.']);
    if (pico > 2000 || (forma === 'fijo' && pico >= 800)) return r('mal', 'Corto en una línea secundaria', ['Una línea que se activa recién al encender está en corto (1,8 V, cámara, pantalla, memoria)', 'Periférico en corto: pantalla, cámara o sensor'],
      ['Arranca sin pantalla, cámaras ni flex. Si se normaliza, conecta de a uno.', 'Mide en ohmios las bobinas alrededor del PMIC: la que marque mucho menos que en una sana es la línea.', 'Al encender, busca con cámara térmica qué se calienta primero.']);
    if (forma === 'bucle') return r('ojo', 'Se reinicia en bucle', ['Sistema dañado o actualización a medias', 'Fuente o batería que no aguanta el pico', 'Periférico que tumba el arranque', 'Memoria con sectores dañados'],
      ['Pon la fuente en 4,0 a 4,2 V con límite de 3 A y repite: descartas falta de corriente.', 'Arranca solo con lo mínimo conectado.', 'Prueba modo recuperación. Si entra, primero saca respaldo y después piensa en el software.']);
    if (forma === 'fijo') {
      if (pico < 60) return r('mal', 'El PMIC despierta, pero no sigue', ['Falta un voltaje secundario', 'El cristal u oscilador no trabaja', 'PMIC con soldadura abierta por un golpe'],
        ['Mide los voltajes de las bobinas del PMIC justo después de apretar.', 'Mide 1,8 V: si falta, revisa esa línea antes que nada.', 'Si hubo golpe, sospecha de soldaduras abiertas.']);
      if (pico < 200) return r('mal', 'El CPU arranca, pero no lee la memoria', ['Memoria (eMMC o UFS) dañada o con soldadura abierta', 'Programa de arranque borrado o equivocado', 'CPU con soldadura abierta'],
        ['Conéctalo a la PC. Si aparece un puerto de emergencia (Qualcomm 9008, MediaTek), el CPU está vivo.', 'Con puerto de emergencia, prueba reinstalar el sistema original de ese modelo exacto.', 'Si no deja escribir, la sospecha es la memoria. Avisa al cliente que puede perder sus datos.']);
      return r('ojo', 'Se queda pegado a medio arranque', ['Sistema dañado: se queda en el logo', 'Periférico que no responde', 'Memoria con fallas'],
        ['Conecta una pantalla que sepas que funciona: tal vez sí está prendiendo.', 'Quita periféricos y repite.', 'Prueba modo recuperación o descarga antes de tocar la placa.']);
    }
    if (pico < 80) return r('ojo', 'Consumo muy bajo para un arranque', ['Todavía no pasa del primer paso', 'Lectura tomada muy temprano'], ['Mantén apretado de 5 a 10 segundos y anota el máximo.', 'Elige si se queda fijo o si sube y cae: con eso el diagnóstico es más preciso.']);
    return r('ok', 'La placa arranca bien', ['Pantalla, su flex o su conector', 'Luz de fondo apagada', 'Batería agotada: con la fuente sí funciona'],
      ['Alumbra la pantalla con una linterna: si ves imagen muy tenue, falla la luz de fondo.', 'Llámalo o conéctalo a la PC: si suena o lo detecta, es la pantalla.', 'Prueba otra pantalla y otra batería antes de tocar la placa.']);
  }

  /** Medidor USB entre el cargador y el equipo. */
  function carga({ v, a }) {
    if (!vale(v) || !vale(a)) return { error: 'Escribe el voltaje y la corriente que marca el medidor USB.' };
    const f = [['Potencia', es(v * a) + ' W']];
    if (v < 1) return r('mal', 'No llega voltaje', ['Cargador o cable muerto', 'Corto en el conector que apaga el cargador'], ['Prueba el medidor sin el celular. Si aparecen 5 V, el celular los tumba.', 'Mide el conector en modo diodo (más abajo).'], f);
    if (v < 4.4) return r('mal', 'El voltaje se cae', ['Cargador débil o falso', 'Cable delgado o dañado', 'El equipo pide demasiado por un corto'], ['Repite con un cargador y un cable originales.', 'Si sigue cayendo solo con este celular, busca un corto en la entrada de carga.'], f);
    if (a < 0.02) return r('mal', 'No entra corriente', ['Puerto sucio, flojo o con un pin roto', 'Sub-placa o flex de carga', 'Protección de entrada (OVP) o IC de carga', 'Batería llena: ahí es normal'], ['Limpia el puerto con palillo de madera o plástico, nunca metal, y con el equipo apagado.', 'Mide si los 5 V llegan a la placa después del flex.', 'Si llegan y no carga, sigue con la protección de entrada y el IC de carga.'], f);
    if (v >= 6) return r('ok', 'Carga rápida funcionando', ['El cargador y el equipo negociaron ' + es(v) + ' V'], ['Si aun así se descarga rápido, revisa la batería.'], f);
    if (a < 0.4) return r('ojo', 'Carga lenta', ['Batería casi llena: es normal desde el 80 %', 'Cable solo de carga o con datos cortados', 'Líneas D+ y D− o CC con mal contacto', 'Batería muy caliente, muy fría o agotada'], ['Repite con la batería entre 20 y 60 %.', 'Prueba otro cable. Después mide D+, D− y CC en el conector.'], f);
    if (a > 3.3) return r('mal', 'Entra demasiada corriente', ['Corto parcial en la entrada de carga'], ['Desconecta. Toca si algo se calienta cerca del puerto y del IC de carga.', 'Mide en ohmios la línea de entrada.'], f);
    return r('ok', 'Carga normal', ['Entran ' + es(a) + ' A a ' + es(v) + ' V'], ['Si el porcentaje no sube, revisa la batería y la lectura del IC de carga.'], f);
  }

  /** Lecturas en modo diodo: roja a GND y negra al pin. Infinity = OL. NaN = sin medir. */
  function conector(l) {
    const N = { vbus: 'VBUS', dp: 'D+', dm: 'D−', cc1: 'CC1', cc2: 'CC2' }, q = Object.keys(N).filter(k => l[k] != null && !Number.isNaN(l[k]));
    if (!q.length) return { error: 'Escribe al menos una lectura. Usa OL si el tester no marca nada.' };
    const causas = [], pasos = []; let nivel = 'ok';
    const sube = x => { if (x === 'mal' || nivel === 'ok') nivel = x; };
    q.forEach(k => {
      if (l[k] < 0.05) { sube('mal'); causas.push(N[k] + ' está en corto con GND.'); }
      else if (l[k] > 1.5) { sube(k === 'vbus' ? 'ojo' : 'mal'); causas.push(k === 'vbus' ? 'VBUS marca abierto. En algunos modelos es normal por la protección: compáralo.' : N[k] + ' está abierto: pin levantado, flex cortado o protección dañada.'); }
    });
    if (q.includes('dp') && q.includes('dm') && [l.dp, l.dm].every(x => x >= 0.05 && x <= 1.5) && Math.abs(l.dp - l.dm) > 0.06) { sube('ojo'); causas.push('D+ y D− deberían marcar casi igual y difieren en ' + es(Math.abs(l.dp - l.dm)) + ' V.'); }
    if (q.includes('cc1') && q.includes('cc2') && [l.cc1, l.cc2].every(x => x >= 0.05 && x <= 1.5) && Math.abs(l.cc1 - l.cc2) > 0.08) { sube('ojo'); causas.push('CC1 y CC2 difieren: puede cargar solo con el cable hacia un lado.'); }
    if (nivel === 'ok') { causas.push(q.length === 5 ? 'Las cinco lecturas se ven normales.' : 'Lo que mediste se ve normal. Faltan ' + (5 - q.length) + ' puntos.'); pasos.push('El conector no parece la falla. Sigue con la protección de entrada y el IC de carga.'); }
    else pasos.push('Repite la medida con el flex o la sub-placa desconectada: así sabes si la falla está en el puerto o en la placa.', 'Mira el conector con microscopio: sulfato, pines doblados o soldadura rajada.', 'Compara con un equipo sano del mismo modelo.');
    return r(nivel, { ok: 'Conector normal', ojo: 'Conector sospechoso', mal: 'Falla en el conector o su línea' }[nivel], causas, pasos);
  }

  // línea: [nombre, voltaje normal, corto si baja de Ω, sospechoso si baja de Ω, voltaje máximo a inyectar]
  const LINEAS = {
    vbat: ['Batería (VBAT)', '3,7 a 4,4 V', 10, 100, 4], principal: ['Principal (VPH_PWR, VDD_MAIN)', '3,5 a 4,4 V', 10, 100, 3.8], vbus: ['Entrada del cargador (VBUS)', '5 V o más', 10, 1000, 5],
    v18: ['Señales de 1,8 V', '1,8 V', 5, 30, 1.8], v30: ['Cámara, sensores y pantalla', '2,8 a 3,3 V', 5, 50, 2.8], ram: ['Memoria RAM', 'cerca de 1,1 V', 1.5, 5, 1], cpu: ['CPU o GPU', '0,6 a 1,1 V', 0.3, 1, 0.7]
  };
  function linea({ linea: k, ohm }) {
    const L = Object.hasOwn(LINEAS, k) ? LINEAS[k] : LINEAS.vbat;
    if (!vale(ohm)) return { error: 'Escribe los ohmios que marca la línea contra GND, con la placa sin energía.' };
    const f = [['Voltaje normal', L[1]], ['Máximo para inyectar', es(L[4]) + ' V']], baja = k === 'cpu' || k === 'ram';
    const inyecta = ['Quita la batería. Suelda un cable fino en un capacitor grande de esa línea y el negativo a GND.', 'Empieza en ' + (L[4] > 1 ? '1 V' : '0,5 V') + ' con límite de 1 A. Sube de a poco, sin pasar de ' + es(L[4]) + ' V ni de 3 A.', 'Lo que se caliente primero es el sospechoso. Úsalo con cámara térmica, o con isopropílico: donde se seque primero.', 'Quita ese componente y mide otra vez. Si la línea sube, lo encontraste.'];
    if (ohm < L[2]) return r('mal', 'Línea en corto', ['Capacitor en corto: es lo más común', 'El chip que se alimenta de esa línea'].concat(baja ? ['Si no hay capacitor culpable, el corto puede estar dentro del CPU o la memoria'] : []), inyecta, f);
    if (ohm < L[3]) return r('ojo', baja ? 'Baja, pero puede ser normal' : 'Más baja de lo normal', baja ? ['CPU, GPU y memoria marcan pocos ohmios estando sanos'] : ['Fuga en un capacitor o en un chip'], ['Compara con una placa sana del mismo modelo antes de inyectar.', 'Mide en modo diodo y con las puntas al revés: si las dos lecturas son muy bajas, sospecha.'], f);
    return r('ok', 'Esta línea no está en corto', ['La resistencia se ve normal'], ['Mide la siguiente línea.', 'Si la placa consume de más, busca en otra línea o en un periférico.'], f);
  }

  /** v: voltaje en reposo · disenio y medido: mAh · mohm: resistencia interna */
  function bateria({ v, disenio, medido, mohm, hinchada }) {
    if (hinchada) return r('mal', 'Batería hinchada: no la uses', ['Tiene gas adentro y puede incendiarse'], ['No la cargues, no la aprietes y no la pinches.', 'Sácala con herramienta de plástico y con el equipo apagado. Si está pegada, afloja el pegamento con isopropílico.', 'Guárdala aparte en un recipiente que no se queme y llévala a reciclaje. No va a la basura.', 'Cámbiala por una nueva.']);
    if (![v, medido, mohm].some(vale)) return { error: 'Escribe al menos el voltaje, la capacidad medida o la resistencia interna.' };
    const causas = [], pasos = [], filas = []; let nivel = 'ok';
    const peor = x => { if (x === 'mal' || nivel === 'ok') nivel = x; };
    if (vale(v)) {
      if (v < 2.5) { peor('mal'); causas.push('Con ' + es(v) + ' V está sobredescargada.'); pasos.push('No la fuerces con la fuente: una celda tan baja puede quedar en corto por dentro. Cámbiala.'); }
      else if (v < 3.3) { peor('ojo'); causas.push('Está muy descargada (' + es(v) + ' V).'); pasos.push('Cárgala con el equipo o un cargador de baterías y vigila que no se caliente.'); }
      else if (v > 4.5) { peor('mal'); causas.push('Marca ' + es(v) + ' V: está sobrecargada o la medida está mal.'); pasos.push('Vuelve a medir. Si es real, no la uses.'); }
      else causas.push('El voltaje está bien (' + es(v) + ' V).');
    }
    if (vale(medido) && disenio > 0) {
      const s = medido / disenio * 100; filas.push(['Salud', Math.round(s) + ' %']);
      if (s < 60) { peor('mal'); causas.push('Solo guarda el ' + Math.round(s) + ' % de lo que guardaba nueva.'); pasos.push('Recomienda el cambio al cliente.'); }
      else if (s < 80) { peor('ojo'); causas.push('Está gastada: guarda el ' + Math.round(s) + ' %.'); pasos.push('Conviene cambiarla si el cliente se queja de duración.'); }
      else causas.push('Guarda el ' + Math.round(s) + ' %: está bien.');
    }
    if (vale(mohm)) {
      filas.push(['Resistencia interna', es(mohm) + ' mΩ']);
      if (mohm > 250) { peor('mal'); causas.push('Su resistencia interna es alta: se apaga cuando le piden fuerza.'); pasos.push('Si se apaga con 20 o 30 % de carga, es esto. Cámbiala.'); }
      else if (mohm > 150) { peor('ojo'); causas.push('La resistencia interna ya está subiendo.'); }
      else causas.push('La resistencia interna está bien.');
    }
    if (!pasos.length) pasos.push('La batería se ve bien. Si el equipo igual se descarga rápido, mide el consumo de la placa.');
    return r(nivel, { ok: 'Batería sana', ojo: 'Batería gastada', mal: 'Hay que cambiarla' }[nivel], causas, pasos, filas);
  }

  // Conector USB-C visto de frente en el celular: [pin, señal, qué es]
  const INFO = {
    GND: 'Tierra. Debe pitar con el blindaje de la placa.', VBUS: 'Por aquí entra el voltaje del cargador. Los 4 pines están unidos.', CC: 'Detecta el cable, su lado y cuánta corriente puede pedir. Sin CC no hay carga rápida, o carga solo de un lado.',
    'D+': 'Datos USB. Junto con D− detecta el tipo de cargador y conecta con la PC.', 'D−': 'Datos USB. Debe marcar casi igual que D+.', SBU: 'Audio o video en algunos modelos. No hace falta para cargar.', TX: 'Datos rápidos (USB 3). Muchos celulares no lo usan.', RX: 'Datos rápidos (USB 3). Muchos celulares no lo usan.'
  };
  const USBC = { a: ['GND', 'TX1+', 'TX1−', 'VBUS', 'CC1', 'D+', 'D−', 'SBU1', 'VBUS', 'RX2−', 'RX2+', 'GND'], b: ['GND', 'RX1+', 'RX1−', 'VBUS', 'SBU2', 'D−', 'D+', 'CC2', 'VBUS', 'TX2−', 'TX2+', 'GND'] }; // fila B dibujada de B12 a B1
  const info = s => INFO[s] || INFO[s.slice(0, 2)] || INFO[s.slice(0, 3)];

  return { consumo, carga, conector, linea, bateria, LINEAS, USBC, info };
});
