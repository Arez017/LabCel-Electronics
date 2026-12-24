/* LabCel Electronics — cuentas de la proforma (nuevo en v5). Montos en bolivianos. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Proforma = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100, pct = n => Math.min(100, Math.max(0, Number(n) || 0));
  /** desc y adel en %. recibido es lo que el cliente ya pagó. */
  function cuentas(bruto, { desc, adel, recibido }) {
    const descuento = r2(bruto * pct(desc) / 100), total = r2(bruto - descuento), pagado = Math.min(total, Math.max(0, Number(recibido) || 0));
    return { bruto: r2(bruto), descuento, total, adelanto: r2(total * pct(adel) / 100), recibido: r2(pagado), saldo: r2(total - pagado) };
  }
  const folio = n => (n > 0 ? 'P-' + String(n).padStart(4, '0') : '');
  function vence(fecha, dias) { const f = new Date(fecha || Date.now()); f.setDate(f.getDate() + dias); return f; }
  const vencida = (fecha, dias, hoy) => { const v = vence(fecha, dias); v.setHours(23, 59, 59, 999); return v < (hoy || new Date()); };
  /** Número para wa.me: 8 dígitos → celular boliviano. */
  function whatsapp(tel) { const d = String(tel || '').replace(/\D/g, '').replace(/^00/, ''); return /^[67]\d{7}$/.test(d) ? '591' + d : d.length >= 10 && d.length <= 15 ? d : ''; }
  return { cuentas, folio, vence, vencida, whatsapp };
});
